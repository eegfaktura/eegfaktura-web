import moment from "moment";
import {EegParticipant} from "../../models/members.model";
import {BillingCheckResponse} from "../../models/billingCheck.model";
import {activeMetersInPeriod, buildBillingCheckRequest, CheckedMeter} from "../participantPane/BillingCheck.functions";

// Values inside a supply gap of a metering point (platform#310): the data or the gap is wrong. The "Lastverlauf" card
// marks the bars with such days, next to the Bilanzdifferenz.

export const GAP_VALUES_LABEL = "Werte in Versorgungslücke"
export const GAP_CHECK_FAILED = "Prüfung auf Werte in Versorgungslücken nicht möglich"
export const GAP_HELP = "Werte in einer Versorgungslücke: Der Zählpunkt hat Werte an Tagen, die in einer Versorgungslücke " +
  "liegen. Entweder sind die Daten falsch oder die Lücke ist es (z. B. hat der Netzbetreiber das Abmeldedatum " +
  "nachträglich geändert) – bitte klären."

export type GapValueMeter = { meteringPoint: string, days: string[] }  // days: YYYY-MM-DD

const DAY = "YYYY-MM-DD"

/** The metering points of the participants that are active in [start, end] and have a gap overlapping it. */
export const metersWithGapIn = (participants: EegParticipant[], start: Date, end: Date): CheckedMeter[] => {
  const from = moment(start).startOf('day').valueOf()
  const to = moment(end).startOf('day').valueOf()
  return activeMetersInPeriod(participants, start, end)
    .filter(m => m.gaps?.some(g => g.from <= to && g.to >= from))
}

/** The billing check request for those metering points; undefined when no gap overlaps the period (no call). */
export const gapCheckRequest = (participants: EegParticipant[], start: Date, end: Date) => {
  const meters = metersWithGapIn(participants, start, end)
  return meters.length > 0 ? buildBillingCheckRequest(meters, start, end) : undefined
}

/** The gap value days per metering point from the answer (in request order); an owner change merges its entries. */
export const gapValueMeters = (request: { cps: { meteringPoint: string }[] }, res: BillingCheckResponse): GapValueMeter[] => {
  const byPoint = new Map<string, Set<string>>()
  res.meters.forEach((r, i) => {
    const id = request.cps[i]?.meteringPoint
    if (!id || !r.gapValueDays?.length) return
    const days = byPoint.get(id) ?? new Set<string>()
    r.gapValueDays.forEach(d => days.add(d))
    byPoint.set(id, days)
  })
  return Array.from(byPoint, ([meteringPoint, days]) => ({meteringPoint, days: Array.from(days).sort()}))
}

/**
 * First and last day (YYYY-MM-DD) of a load-curve bar by its name: "D:MM:DD:weekday" (the year comes from the
 * period [start, end]), "W:ISO year:week:week", "M:year:month:month" (energystore loadCurve_function.go).
 */
export const barDays = (code: string | undefined, start: Date, end: Date): [string, string] | undefined => {
  const [kind, a, b] = (code ?? "").split(':')
  switch (kind) {
    case 'D': {
      for (let y = start.getFullYear(); y <= end.getFullYear(); y++) {
        const d = moment(new Date(y, Number(a) - 1, Number(b)))
        if (d.month() === Number(a) - 1 && d.isBetween(moment(start).startOf('day'), moment(end).endOf('day'), undefined, '[]')) {
          return [d.format(DAY), d.format(DAY)]
        }
      }
      return undefined
    }
    case 'W': {
      const w = moment().isoWeekYear(Number(a)).isoWeek(Number(b))
      return [w.clone().startOf('isoWeek').format(DAY), w.clone().endOf('isoWeek').format(DAY)]
    }
    case 'M': {
      const m = moment(new Date(Number(a), Number(b) - 1, 1))
      return [m.format(DAY), m.clone().endOf('month').format(DAY)]
    }
    default: return undefined
  }
}

/** Axis names of the bars that contain a gap value day, with the metering points concerned. */
export const gapBars = (bars: { name: string, code?: string }[], meters: GapValueMeter[], start: Date, end: Date): Map<string, string[]> => {
  const result = new Map<string, string[]>()
  bars.forEach(b => {
    const range = barDays(b.code, start, end)
    if (!range) return
    const points = meters.filter(m => m.days.some(d => d >= range[0] && d <= range[1])).map(m => m.meteringPoint)
    if (points.length > 0) result.set(b.name, points)
  })
  return result
}

/** All bars marked with "!": Bilanzdifferenz or values in a gap. */
export const markedBars = (unbalanced: Set<string>, gaps: Map<string, string[]>) =>
  new Set([...Array.from(unbalanced), ...Array.from(gaps.keys())])

/** The value of the gap series in the chart tooltip: the metering points. */
export const gapTooltip = (points: string[] | undefined) => (points ?? []).join(", ")
