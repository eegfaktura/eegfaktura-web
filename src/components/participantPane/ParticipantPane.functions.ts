import {Metering, MeteringEnergyGroupType, ParticipantBillType, REGISTERING_STATES} from "../../models/meteringpoint.model";
import {EegParticipant} from "../../models/members.model";
import {meteringEnergyGroup1} from "../../store/energy";
import {store} from "../../store";
import {hasOpenProblem, meterWindow} from "../../util/FilterHelper.unit";
import {EnergyReportResponse, MeterReport, ParticipantReport} from "../../models/energy.model";
import {EegTariff} from "../../models/eeg.model";
import {zvtTimeWindows} from "../../util/Helper.util";
import moment from "moment";
import {foldForSearch} from "../../util/Search.util";
import {ParticipantCp} from "../../models/reports.model";
import {localGaps} from "./BillingCheck.functions";

/** A metering point of the energy report request, with its supply gaps (platform#310). */
export const reportCp = (m: Metering, name: string): ParticipantCp => ({
  meteringPoint: m.meteringPoint,
  direction: m.direction,
  name,
  activeSince: moment(m.participantState.activeSince).valueOf(),
  inactiveSince: moment(m.participantState.inactiveSince).valueOf(),
  gaps: localGaps(m.participantState.gaps),
})

/**
 * The message after a member was approved (platform#320). No mail goes out at that moment: the member gets the first one
 * when the grid operator confirms the receipt of the registration, which only an online community sends.
 */
export const memberApprovedText = (firstname: string, email: string | undefined, online: boolean, registered: number): string => {
  const approved = `${firstname} ist nun Mitglied deiner EEG.`
  if (!online || registered === 0) return approved
  const sent = `${approved} Die Anmeldung wurde an den Netzbetreiber gesendet.`
  return email ? `${sent} Sobald er den Eingang bestätigt, bekommt das Mitglied eine E-Mail mit der Bitte um Datenfreigabe.` : sent
}

/**
 * A member a billing run includes (platform#194: always the whole community, no selection): active, with a tariff
 * on the member or on a registered metering point — the rule of the former „alle auswählen“. Members without a
 * tariff are named by „Daten prüfen“.
 */
export const isBillableParticipant = (p: EegParticipant): boolean =>
  p.status === "ACTIVE" && p.meters.reduce((c, e) => c || (e.tariff_id !== undefined && e.tariff_id !== null && e.status !== 'INIT'),
    p.tariffId !== undefined && p.tariffId != null)

/**
 * Why a billing run cannot start now (platform#189), or undefined when it can: the report of the period is still
 * loading, its load failed, or it holds no entry of a billable member. A run is never started with an empty list.
 */
export const billingRunBlocker = (reportLoading: boolean, reportError: string | undefined, allocationCount: number): string | undefined => {
  if (reportLoading) return "Die Energiedaten des Zeitraums werden noch geladen. Bitte kurz warten und erneut starten."
  if (reportError) return "Die Energiedaten des Zeitraums konnten nicht geladen werden. Bitte die Seite neu laden und erneut starten."
  if (allocationCount === 0) return "Im gewählten Zeitraum gibt es keine abrechenbaren Mitglieder (aktiv, mit Tarif) in den geladenen Energiedaten. „Daten prüfen“ zeigt Zählpunkte ohne Tarif."
  return undefined
}

/**
 * Tooltip of the € switch. The switch only opens or closes the billing view (the run is started there), so the text
 * names that; while it cannot be switched on, the reason. `canSwitchOn` is the switch's own state: while a report loads
 * the switch keeps its previous state, so the loading text only shows when it is off-limits.
 */
export const billingSwitchTooltip = (s: {canSwitchOn: boolean, on: boolean, hasPeriod: boolean, reportLoading: boolean,
                                          reportError: string | undefined, billableCount: number}): string => {
  if (!s.canSwitchOn) {
    if (!s.hasPeriod) return "Bitte zuerst einen Zeitraum wählen."
    if (s.reportLoading) return "Die Energiedaten des Zeitraums werden geladen."
    if (s.reportError) return "Die Energiedaten des Zeitraums konnten nicht geladen werden."
    if (s.billableCount === 0) return "Im Zeitraum gibt es keine abrechenbaren Mitglieder (aktiv, mit Tarif)."
  }
  return s.on ? "Abrechnungsmodus beenden" : "Abrechnungsmodus aktivieren"
}

// the metering points a run bills: those not in registration
const billedMeters = (participants: EegParticipant[]) =>
  new Set(participants.flatMap(p => p.meters.filter(m=>m.status !== "INIT").map(m => m.meteringPoint)))

/**
 * A report entry as billed: its allocation and the participation it belongs to. A member can hold a metering point
 * twice in one period with two active ranges, so the key holds the range the energystore echoes (from/until).
 */
export interface BilledEntry {
  key: string
  allocation: MeteringEnergyGroupType
}

const entryKey = (participantId: string, m: {meterId: string, from: number, until: number}) =>
  `${participantId}/${m.meterId}/${m.from}/${m.until}`

/** The energy of every billable member of the period from an energy report, as billing allocations. */
const billedEntries = (participantReport: ParticipantReport[], participants: EegParticipant[]): BilledEntry[] => {
  const activeMeters = billedMeters(participants)
  const billable = new Set(participants.filter(isBillableParticipant).map(p => p.id))

  return participantReport
    .filter(p => billable.has(p.participantId))
    .flatMap(p => {
      return p.meters.filter(m => activeMeters.has(m.meterId)).map(m => {
        // ZVT: die Fenster-Teilsummen (buckets) mit genau den Fenstern mitgeben, fuer die der energystore sie
        // berechnet hat (er schickt sie im Report zurueck), nicht mit den Fenstern des aktuellen Tarifs: nach
        // einer Tarifaenderung kann der Report noch der alte sein (platform#174). billing vergleicht die Fenster
        // mit dem Tarif und bricht fail-loud ab, wenn sie fehlen oder nicht (mehr) passen - nie eine Rechnung
        // mit Teilsummen zu anderen Fenstern.
        const timeWindows = m.timeWindows && m.timeWindows.length > 0 ? m.timeWindows : undefined
        return {key: entryKey(p.participantId, m), allocation: {
          participantId: p.participantId,
          meteringPoint: m.meterId,
          allocationKWh: m.meterDir === "GENERATION"
            ? m.report.summary.production - m.report.summary.allocation
            : m.report.summary.utilization,
          ...(timeWindows ? {timeWindows: timeWindows, buckets: m.report.buckets} : {})
        } as MeteringEnergyGroupType}
      })//.filter(e => e.allocationKWh > 0)
    })
};

/** The billed entries of the loaded energy report (shown without windows); built when the run starts. */
export const billedReportEntries = (participants: EegParticipant[]): BilledEntry[] =>
  billedEntries(meteringEnergyGroup1(store.getState()), participants)

/** The energy of every billable member of the period, from the loaded energy report (shown without windows). */
export const buildAllocationMap = (participants: EegParticipant[]): MeteringEnergyGroupType[] =>
  billedReportEntries(participants).map(e => e.allocation)

/**
 * The report request for the time-based (ZVT) metering points a run bills, with the windows of their tariffs. The
 * shown report is loaded without windows, so the energystore answers it from its day sums; only a billing run needs
 * the per-window sums (buckets) — platform#289, concept day sums stage 5. Empty without a time-based tariff.
 */
export const zvtBillingRequest = (participants: EegParticipant[], tariffById: Record<string, EegTariff>): ParticipantReport[] => {
  const activeMeters = billedMeters(participants)
  return participants.filter(isBillableParticipant).map(p => ({
    participantId: p.id,
    meters: p.meters.filter(m => !!m.participantState && activeMeters.has(m.meteringPoint)).flatMap(m => {
      const timeWindows = zvtTimeWindows(tariffById[m.tariff_id])
      return timeWindows ? [{...meterWindow(m), timeWindows} as MeterReport] : []
    }),
  } as ParticipantReport)).filter(p => p.meters.length > 0)
}

export const ZVT_REPORT_FAILED = "Die Energiemengen der Zeitfenster-Tarife konnten nicht geladen werden. " +
  "Die Abrechnung wurde nicht gestartet. Bitte erneut versuchen."

/** Time-based metering points came back without their per-window sums; the message names them for the user. */
export class ZvtWindowsMissing extends Error {
  constructor(meteringPoints: string[]) {
    super(`Für ${meteringPoints.length === 1 ? "den Zählpunkt" : "die Zählpunkte"} ${meteringPoints.join(", ")} ` +
      "fehlen die Energiemengen der Zeitfenster. Die Abrechnung wurde nicht gestartet. Bitte erneut versuchen.")
  }
}

/**
 * The allocations of a billing run or preview from the billed entries of the loaded report. Without a time-based
 * tariff those, no further request. With one, the report of the time-based metering points is fetched again with
 * their windows, and their allocations come from that answer, built as before. Rejects when that fetch fails or a
 * time-based metering point comes back without windows or buckets (ZvtWindowsMissing): the run must not start
 * (billing also refuses a time-based tariff without buckets).
 */
export const buildBillingAllocations = async (entries: BilledEntry[], participants: EegParticipant[],
                                              tariffById: Record<string, EegTariff>,
                                              fetchReport: (request: ParticipantReport[]) => Promise<EnergyReportResponse>)
  : Promise<MeteringEnergyGroupType[]> => {
  const request = zvtBillingRequest(participants, tariffById)
  if (request.length === 0) return entries.map(e => e.allocation)
  const timeBased = new Set(request.flatMap(p => p.meters.map(m => entryKey(p.participantId, m))))
  const timeBasedMeters = new Set(request.flatMap(p => p.meters.map(m => `${p.participantId}/${m.meterId}`)))
  const knownRanges = new Set(participants.flatMap(p => p.meters.filter(m => !!m.participantState).map(m =>
    entryKey(p.id, meterWindow(m)))))
  // an entry whose range is not one requested (not echoed) counts as time-based when its metering point is: never billed
  // without windows by mistake
  const needsWindows = (e: BilledEntry) => timeBased.has(e.key)
    || (!knownRanges.has(e.key) && timeBasedMeters.has(`${e.allocation.participantId}/${e.allocation.meteringPoint}`))
  const report = await fetchReport(request)
  const withWindows = new Map(billedEntries(report.participantReports ?? [], participants).map(e => [e.key, e.allocation]))
  const missing = new Set<string>()
  const allocations = entries.map(e => {
    if (!needsWindows(e)) return e.allocation
    const allocation = withWindows.get(e.key)
    if (!allocation?.buckets?.length || !allocation.timeWindows?.length) missing.add(e.allocation.meteringPoint)
    return allocation ?? e.allocation
  })
  if (missing.size > 0) throw new ZvtWindowsMissing([...missing])
  return allocations
}

/**
 * List view only: adds the metering points with an open problem (rejected, invalid, revoked registration) or a
 * registration in progress that the period filter dropped, e.g. a re-registration after leaving (it keeps the old
 * inactive date until the grid operator completes it). Billing, reports and counts keep
 * using the period-filtered participants, so these metering points are never billed outside their period.
 */
export const withOpenProblems = (periodParticipants: EegParticipant[], allParticipants: EegParticipant[]) =>
  periodParticipants.map(p => {
    const extra = (allParticipants.find(a => a.id === p.id)?.meters ?? [])
      .filter(m => (hasOpenProblem(m) || REGISTERING_STATES.includes(m.processState)) && !p.meters.some(x => x.meteringPoint === m.meteringPoint))
    return extra.length > 0 ? {...p, meters: [...p.meters, ...extra]} : p
  })

// Gross amount of a member in a billing run: positive is paid by the member, negative is paid to the member.
// The same items as on the documents and in the Excel export, metering point fees and the joining fee included.
export const billTotal = (bill: ParticipantBillType) =>
  bill.meteringPoints.reduce((sum, m) => sum + m.amount,
    bill.participantFee + (bill.meteringPointFeeSum ?? 0) + (bill.joiningFee ?? 0))

export const filterMeters = (p: EegParticipant[], hideProducers: boolean, hideConsumers: boolean, showEmptyMembers: boolean = true) => {
  return p
    .map((ip) => {
      return {
        ...ip,
        meters: ip.meters.filter((m) => {
          if (m.direction === "GENERATION" && hideProducers) return false;
          if (m.direction === "CONSUMPTION" && hideConsumers) return false;
          return true;
        }),
      } as EegParticipant;
    })
    .filter((m) => (m.meters.length > 0 || showEmptyMembers));
};

// Search of the member list (platform#244): the input is split at spaces into terms; a member matches when every term
// is found in one of its fields (last name, first name, member number, e-mail) or in one of its metering points
// (number, name), ignoring case and accents like the other searches („muller“ finds „Müller“). Terms that the member's
// own fields do not cover narrow its metering points to the hits; a term that hits the member itself keeps all its
// metering points (platform#253: „markt“ shows every metering point of „Marktgemeinde …“, not only „Pumpwerk
// Marktplatz“).
export const filterSearchQuery = (entities: EegParticipant[], query: string | undefined) => {
  const terms = foldForSearch(query ?? "").split(/\s+/).filter(t => t.length > 0)
  if (terms.length === 0) {
    return entities
  }
  const has = (value: string | null | undefined, term: string) => !!value && foldForSearch(value).includes(term)
  const memberHas = (d: EegParticipant, term: string) =>
    has(d.lastname, term) || has(d.firstname, term) || has(d.participantNumber, term) || has(d.contact?.email, term)
  const meterHas = (m: Metering, term: string) => has(m.meteringPoint, term) || has(m.equipmentName, term)

  return entities.reduce((r: EegParticipant[], d: EegParticipant) => {
    const meters = d.meters ?? []
    if (!terms.every(t => memberHas(d, t) || meters.some(m => meterHas(m, t)))) {
      return r
    }
    // Narrow the meters by the terms the member's own fields do not cover; none left: all meters stay.
    // Meters holding all of them („pv dach“ shows „PV Dach“ only), else those holding any. Each term is in some
    // meter (check above), so the list is never empty.
    const rest = terms.filter(t => !memberHas(d, t))
    if (rest.length === 0) {
      r.push({...d})
      return r
    }
    let hitMeters = meters.filter(m => rest.every(t => meterHas(m, t)))
    if (hitMeters.length === 0) {
      hitMeters = meters.filter(m => rest.some(t => meterHas(m, t)))
    }
    r.push({...d, meters: hitMeters})
    return r
  }, [] as EegParticipant[])
}

// Uploads the documents chosen when a member is activated. A failed upload must not stop the
// activation: resolves with a warning text for the user instead, undefined when all went well.
export const uploadActivationDocuments = (upload: (files: File[]) => Promise<unknown>, files: File[]): Promise<string | undefined> => {
  if (files.length === 0) {
    return Promise.resolve(undefined)
  }
  return upload(files).then(
    () => undefined,
    (e) => `Nicht hochgeladen: ${e instanceof Error ? e.message : String(e)}. Die Dokumente können später im Bereich Verträge hochgeladen werden.`)
}

// A download with a busy overlay (no second click while it runs) and an error toast with the reason (261024-ca14).
export const downloadWithFeedback = async (
  download: () => Promise<unknown>,
  busy: {show: (message: string) => Promise<unknown>, hide: () => Promise<unknown>},
  failed: (message: string) => void,
  what: string,
) => {
  await busy.show(`${what} wird erstellt ...`)
  try {
    await download()
    await busy.hide()
  } catch (e) {
    await busy.hide()
    const reason = e instanceof Error && e.message ? ` (${e.message})` : ""
    failed(`Die ${what} konnte nicht erstellt werden.${reason}`)
  }
}
