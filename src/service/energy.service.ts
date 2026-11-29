import BaseService, {ENERGY_API_SERVER} from "./base.service";
import {
  CombinedReportData,
  EegEnergyReport,
  EnergyReportResponse,
  ParticipantReport,
  RawDataResponse,
  RecordV2, ReportNamedData,
  SelectedPeriod,
  SummaryReportData
} from "../models/energy.model";
import {AuthService} from "./auth.service";
import {reportDateGraphqlQuery, uploadEnergyGraphqlMutation} from "./graphql-query";
import {ExcelReportRequest} from "../models/reports.model";
import {ActiveTenant} from "../models/eeg.model";
import {BillingCheckRequest, BillingCheckResponse} from "../models/billingCheck.model";
import {seasonRange} from "../util/Helper.util";

const NO_ENERGY_DATA_YET = "Record doesn't exist"

export class EnergyService extends BaseService {
  public constructor(authService: AuthService) {
    super(authService);
  }

  async fetchReportV2(tenant: ActiveTenant, year: number, segment: number, type: string, participants: ParticipantReport[],
                      signal?: AbortSignal): Promise<EnergyReportResponse> {
    const token = await this.lookupToken()
    return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/report`, {
      method: 'POST',
      signal,
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({reportInterval: {type: type, year: year, segment: segment}, participants: participants})
    }).then(async res => {
      // energystore v1 answers 500 "Record doesn't exist" while no energy data was ever imported for the
      // community (its metadata is missing): that is an empty report, not a failed load (261024-ca6)
      if (res.status === 500) {
        const body = await res.clone().json().catch(() => undefined)
        if (body?.error === NO_ENERGY_DATA_YET) {
          return {id: `${type}/${year}/${String(segment).padStart(2, "0")}`, participantReports: [], meta: [],
            totalProduction: 0, totalConsumption: 0} as EnergyReportResponse
        }
      }
      return this.handleErrors(res).then(r => r.json())
    });
  }

  async fetchLastReportEntryDate(tenant: string, ecId: string, token?: string): Promise<string> {
    if (!token) {
      token = await this.lookupToken()
    }
    return await fetch(`${ENERGY_API_SERVER}/query`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant),
        'Accept': 'application/json',
        "Content-Type": "application/json",
      },
      body: JSON.stringify(reportDateGraphqlQuery(tenant, ecId))
    }).then(this.handleErrors).then(res => res.json().then(data => data.data ? data.data.lastEnergyDate : ""));
    //   return await Http.post({
    //     url: `${ENERGY_API_SERVER}/query`,
    //     method: 'POST',
    //     headers: {
    //       ...this.getSecureHeaders(token, tenant),
    //       'Accept': 'application/json',
    //       "Content-Type": "application/json",
    //     },
    //     data: JSON.stringify(reportDateGraphqlQuery(tenant))
    //   }).then(async res => {
    //     if (res.status === 200) {
    //       const data = await res.data;
    //       console.log("last Report DATE: ", data);
    //       return data.data ? data.data.lastEnergyDate : "";
    //     }
    //   })
  }
  async fetchIntraDayReportV2(tenant: ActiveTenant, selectedPeroid: SelectedPeriod): Promise<SummaryReportData[]> {
    const token = await this.lookupToken()

    // const calcStartEndTime = (selectedPeroid: SelectedPeriod) => {
    //   const year = selectedPeroid.year
    //   const segment = selectedPeroid.segment
    //   const type = selectedPeroid.type
    //   switch (type) {
    //     case "YM":
    //       return {start: new Date(year, segment - 1).getTime(), end: new Date(year, segment, 0).getTime()}
    //     case "YQ":
    //       return {start: new Date(year, (segment * 3) - 3).getTime(), end: new Date(year, (segment * 3), 0).getTime()}
    //     case "YH":
    //       return {start: new Date(year, (segment * 6) - 6).getTime(), end: new Date(year, (segment * 6), 0).getTime()}
    //     default:
    //       return {start: new Date(year, 0).getTime(), end: new Date(year, 11, 31).getTime()}
    //   }
    //   throw new Error("wrong period type. Expected [Y, YH, YQ, YM]. Got " + type)
    // }

    return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/intra-day-report`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(this.calcStartEndTime(selectedPeroid))
    }).then(this.handleErrors).then(res => res.json());
  }

  async fetchLoadCurveReportV2(tenant: ActiveTenant, selectedPeroid: SelectedPeriod): Promise<ReportNamedData[]> {
    const token = await this.lookupToken()
    return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/load-curve-report`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(this.calcStartEndTime(selectedPeroid))
    }).then(this.handleErrors).then(res => res.json());
  }

  // Load curve of an explicit window; for one day (start 00:00, end 23:45) energystore returns the quarter hours.
  async fetchLoadCurveRangeV2(tenant: ActiveTenant, start: number, end: number): Promise<ReportNamedData[]> {
    const token = await this.lookupToken()
    return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/load-curve-report`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({start, end})
    }).then(this.handleErrors).then(res => res.json());
  }

  async fetchCombinedReportV2(tenant: ActiveTenant, reports: string[], selectedPeroid: SelectedPeriod): Promise<CombinedReportData[]> {
    const token = await this.lookupToken()
    return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/combined-report`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({...this.calcStartEndTime(selectedPeroid), reports: reports})
    }).then(this.handleErrors).then(res => res.json());
  }

  async fetchSummary(tenant: ActiveTenant, year: number, segment: number, type: string): Promise<RecordV2> {
    const token = await this.lookupToken()
    return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/summary`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({type: type, year: year, segment: segment})
    }).then(this.handleErrors).then(res => res.json()).then(res => res[0]);
  }

  // Raw 15-min interval data for the day view. Note: our energystore expects the
  // metering points in the request body ("meters"), not as ?cp= query params.
  async fetchRawV2(tenant: ActiveTenant, start: number, end: number, meterIds: string[],
                   signal?: AbortSignal): Promise<RawDataResponse> {
    const token = await this.lookupToken()
    return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/raw`, {
      method: 'POST',
      signal,
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({meters: meterIds, start, end})
    }).then(this.handleErrors).then(res => res.json());
  }

  async createReport(tenant: ActiveTenant, payload: ExcelReportRequest) {
    const token = await this.lookupToken()
    return fetch(`${ENERGY_API_SERVER}/eeg/${tenant.ecId}/excel/report/download`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    })
      .then(this.handleErrors)
      .then( response => this.handleDownload(response, "energy-export"));
  }

  async fetchBillingCheck(tenant: ActiveTenant, payload: BillingCheckRequest, signal?: AbortSignal, timeoutMs = 60000): Promise<BillingCheckResponse> {
    const controller = new AbortController()
    signal?.addEventListener('abort', () => controller.abort(), {once: true})
    const token = await this.lookupToken()
    if (controller.signal.aborted) {
      return Promise.reject(new DOMException("aborted", "AbortError"))
    }
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      return await fetch(`${ENERGY_API_SERVER}/eeg/v2/${tenant.ecId}/billing-check`, {
        method: 'POST',
        headers: {
          ...this.getSecureHeadersX(token, tenant.rcNr),
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }).then(this.handleErrors).then(res => res.json());
    } finally {
      clearTimeout(timer)
    }
  }

  // async fetchReport(tenant: string, ecId: string, year: number, segment: number, type: string, token?: string): Promise<EegEnergyReport> {
  //   if (!token) {
  //     token = await this.lookupToken()
  //   }
  //   return await fetch(`${ENERGY_API_SERVER}/eeg/${ecId}/report`, {
  //     method: 'POST',
  //     headers: {
  //       ...this.getSecureHeadersX(token, tenant),
  //       'Accept': 'application/json',
  //       'Content-Type': 'application/json'
  //     },
  //     body: JSON.stringify({type: type, year: year, segment: segment})
  //   }).then(this.handleErrors).then(res => res.json());
  //
  //   //   return await Http.post({
  //   //       url: `${ENERGY_API_SERVER}/query`,
  //   //       method: 'POST',
  //   //       headers: {
  //   //         ...this.getSecureHeaders(token, tenant),
  //   //         'Accept': 'application/json',
  //   //         "Content-Type": "application/json",
  //   //       },
  //   //       data: JSON.stringify(energyGraphqlQuery(tenant, year, month))
  //   //     }
  //   //   ).then(async res => {
  //   //     if (res.status === 200) {
  //   //       const data = await res.data;
  //   //       return data.data;
  //   //     }
  //   //   })
  // }

  async uploadEnergyFile(tenant: ActiveTenant, sheet: string, data: File): Promise<boolean> {
    const token = await this.lookupToken()
    return await fetch(`${ENERGY_API_SERVER}/query`, {
      method: 'POST',
      headers: {
        ...this.getSecureHeadersX(token, tenant.rcNr),
        'Accept': 'application/json',
        // 'Content-Type': 'multipart/form-data'
      },
      body: await uploadEnergyGraphqlMutation(tenant.rcNr, tenant.ecId, sheet, data)
    }).then(this.handleErrors).then(this.handleGQLResponse).then(_ => true);
  }

  calcStartEndTime(selectedPeroid: SelectedPeriod): {start: number, end: number} {
    const year = selectedPeroid.year
    const segment = selectedPeroid.segment
    const type = selectedPeroid.type
    switch (type) {
      case "YM":
        return {start: new Date(year, segment - 1).getTime(), end: new Date(year, segment, 0).getTime()}
      case "YQ":
        return {start: new Date(year, (segment * 3) - 3).getTime(), end: new Date(year, (segment * 3), 0).getTime()}
      case "YH":
        return {start: new Date(year, (segment * 6) - 6).getTime(), end: new Date(year, (segment * 6), 0).getTime()}
      case "YS": {   // summer 01.04.–30.09., winter 01.10.–31.03. of the next year (platform#258)
        const r = seasonRange(selectedPeroid)
        return {start: new Date(r.startYear, r.startMonth - 1).getTime(), end: new Date(r.endYear, r.endMonth, 0).getTime()}
      }
      default:
        return {start: new Date(year, 0).getTime(), end: new Date(year, 11, 31).getTime()}
    }
  }
}

// export const energyService = new EnergyService(authKeycloak);