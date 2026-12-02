import {describe, expect, it, vi} from "vitest";
import {EegParticipant} from "../../../models/members.model";
import {EnergyReportResponse, MeterReport, ParticipantReport} from "../../../models/energy.model";

// platform#289 (concept day sums, stage 5): the shown report is loaded without time windows; a billing run fetches the
// per-window sums (buckets) of the time-based metering points itself and builds their allocations from that answer.

// the shown report, as the energystore answers a request without windows: no timeWindows, no buckets
const shown = vi.hoisted(() => ({report: [] as any[]}))
vi.mock("../../../store", () => ({store: {getState: () => ({})}}));
vi.mock("../../../store/energy", () => ({meteringEnergyGroup1: () => shown.report}));

import {
  billedReportEntries,
  buildBillingAllocations,
  zvtBillingRequest,
  ZvtWindowsMissing
} from "../../../components/participantPane/ParticipantPane.functions";

const ZVT = "AT0000000000000000000000000000001"
const SIMPLE = "AT0000000000000000000000000000002"
const GEN = "AT0000000000000000000000000000003"
const T1 = [{key: "T1", from: "11:00", to: "14:00"}]
const FROM = new Date("2026-01-01").getTime(), UNTIL = new Date("2999-12-31").getTime()

const tariffs = {
  zvt: {id: "zvt", type: "VZP", useTimeTariff: true, timeTariff1Active: true, timeTariff1From: "11:00", timeTariff1To: "14:00"},
  zvtGen: {id: "zvtGen", type: "EZP", useTimeTariff: true, timeTariff1Active: true, timeTariff1From: "11:00", timeTariff1To: "14:00"},
  simple: {id: "simple", type: "VZP", useTimeTariff: false},
} as any

const meter = (meteringPoint: string, tariff_id: string, changes: any = {}) => ({meteringPoint, tariff_id,
  direction: "CONSUMPTION", status: "ACTIVE",
  participantState: {activeSince: "2026-01-01", inactiveSince: "2999-12-31"}, ...changes})
const member = (id: string, meters: any[], changes: any = {}) => ({id, status: "ACTIVE", meters, ...changes}) as EegParticipant

// the energystore echoes meterId, meterDir, from, until and timeWindows of the request
const entry = (meterId: string, meterDir: "CONSUMPTION" | "GENERATION", summary: any, extra: any = {}) =>
  ({meterId, meterDir, from: extra.from ?? FROM, until: extra.until ?? UNTIL,
    report: {summary, ...(extra.buckets ? {buckets: extra.buckets} : {})},
    ...(extra.timeWindows ? {timeWindows: extra.timeWindows} : {})}) as MeterReport
const response = (participantReports: ParticipantReport[]): EnergyReportResponse =>
  ({id: "Y/2026/00", meta: [], totalProduction: 0, totalConsumption: 0, participantReports})
const consumption = (utilization: number) => ({utilization, production: 0, allocation: 0})

const participants = [member("p1", [meter(ZVT, "zvt"), meter(SIMPLE, "simple"),
  meter(GEN, "zvtGen", {direction: "GENERATION"})])]
const shownReport = [{participantId: "p1", meters: [
  entry(ZVT, "CONSUMPTION", consumption(10)),
  entry(SIMPLE, "CONSUMPTION", consumption(7)),
  entry(GEN, "GENERATION", {utilization: 0, production: 20, allocation: 5}),
]}]

// the answer to the request with windows: the windows echoed and the buckets added
const windowed = (zvtExtra: any = {timeWindows: T1, buckets: [{key: "BASE", kWh: 6}, {key: "T1", kWh: 4}]}) =>
  response([{participantId: "p1", meters: [
    entry(ZVT, "CONSUMPTION", consumption(10), zvtExtra),
    entry(GEN, "GENERATION", {utilization: 0, production: 20, allocation: 5},
      {timeWindows: T1, buckets: [{key: "BASE", kWh: 9}, {key: "T1", kWh: 6}]}),
  ]}])

const run = (fetchReport: any, ps = participants, rates = tariffs) =>
  buildBillingAllocations(billedReportEntries(ps), ps, rates, fetchReport)

describe("billing allocations of time-based tariffs (platform#289)", () => {
  it("requests the windows for exactly the time-based metering points of billable members", () => {
    const request = zvtBillingRequest([...participants,
      member("p2", [meter("AT0000000000000000000000000000004", "zvt")], {status: "INACTIVE"}),
      member("p3", [meter("AT0000000000000000000000000000005", "zvt", {status: "INIT"}), meter("AT0000000000000000000000000000006", "simple")]),
    ], tariffs)
    expect(request).toEqual([{participantId: "p1", meters: [
      {meterId: ZVT, meterDir: "CONSUMPTION", from: FROM, until: UNTIL, timeWindows: T1},
      {meterId: GEN, meterDir: "GENERATION", from: FROM, until: UNTIL, timeWindows: T1},
    ]}] as ParticipantReport[])
  })

  it("builds the allocations of the time-based metering points from the answer with windows, as before", async () => {
    shown.report = shownReport
    const fetchReport = vi.fn().mockResolvedValue(windowed())
    const allocations = await run(fetchReport)
    expect(fetchReport).toHaveBeenCalledTimes(1)
    // the same allocations as when the shown report carried the windows (ParticipantPane.functions.test)
    expect(allocations).toEqual([
      {participantId: "p1", meteringPoint: ZVT, allocationKWh: 10, timeWindows: T1,
        buckets: [{key: "BASE", kWh: 6}, {key: "T1", kWh: 4}]},
      {participantId: "p1", meteringPoint: SIMPLE, allocationKWh: 7},
      {participantId: "p1", meteringPoint: GEN, allocationKWh: 15, timeWindows: T1,
        buckets: [{key: "BASE", kWh: 9}, {key: "T1", kWh: 6}]},
    ])
  })

  it("keeps both ranges of a metering point a member holds twice in the period", async () => {
    const JUNE = new Date("2026-06-30").getTime(), SEPT = new Date("2026-09-01").getTime()
    const twice = [member("p1", [
      meter(ZVT, "zvt", {participantState: {activeSince: "2026-01-01", inactiveSince: "2026-06-30"}}),
      meter(ZVT, "zvt", {participantState: {activeSince: "2026-09-01", inactiveSince: "2999-12-31"}})])]
    shown.report = [{participantId: "p1", meters: [
      entry(ZVT, "CONSUMPTION", consumption(4), {until: JUNE}),
      entry(ZVT, "CONSUMPTION", consumption(3), {from: SEPT})]}]
    const fetchReport = vi.fn().mockResolvedValue(response([{participantId: "p1", meters: [
      entry(ZVT, "CONSUMPTION", consumption(4), {until: JUNE, timeWindows: T1, buckets: [{key: "BASE", kWh: 4}]}),
      entry(ZVT, "CONSUMPTION", consumption(3), {from: SEPT, timeWindows: T1, buckets: [{key: "BASE", kWh: 1}, {key: "T1", kWh: 2}]}),
    ]}]))
    expect(await run(fetchReport, twice)).toEqual([
      {participantId: "p1", meteringPoint: ZVT, allocationKWh: 4, timeWindows: T1, buckets: [{key: "BASE", kWh: 4}]},
      {participantId: "p1", meteringPoint: ZVT, allocationKWh: 3, timeWindows: T1,
        buckets: [{key: "BASE", kWh: 1}, {key: "T1", kWh: 2}]},
    ])
    expect(fetchReport.mock.calls[0][0][0].meters.map((m: MeterReport) => [m.from, m.until]))
      .toEqual([[FROM, JUNE], [SEPT, UNTIL]])
  })

  it("a shown entry of a time-based metering point without its range still needs the windows", async () => {
    shown.report = [{participantId: "p1", meters: [{...entry(ZVT, "CONSUMPTION", consumption(10)), from: undefined, until: undefined}]}]
    await expect(run(vi.fn().mockResolvedValue(windowed()), [member("p1", [meter(ZVT, "zvt")])])).rejects
      .toThrow(ZvtWindowsMissing)
  })

  it("rejects when the fetch fails", async () => {
    shown.report = shownReport
    await expect(run(vi.fn().mockRejectedValue(new Error("Bad Gateway")))).rejects.toThrow("Bad Gateway")
  })

  it("rejects naming the metering points that come back without buckets, without windows or not at all", async () => {
    shown.report = shownReport
    const missing = (extra: any) => run(vi.fn().mockResolvedValue(windowed(extra)))
    await expect(missing({timeWindows: T1})).rejects.toThrow(ZvtWindowsMissing)
    await expect(missing({buckets: [{key: "BASE", kWh: 10}]})).rejects
      .toThrow(`Für den Zählpunkt ${ZVT} fehlen die Energiemengen der Zeitfenster.`)
    await expect(run(vi.fn().mockResolvedValue(response([])))).rejects
      .toThrow(`Für die Zählpunkte ${ZVT}, ${GEN} fehlen die Energiemengen der Zeitfenster.`)
  })

  it("without a time-based tariff: no request, the allocations of the shown report", async () => {
    shown.report = shownReport
    const fetchReport = vi.fn()
    const allocations = await run(fetchReport, participants,
      {...tariffs, zvt: tariffs.simple, zvtGen: {...tariffs.simple, type: "EZP"}})
    expect(fetchReport).not.toHaveBeenCalled()
    expect(allocations).toEqual([
      {participantId: "p1", meteringPoint: ZVT, allocationKWh: 10},
      {participantId: "p1", meteringPoint: SIMPLE, allocationKWh: 7},
      {participantId: "p1", meteringPoint: GEN, allocationKWh: 15},
    ])
  })
})
