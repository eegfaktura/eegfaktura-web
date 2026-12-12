import {GapRange} from "./billingCheck.model";



export type InvestigatorCP = {
  meteringPoint: string
  direction: string
  name: string
}

export type ExcelReportRequest = {
  start: number;
  end: number;
  communityId: string;
  cps: ParticipantCp[];
  // without the sheet „Energiedaten“ (platform#303)
  summaryOnly?: boolean;
}

export type CpPeriodType = {
  begin: string;
  end: string;
}

export type ParticipantCp = {
  meteringPoint: string
  direction: string
  name: string
  activeSince: number
  inactiveSince: number
  gaps?: GapRange[]
}