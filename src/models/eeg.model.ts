export interface Eeg {
  id: string
  name: string;
  rcNumber: string;
  legal: string;
  salesTax: string;
  taxNumber: string;
  vatNumber: string;
  businessNr: string;
  settlement: string;
  description: string;
  gridOperator: string;
  operatorName: string;
  contactPerson: string;
  settlementInterval: 'MONTHLY' | "ANNUAL" | "BIANNUAL" | "QUARTER";
  allocationMode: "DYNAMIC" | "STATIC"
  area: "LOCAL" | "REGIONAL" | "BEG" | "GEA" | "P2P" | "EVA"
  // zone level 1–7 from the metering point list (platform#229), read only; null or missing = unknown
  ecZoneLevel?: number | null
  communityId: string;
  address: Address;
  contact: Contact;
  accountInfo: AccountInfo;
  optionals: Optionals;
  online: boolean;
  createdAt?: string;
}

export interface EegOwner {
  username: string
  password: string
  confirmPassword: string
  firstname: string
  lastname: string
  email: string
}

export interface EegPonton {
  smtpHost: string
  smtpPort: number
  smtpUsername: string
  smtpPassword: string
  smtpConfirmPassword: string
}


export interface Address {
  street: string;
  streetNumber: string;
  zip: string;
  city: string;
  type: "BILLING" | "RESIDENCE"
}

export interface Contact {
  phone: string;
  email: string;
}

export interface AccountInfo {
  iban: string;
  bic?: string;
  owner: string;
  bankName: string;
  sepa: boolean;
  creditorId?: string;
  mandateReference: string;
  mandateDate?: Date;
  sepaDirectDebit: SepaDirectDebitType;
}

export interface Optionals {
  website: string;
}

export interface BillingConfig {
  id : string;
  tenantId : string;
  headerImageFileDataId : string;
  footerImageFileDataId : string;
  createCreditNotesForAllProducers : boolean;
  beforeItemsTextInvoice : string;
  beforeItemsTextCreditNote : string;
  beforeItemsTextInfo : string;
  afterItemsTextInvoice : string;
  afterItemsTextCreditNote : string;
  afterItemsTextInfo : string;
  termsTextInvoice : string;
  termsTextCreditNote : string;
  termsTextInfo : string;
  footerText : string;
  documentNumberSequenceLength : number;
  customTemplateFileDataId : string;
  invoiceNumberPrefix : string;
  invoiceNumberStart : number;
  creditNoteNumberPrefix : string;
  creditNoteNumberStart : number;
  // platform#252/#305: optional, an older billing does not send them (see EegBillingConfig.functions)
  ccToEeg? : boolean;
  printIssuerPhone? : boolean;
}



// Send report of a billing run (billing GET /billingRuns/tenant/{tenant}/mailReports, platform#252 stage 1).
// Stage 1 reports only what billing knows: the mail was handed over to the mail server or not; no delivery status.
export type MailOutcome = "HANDED_OVER" | "INVALID_ADDRESS" | "NO_MAIL_DOMAIN" | "FAILED"

export interface MailProblem {
  participantNumber: string
  name: string
  email?: string
  outcome: MailOutcome
  detail?: string
}

export interface MailReport {
  billingRunId: string
  clearingPeriodType: string
  clearingPeriodIdentifier: string
  mailStatus: "SENT" | "FAILED" | "IN PROGRESS"
  sentAt?: string
  domainCheck: "CHECKED" | "UNAVAILABLE" | "OFF"
  documents: number
  handedOver: number
  notSent: number
  problems: MailProblem[]
}

export interface NotificationEntry {
  type: string
  process: string
  date: Date
  notification: object
  // list key of entries without a backend id
  key?: string
}


// '' = not chosen yet: no direct debit (platform#143)
export type SepaDirectDebitType = 'B2B' | 'CORE' | 'NONE' | '';

export enum RateTypeEnum {
  AHEAD = "Vorauszahlung",
  DISCOUNT = "Rabatt",
  CENTPERKWH = "Cent pro kWh",
  INCLUDEKWH = "Inklusive kWh",
  DISCOUNTINPERCENT = "Rabatt in %",
  FIXSUM = "Pauschalbetrag",
  FIXSUM1 = ""
}


export interface EegTariff {
  version?: number;
  id: string;
  name: string;
  type: "EEG" | "EZP" | "VZP" | "AKONTO";
  useVat: boolean
  useMeteringPointFee: boolean
  vatSupplementaryText?: string
  vatInPercent?: string
  accountNetAmount?: string
  accountGrossAmount?: string
  participantFee?: number
  baseFee?: string
  businessNr?: string
  centPerKWh?: number
  freeKWh?: number
  discount?: number
  meteringPointFee?: number
  meteringPointVat?: number
  billingPeriod?: string
  // ZVT (zeitvariabler Tarif): centPerKWh ist der Basispreis; bis zu zwei
  // Zeitfenster mit eigenem Preis (HH:MM, 15-min-Raster, Von>Bis = Mitternacht)
  useTimeTariff?: boolean
  timeTariff1Active?: boolean
  timeTariff1Name?: string
  timeTariff1From?: string
  timeTariff1To?: string
  timeTariff1CentPerKWh?: number
  timeTariff2Active?: boolean
  timeTariff2Name?: string
  timeTariff2From?: string
  timeTariff2To?: string
  timeTariff2CentPerKWh?: number
  // Joining fee (type EEG only, 0/false otherwise): net amount in €, charged once with the member's first energy
  // billing, with its own VAT setting (platform#217)
  joiningFee?: number
  joiningFeeUseVat?: boolean
  joiningFeeVatInPercent?: number
  // Text of the joining fee on the invoice (platform#260); a backend with the field always sends one,
  // „Beitrittsgebühr“ unless the community changed it; an older backend sends none (the form then shows the default)
  joiningFeeText?: string
}

// billing GET /api/billingDocuments/tenant/{tenantId}/joiningFeeState: one entry per member with a final document
// in the community (members without one are missing = not energy billed, no fee); passed on to the member export
export interface JoiningFeeState {
  participantId: string
  energyBilled: boolean
  joiningFee: { documentNumber: string, documentDate: string } | null
  // extension 2026-10-27, missing from an older billing: the fee is requested for the next final run / was paid
  // outside eegfaktura (members with only such a record are listed too)
  requested?: boolean
  paidExternally?: { paidOn: string, note: string | null } | null
}

// billing GET /api/billingRuns/tenant/{tenantId}/settlementState (platform#230): period identifiers of the final runs
// with documents and of the runs being calculated; web passes them on to the backend for the interval change
export interface SettlementState {
  finalPeriods: string[]
  runningPeriods: string[]
}

// backend POST /eeg/settlementinterval: the check (dryRun) or the change; effectiveFrom null = at once
export interface SettlementIntervalResult {
  allowed: boolean
  effectiveFrom: string | null
  lastFinalPeriod: string | null
  message: string
  earliestFrom: string | null
  eeg: Eeg | null
}

// billing PUT .../participants/{participantId}/joiningFee
export type JoiningFeeRecord =
  | { kind: "CHARGE_REQUESTED" }
  | { kind: "PAID_EXTERNALLY", paidOn: string, note: string | null }

export enum MONTHNAME {
  Januar = 1,
  Februar,
  März,
  April,
  Mai,
  Juni,
  Juli,
  August,
  September,
  Oktober,
  November,
  Dezember
}

export enum MONTHNAMESHORT {
  Jan = 1,
  Feb,
  Mär,
  Apr,
  Mai,
  Jun,
  Jul,
  Aug,
  Sep,
  Okt,
  Nov,
  Dez
}

export interface EdaProcess {
  name: string
  description: string
  type: 'CR_REQ_PT' | 'EC_REQ_ONL' | 'HISTORY' | 'CM_REV_CUS' | 'EC_PRTFACT_CHANGE' | 'EC_PODLIST'
  enabled: boolean
}


export class Message {
  constructor(public properties: { [key: string]: any | any[]; }) {
  }

  private getValue = (prop: string): any => this.properties ? this.properties[prop] ? this.properties[prop] : "-" : "-"

  public get type(): string {
    return this.getValue("type")
  }
  public get meteringPoint(): string | string[] {
    if (this.properties) {
      return this.properties["meteringPoint"] ? this.properties["meteringPoint"] as string : this.properties["meteringPoints"] ? this.properties["meteringPoints"].join(", ") : "-"
    }
    return "-"
  }
  public get responseCode(): string | string[] {
    const value = this.getValue("responseCodes")
    if (value instanceof Array) {
      return (value as string[]).join(", ")
    }

    return value as string
  }

  /**
   * Log-style notifications (mail errors, Excel import) carry a
   * `messages` array built from the backend's LogMessage
   * (`{kind, metering_point, message_code, message}`).
   */
  public get logMessages(): { kind: string; metering_point: string; message_code: string; message: string }[] {
    const value = this.properties ? this.properties["messages"] : undefined
    return Array.isArray(value) ? value : []
  }
}

export interface EegNotification {
  id: number;
  date: Date;
  type: 'ERROR' | 'MESSAGE' | 'NOTIFICATION';
  process: string;
  message: Message;
}

export type EdaHistories = Record<string, Record<string, Array<any>>>

export interface ActiveTenant {
  tenant: string
  ecId: string
  rcNr: string
}
