import {describe, expect, it} from "vitest";
import moment from "moment";
import {EegParticipant} from "../../../models/members.model";
import {Metering} from "../../../models/meteringpoint.model";
import {EegTariff} from "../../../models/eeg.model";
import {BillingCheckResponse} from "../../../models/billingCheck.model";
import {
  activeMetersInPeriod,
  buildBillingCheckRequest,
  checkTariffs,
  evaluateBillingChecks,
  formatDayRanges,
  kWhDiff,
  localGaps,
} from "../../../components/participantPane/BillingCheck.functions";

const start = new Date(2026, 1, 1)
const end = new Date(2026, 1, 28)

const meter = (meteringPoint: string, m: Partial<Metering> & { since?: string, until?: string }): Metering => ({
  meteringPoint,
  direction: 'CONSUMPTION',
  status: 'ACTIVE',
  tariff_id: 'T1',
  participantState: {activeSince: new Date(m.since ?? "2025-01-01"), inactiveSince: new Date(m.until ?? "2999-12-31")},
  ...m,
} as Metering)

const participant = (id: string, meters: Metering[], tariffId?: string): EegParticipant =>
  ({id, firstname: "Max", lastname: id, tariffId, meters} as EegParticipant)

const rates = {T1: {id: 'T1', type: 'VZP'} as EegTariff}

const energy = (over: Partial<BillingCheckResponse> = {}): BillingCheckResponse => ({
  periodStart: start.getTime(),
  periodEnd: moment(end).hour(23).minute(45).valueOf(),
  meters: [],
  totals: {produced: 100, consumed: 120, allocated: 80, selfCovered: 70, surplus: 20},
  ...over,
})

describe("BillingCheck functions", () => {
  it("selects metering points active in the period, owner change gives two entries", () => {
    const meters = activeMetersInPeriod([
      participant("A", [
        meter("AT1", {}),
        meter("AT2", {until: "2026-01-31"}),            // inactive before the period
        meter("AT3", {since: "2026-03-01"}),            // active after the period
        meter("AT4", {status: 'INIT'}),                 // never activated
        meter("AT5", {since: "2026-02-28"}),            // activated on the last day
      ]),
      participant("B", [meter("AT6", {until: "2026-02-10"})]),  // earlier owner
      participant("C", [meter("AT6", {since: "2026-02-11"})]),  // new owner
    ], start, end)

    expect(meters.map(m => `${m.participantName}:${m.meteringPoint}`))
      .toEqual(["Max A:AT1", "Max A:AT5", "Max B:AT6", "Max C:AT6"])
  })

  it("warns for a missing or archived metering point tariff, not for a missing member fee tariff", () => {
    const meters = activeMetersInPeriod([
      participant("A", [meter("AT1", {})]),                         // member without fee tariff: OK
      participant("B", [meter("AT2", {tariff_id: undefined as unknown as string})]),
      participant("C", [meter("AT3", {tariff_id: "ARCHIVED"})]),   // not among the active tariffs
    ], start, end)

    const result = checkTariffs(meters, rates)
    expect(result.status).toBe('WARNING')
    expect(result.missing.map(m => m.meteringPoint)).toEqual(["AT2", "AT3"])
    expect(checkTariffs(meters.slice(0, 1), rates).status).toBe('OK')
  })

  it("builds the request with the active windows in order", () => {
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {since: "2026-02-05"})])], start, end)
    expect(buildBillingCheckRequest(meters, start, end)).toEqual({
      start: start.getTime(),
      end: end.getTime(),
      cps: [{meteringPoint: "AT1", direction: 'CONSUMPTION',
        activeSince: new Date(2026, 1, 5).getTime(), inactiveSince: new Date(2999, 11, 31).getTime()}],
    })
  })

  it("passes the supply gaps as local-day ms; a missing field means none (platform#310)", () => {
    const gaps = [{from: "2026-02-10", to: "2026-02-12"}, {from: "2026-02-20", to: "2026-02-20"}]
    expect(localGaps(gaps)).toEqual([
      {from: new Date(2026, 1, 10).getTime(), to: new Date(2026, 1, 12).getTime()},
      {from: new Date(2026, 1, 20).getTime(), to: new Date(2026, 1, 20).getTime()}])
    expect(localGaps(undefined)).toBeUndefined()
    expect(localGaps([])).toBeUndefined()

    const withGaps = {...meter("AT1", {}), participantState: {...meter("AT1", {}).participantState, gaps}}
    const meters = activeMetersInPeriod([participant("A", [withGaps, meter("AT2", {})])], start, end)
    const cps = buildBillingCheckRequest(meters, start, end).cps
    expect(cps[0].gaps).toEqual(localGaps(gaps))
    expect(cps[1].gaps).toBeUndefined()
  })

  it("evaluates L3, balance and completeness", () => {
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {}), meter("AT2", {})])], start, end)
    const e = energy()
    const full = {firstData: e.periodStart, lastData: e.periodEnd}

    const ok = evaluateBillingChecks(meters, rates, energy({
      meters: [
        {...buildBillingCheckRequest(meters, start, end).cps[0], l3Count: 0, l3Days: [], ...full},
        {...buildBillingCheckRequest(meters, start, end).cps[1], l3Count: 0, l3Days: [], ...full},
      ],
    }))
    expect(ok.l3.status).toBe('OK')
    expect(ok.balance.status).toBe('WARNING')     // 20 kWh produced, not distributed
    expect(ok.completeness.status).toBe('OK')

    const until = moment(end).subtract(2, 'day').hour(23).minute(45).valueOf()
    const warn = evaluateBillingChecks(meters, rates, energy({
      meters: [
        {...buildBillingCheckRequest(meters, start, end).cps[0], l3Count: 0, l3Days: [], firstData: e.periodStart, lastData: until},
        {...buildBillingCheckRequest(meters, start, end).cps[1], l3Count: 2, l3Days: ["2026-02-10"], firstData: e.periodStart, lastData: until},
      ],
      totals: {...e.totals, allocated: 100.01},
    }))
    expect(warn.l3.status).toBe('WARNING')
    expect(warn.l3.findings).toHaveLength(1)
    expect(warn.l3.findings[0]).toMatchObject({count: 2, days: ["2026-02-10"]})
    expect(warn.l3.findings[0].meter.meteringPoint).toBe("AT2")
    expect(warn.balance.status).toBe('WARNING')
    expect(warn.completeness.status).toBe('WARNING')
    expect(warn.completeness.incomplete.map(m => [m.meter.meteringPoint, m.lastData])).toEqual([["AT1", until], ["AT2", until]])
  })

  it("warns per metering point with values in a supply gap; an energystore without gapValueDays reports nothing", () => {
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {}), meter("AT2", {})])], start, end)
    const cps = buildBillingCheckRequest(meters, start, end).cps
    const base = {l3Count: 0, l3Days: [], firstData: null, lastData: null}

    const warn = evaluateBillingChecks(meters, rates, energy({
      meters: [{...cps[0], ...base}, {...cps[1], ...base, gapValueDays: ["2026-02-10", "2026-02-11", "2026-02-14"]}],
    }))
    expect(warn.gapValues.status).toBe('WARNING')
    expect(warn.gapValues.findings.map(f => [f.meter.meteringPoint, f.days])).toEqual([["AT2", ["2026-02-10", "2026-02-11", "2026-02-14"]]])

    const none = evaluateBillingChecks(meters, rates, energy({meters: [{...cps[0], ...base}, {...cps[1], ...base, gapValueDays: []}]}))
    expect(none.gapValues).toEqual({status: 'OK', findings: []})
    expect(evaluateBillingChecks(meters, rates, {error: "x"}).gapValues.status).toBe('NOT_CHECKED')
    // an older energystore without the field: not checked, not "none" (the metering points have a gap; see the next test for none)
    const gapped = meters.map(m => ({...m, gaps: [{from: Date.parse("2026-02-10"), to: Date.parse("2026-02-12")}]}))
    const old = evaluateBillingChecks(gapped, rates, energy({meters: [{...cps[0], ...base}, {...cps[1], ...base}]}))
    expect(old.gapValues.status).toBe('NOT_CHECKED')
  })

  it("an older energystore without gapValueDays: OK when no metering point of the check has a gap, not checked with a gap", () => {
    const base = {l3Count: 0, l3Days: [], firstData: null, lastData: null}
    const noGap = activeMetersInPeriod([participant("A", [meter("AT1", {})])], start, end)
    const cps = buildBillingCheckRequest(noGap, start, end).cps
    expect(evaluateBillingChecks(noGap, rates, energy({meters: [{...cps[0], ...base}]})).gapValues)
      .toEqual({status: 'OK', findings: []})

    // a gap outside the period is nothing to check either
    const outside = activeMetersInPeriod([participant("A", [{...meter("AT1", {}), participantState: {...meter("AT1", {}).participantState,
      gaps: [{from: "2025-01-10", to: "2025-01-12"}]}}])], start, end)
    expect(evaluateBillingChecks(outside, rates, energy({meters: [{...cps[0], ...base}]})).gapValues.status).toBe('OK')

    const withGap = activeMetersInPeriod([participant("A", [{...meter("AT1", {}), participantState: {...meter("AT1", {}).participantState, gaps: [{from: "2026-02-10", to: "2026-02-12"}]}}])], start, end)
    const cps2 = buildBillingCheckRequest(withGap, start, end).cps
    expect(evaluateBillingChecks(withGap, rates, energy({meters: [{...cps2[0], ...base}]})).gapValues.status).toBe('NOT_CHECKED')
  })

  it("completeness is checked per metering point within its active part of the period", () => {
    const e = energy()
    const meters = activeMetersInPeriod([
      participant("A", [
        meter("AT1", {}),                         // whole period, complete
        meter("AT2", {since: "2026-02-05"}),      // activated on 05.02., complete from then
        meter("AT3", {until: "2026-02-10"}),      // inactive since 10.02., complete until then
        meter("AT4", {}),                         // data only from 04.02.
        meter("AT5", {until: "2026-02-10"}),      // inactive since 10.02., data only until 09.02.
        meter("AT6", {}),                         // no data
      ]),
    ], start, end)
    const cps = buildBillingCheckRequest(meters, start, end).cps
    const day = (d: number, h = 0, m = 0) => new Date(2026, 1, d, h, m).getTime()
    const data: [number | null, number | null][] = [
      [e.periodStart, e.periodEnd],
      [day(5), e.periodEnd],
      [e.periodStart, day(10, 23, 45)],
      [day(4), e.periodEnd],
      [e.periodStart, day(9, 23, 45)],
      [null, null],
    ]
    const res = evaluateBillingChecks(meters, rates, energy({
      meters: cps.map((cp, i) => ({...cp, l3Count: 0, l3Days: [], firstData: data[i][0], lastData: data[i][1]})),
    }))
    expect(res.completeness.status).toBe('WARNING')
    expect(res.completeness.incomplete.map(m => m.meter.meteringPoint)).toEqual(["AT4", "AT5", "AT6"])
    expect(res.completeness.incomplete[1].expectedEnd).toBe(day(10, 23, 45))

    // all complete within their windows
    const ok = evaluateBillingChecks(meters.slice(0, 3), rates, energy({
      meters: cps.slice(0, 3).map((cp, i) => ({...cp, l3Count: 0, l3Days: [], firstData: data[i][0], lastData: data[i][1]})),
    }))
    expect(ok.completeness).toEqual({status: 'OK', incomplete: []})
  })

  it("completeness: owner change, no activation date, inactive on the clock change day", () => {
    const oct = [new Date(2026, 9, 1), new Date(2026, 9, 31)] as [Date, Date]
    const meters = activeMetersInPeriod([
      participant("Old", [meter("AT1", {until: "2026-10-25"})]),   // inactive on the 25-hour day
      participant("New", [meter("AT1", {since: "2026-10-25"})]),   // same metering point, new owner
      {...participant("X", []), meters: [{...meter("AT2", {}), participantState: {activeSince: null, inactiveSince: null}} as unknown as Metering]},
    ], oct[0], oct[1])
    const cps = buildBillingCheckRequest(meters, oct[0], oct[1]).cps
    const periodStart = oct[0].getTime(), periodEnd = new Date(2026, 9, 31, 23, 45).getTime()
    const last25 = new Date(2026, 9, 25, 23, 45).getTime()
    const res = evaluateBillingChecks(meters, rates, energy({
      periodStart, periodEnd,
      meters: [
        {...cps[0], l3Count: 0, l3Days: [], firstData: periodStart, lastData: last25},       // complete until its inactive day
        {...cps[1], l3Count: 0, l3Days: [], firstData: cps[1].activeSince, lastData: last25}, // new owner: data stops on the 25th
        {...cps[2], l3Count: 0, l3Days: [], firstData: periodStart, lastData: periodEnd},   // no activation date: whole period
      ],
    }))
    expect(res.completeness.incomplete.map(m => m.meter.participantName)).toEqual(["Max New"])
    expect(res.completeness.incomplete[0].expectedEnd).toBe(periodEnd)
  })

  it("completeness detects a gap in the middle from the missing count", () => {
    const e = energy()
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {}), meter("AT2", {})])], start, end)
    const cps = buildBillingCheckRequest(meters, start, end).cps
    const res = evaluateBillingChecks(meters, rates, energy({
      meters: [
        {...cps[0], l3Count: 0, l3Days: [], firstData: e.periodStart, lastData: e.periodEnd, missingCount: 96, missingDays: ["2026-02-14"]},
        {...cps[1], l3Count: 0, l3Days: [], firstData: e.periodStart, lastData: e.periodEnd, missingCount: 0, missingDays: []},
      ],
    }))
    expect(res.completeness.status).toBe('WARNING')
    expect(res.completeness.incomplete.map(m => [m.meter.meteringPoint, m.missingCount, m.missingDays])).toEqual([["AT1", 96, ["2026-02-14"]]])
  })

  it("formats missing days as ranges", () => {
    expect(formatDayRanges(["2026-02-14", "2026-02-21", "2026-02-22", "2026-02-23", "2026-02-28", "2026-03-01"]))
      .toBe("14.02., 21.02.–23.02., 28.02.–01.03.")
    expect(formatDayRanges([])).toBe("")
  })

  it("a meter without activation date is still checked", () => {
    const meters = activeMetersInPeriod([participant("A", [
      {...meter("AT1", {tariff_id: undefined as unknown as string}), participantState: {activeSince: null, inactiveSince: null}} as unknown as Metering,
    ])], start, end)
    expect(meters).toHaveLength(1)
    expect(checkTariffs(meters, rates).status).toBe('WARNING')
  })

  it("balance is OK only when the production was distributed completely", () => {
    const totals = (allocated: number) => ({produced: 100, consumed: 0, allocated, selfCovered: 0, surplus: 0})
    expect(evaluateBillingChecks([], rates, energy({totals: totals(100)})).balance.status).toBe('OK')
    // rounding differences either way are no warning
    expect(evaluateBillingChecks([], rates, energy({totals: totals(100.0005)})).balance.status).toBe('OK')
    expect(evaluateBillingChecks([], rates, energy({totals: totals(99.9995)})).balance.status).toBe('OK')
    expect(evaluateBillingChecks([], rates, energy({totals: totals(99.991)})).balance.status).toBe('OK')
    expect(evaluateBillingChecks([], rates, energy({totals: totals(100.009)})).balance.status).toBe('OK')
    expect(evaluateBillingChecks([], rates, energy({totals: totals(99.9)})).balance.status).toBe('WARNING')
    expect(evaluateBillingChecks([], rates, energy({totals: totals(100.01)})).balance.status).toBe('WARNING')
    expect(evaluateBillingChecks([], rates, energy({totals: totals(99.98)})).balance.status).toBe('WARNING')
  })

  it("a difference of exactly 0,01 kWh is a warning, whatever the float noise", () => {
    const at = (produced: number, allocated: number) =>
      evaluateBillingChecks([], rates, energy({totals: {produced, consumed: 0, allocated, selfCovered: 0, surplus: 0}})).balance
    for (const [p, a] of [[1000.01, 1000], [0.03, 0.02], [100, 99.99]]) {
      const b = at(p, a)
      expect(b.status).toBe('WARNING')
      expect(b.difference).toBe(0.01)
      expect(b.text).toBe("Nicht die ganze Produktion wurde verteilt.")
    }
    expect(at(100, 100.01).text).toBe("Es wurde mehr Energie verteilt als produziert.")
    expect(at(100, 100).text).toBe("Die Produktion wurde vollständig verteilt.")
  })

  it("the difference is shown with three decimals, cut off", () => {
    expect(kWhDiff(3718.292 - 3718.286)).toBe("0,006 kWh")
    expect(kWhDiff(0.0097)).toBe("0,009 kWh")
    expect(kWhDiff(-0.0004)).toBe("0 kWh")
    expect(kWhDiff(-0.012)).toBe("-0,012 kWh")
  })

  it("no energy data in the period", () => {
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {})])], start, end)
    const res = evaluateBillingChecks(meters, rates, energy({
      meters: [{...buildBillingCheckRequest(meters, start, end).cps[0], l3Count: 0, l3Days: [], firstData: null, lastData: null}],
      totals: {produced: 0, consumed: 0, allocated: 0, selfCovered: 0, surplus: 0},
    }))
    expect(res.completeness.status).toBe('WARNING')
    expect(res.completeness.incomplete).toHaveLength(1)
    expect(res.balance.status).toBe('OK')         // nothing produced, nothing distributed
    expect(res.balance.text).toBe("Keine Produktion im Zeitraum.")
  })

  it("a meter whose whole active part lies in a supply gap is complete (no value, nothing missing)", () => {
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {})])], start, end)
    const res = evaluateBillingChecks(meters, rates, energy({
      meters: [{...buildBillingCheckRequest(meters, start, end).cps[0], l3Count: 0, l3Days: [], firstData: null, lastData: null, missingCount: 0, missingDays: []}],
    }))
    expect(res.completeness.incomplete).toHaveLength(0)
    expect(res.completeness.status).toBe('OK')
  })

  it("without missingCount (older energystore) no value at all is still incomplete", () => {
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {})])], start, end)
    const res = evaluateBillingChecks(meters, rates, energy({
      meters: [{...buildBillingCheckRequest(meters, start, end).cps[0], l3Count: 0, l3Days: [], firstData: null, lastData: null}],
    }))
    expect(res.completeness.incomplete).toHaveLength(1)
  })

  it("energystore not reachable: tariff check still runs, the others are not checked", () => {
    const meters = activeMetersInPeriod([participant("A", [meter("AT1", {tariff_id: "X"})])], start, end)
    const res = evaluateBillingChecks(meters, rates, {error: "down"})
    expect(res.tariff.status).toBe('WARNING')
    expect(res.l3.status).toBe('NOT_CHECKED')
    expect(res.balance.status).toBe('NOT_CHECKED')
    expect(res.completeness).toEqual({status: 'NOT_CHECKED', reason: "down", incomplete: []})
  })
})
