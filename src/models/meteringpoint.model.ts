import {EnergyBucket, TariffTimeWindow} from "./energy.model";

export interface ParticipantState {
  activeSince: Date
  inactiveSince: Date
}

export type MeteringStateType = "INIT" | "ACTIVE" | "INACTIVE"
export type MeteringProcessStateType = "NEW" | "INIT" | "PENDING" | "APPROVED" | "ACTIVE" | "INACTIVE" | "REJECTED" | "REVOKED" | "INVALID"
// the registration is on its way: requested at the grid operator, not yet answered
export const REQUESTED_STATES: string[] = ["INIT", "PENDING", "APPROVED"]
// a registration is running: not yet sent (NEW) or requested
export const REGISTERING_STATES: string[] = ["NEW", ...REQUESTED_STATES]
export type MeterDirectionType = "GENERATION" | "CONSUMPTION"

// type MapMeterType<PropType> =
//   PropType extends Metering ? Metering & ActivationProps : PropType;
//
// type MapParticipantObject<T> = {
//   [PropertyKey in keyof T]:
//   MapMeterType<T[PropertyKey]>;
// }

export interface Metering {
  meteringPoint: string;
  consentId: string;
  direction: MeterDirectionType;
  ownValue: number;
  totalValue: number;
  participantId: string;
  equipmentName: string;
  transformer: string;
  inverterid: string;
  tariff_id: string;
  street: string;
  streetNumber: string;
  city: string;
  zip: string,
  status: MeteringStateType,
  statusCode: number,
  // "YYYY-MM-DD" from the backend and the date pickers; a Date goes out as UTC, which can be the day before
  registeredSince: Date | string,
  gridOperatorId: string,
  gridOperatorName: string,
  allocationFactor: number,
  modifiedAt: number,
  modifiedBy: string,
  processState: MeteringProcessStateType,
  participantState: ParticipantState,
  partFact: number,
  activationMode: 'ONLINE' | 'OFFLINE'
  enabled: boolean
  // from the grid operator's metering point list (platform#229), read only, null = unknown; not shown in V1
  // (platform#246). The saves send them along, the backend ignores them
  techCode?: string | null
  fuelCode?: string | null
}

/*
export interface ActivationProps {
  enabled: boolean
  activationCode: string
  activationMode: 'ONLINE' | 'OFFLINE'
}
*/

//@TODO: Refactor diesen Type --> billing.model.ts (o.ä.)
export interface ClearingPreviewRequest {
  tenantId: string;
  clearingPeriodType: string;
  clearingPeriodIdentifier: string;
  allocations: MeteringEnergyGroupType[];
  preview: boolean;
  clearingDocumentDate: String;
}

//@TODO: Refactor diesen Type --> billing.model.ts (o.ä.)
export interface ClearingPreviewResponse {
  abstractText : string;
  billingRunId : string;
  participantAmounts: ParticipantBillType[];
}

// Antwort des asynchronen Abrechnungsstarts (POST /api/billing):
// 202 = gestartet, 409 = läuft bereits (billingRunId des laufenden Laufs),
// 400/503 = abgelehnt (abstractText = Meldung). Siehe konzept-async-billing-run.md.
export interface ClearingStartResponse {
  status: number;
  billingRunId?: string;
  abstractText?: string;
}

//@TODO: Refactor diesen Type --> billing.model.ts (o.ä.)
export interface BillingRun {
  id: string;
  clearingPeriodType: string;
  clearingPeriodIdentifier: string;
  tenantId: string;
  runStatus: "NEW" | "DONE" | "CANCELLED" | "RUNNING" | "FAILED";
  runStatusDateTime: string;
  errorSummary?: string;
  mailStatus: string;
  mailStatusDateTime: string;
  sepaStatus: string;
  sepaStatusDateTime: string;
  numberOfInvoices: string;
  numberOfCreditNotes: string;
  // billing: the last mail run sent the default text, the EEG's own text could not be used (platform#280)
  mailTemplateFallback?: boolean;
}

//@TODO: Refactor diesen Type --> billing.model.ts (o.ä.)
export interface InvoiceDocumentResponse {
  name: string;
  mimeType: string;
  tenantId: string;
  fileDataId: string;
  billingDocumentId: string;
  participantId: string;
}

// The amounts of one billing document (billing: GET /billingRuns/{id}/billingDocuments); only the fields used here.
export interface BillingDocumentAmounts {
  billingDocumentType: "INVOICE" | "CREDIT_NOTE" | "CREDIT_NOTE_RC" | "INFO";
  netAmountInEuro: number | null;
  vat1Percent: number | null;
  vat1SumInEuro: number | null;
  vat2Percent: number | null;
  vat2SumInEuro: number | null;
  grossAmountInEuro: number | null;
  participantId: string | null;
  recipientName: string | null;
}

export interface MeteringEnergyGroupType {
  participantId: string;
  meteringPoint: string;
  allocationKWh: number;
  // ZVT: Fenster-Teilsummen aus dem energystore-Report + verwendete
  // Fenster-Definitionen (Konsistenz-Guard in billing). Nur bei
  // zeitbasierten Tarifen gesetzt.
  buckets?: EnergyBucket[];
  timeWindows?: TariffTimeWindow[];
}

export interface MeteringBillType {
  id: string;
  amount: number;
}

export interface ParticipantBillType {
  id: string;
  amount: number;
  participantFee: number;
  // Missing from older billing versions.
  meteringPointFeeSum?: number;
  // platform#217, gross; missing from older billing versions.
  joiningFee?: number;
  meteringPoints: MeteringBillType[]
}