import {MeterDirectionType} from "./meteringpoint.model";

// Request and response of energystore POST /eeg/v2/{ecId}/billing-check (platform#148).
// All times are epoch ms.

// A run of days without supply: epoch ms of the start of the first and of the last local day (platform#310)
export interface GapRange {
  from: number
  to: number
}

export interface BillingCheckCp {
  meteringPoint: string
  direction: MeterDirectionType
  activeSince: number
  inactiveSince: number
  gaps?: GapRange[]
}

export interface BillingCheckRequest {
  start: number
  end: number
  cps: BillingCheckCp[]
}

export interface BillingCheckMeter extends BillingCheckCp {
  l3Count: number
  l3Days: string[]
  firstData: number | null
  lastData: number | null
  // quarter hours without a value in the active part of the period and the days with one (YYYY-MM-DD);
  // missing from an energystore without this field
  missingCount?: number
  missingDays?: string[]
  // local days (YYYY-MM-DD, chronological) with values inside one of the gaps of the metering point (platform#310);
  // missing from an energystore without this field
  gapValueDays?: string[]
}

export interface BillingCheckTotals {
  produced: number      // producer G.01
  consumed: number      // consumer G.01
  allocated: number     // consumer G.02, share of the community production
  selfCovered: number   // consumer G.03
  surplus: number       // producer P.01
}

export interface BillingCheckResponse {
  periodStart: number
  periodEnd: number
  meters: BillingCheckMeter[]
  totals: BillingCheckTotals
}
