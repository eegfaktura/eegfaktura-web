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
  buildBillingAllocations,
  zvtBillingRequest,
  ZVT_REPORT_FAILED
} from "../../../components/participantPane/ParticipantPane.functions";

const ZVT = "AT0000000000000000000000000000001"
const SIMPLE = "AT0000000000000000000000000000002"
const GEN = "AT0000000000000000000000000000003"
const T1 = [{key: "T1", from: "11:00", to: "14:00"}]

const tariffs = {
  zvt: {id: "zvt", type: "VZP", useTimeTariff: true, timeTariff1Active: true, timeTariff1From: "11:00", timeTariff1To: "14:00"},
  zvtGen: {id: "zvtGen", type: "EZP", useTimeTariff: true, timeTariff1Active: true, timeTariff1From: "11:00", timeTariff1To: "14:00"},
  simple: {id: "simple", type: "VZP", useTimeTariff: false},
} as any

const meter = (meteringPoint: string, tariff_id: string, changes: any = {}) => ({meteringPoint, tariff_id,
  direction: "CONSUMPTION", status: "ACTIVE",
  participantState: {activeSince: "2026-01-01", inactiveSince: "2999-12-31"}, ...changes})
const member = (id: string, meters: any[], changes: any = {}) => ({id, status: "ACTIVE", meters, ...changes}) as EegParticipant

const entry = (meterId: string, meterDir: "CONSUMPTION" | "GENERATION", summary: any, extra: any = {}) =>
  ({meterId, meterDir, report: {summary, ...(extra.buckets ? {buckets: extra.buckets} : {})},
    ...(extra.timeWindows ? {timeWindows: extra.timeWindows} : {})}) as MeterReport

const participants = [member("p1", [meter(ZVT, "zvt"), meter(SIMPLE, "simple"),
  meter(GEN, "zvtGen", {direction: "GENERATION"})])]
shown.report = [{participantId: "p1", meters: [
  entry(ZVT, "CONSUMPTION", {utilization: 10, production: 0, allocation: 0}),
  entry(SIMPLE, "CONSUMPTION", {utilization: 7, production: 0, allocation: 0}),
  entry(GEN, "GENERATION", {utilization: 0, production: 20, allocation: 5}),
]}]

// the answer to the request with windows: the energystore echoes the windows and adds the buckets
const windowed = (buckets = true): EnergyReportResponse => ({id: "Y/2026/00", meta: [], totalProduction: 0, totalConsumption: 0,
  participantReports: [{participantId: "p1", meters: [
    entry(ZVT, "CONSUMPTION", {utilization: 10, production: 0, allocation: 0},
      buckets ? {timeWindows: T1, buckets: [{key: "BASE", kWh: 6}, {key: "T1", kWh: 4}]} : {timeWindows: T1}),
    entry(GEN, "GENERATION", {utilization: 0, production: 20, allocation: 5},
      {timeWindows: T1, buckets: [{key: "BASE", kWh: 9}, {key: "T1", kWh: 6}]}),
  ]}]})

describe("billing allocations of time-based tariffs (platform#289)", () => {
  it("requests the windows for exactly the time-based metering points of billable members", () => {
    const request = zvtBillingRequest([...participants,
      member("p2", [meter("AT0000000000000000000000000000004", "zvt")], {status: "INACTIVE"}),
      member("p3", [meter("AT0000000000000000000000000000005", "zvt", {status: "INIT"}), meter("AT0000000000000000000000000000006", "simple")]),
    ], tariffs)
    const from = new Date("2026-01-01").getTime(), until = new Date("2999-12-31").getTime()
    expect(request).toEqual([{participantId: "p1", meters: [
      {meterId: ZVT, meterDir: "CONSUMPTION", from, until, timeWindows: T1},
      {meterId: GEN, meterDir: "GENERATION", from, until, timeWindows: T1},
    ]}] as ParticipantReport[])
  })

  it("builds the allocations of the time-based metering points from the answer with windows, as before", async () => {
    const fetchReport = vi.fn().mockResolvedValue(windowed())
    const allocations = await buildBillingAllocations(participants, tariffs, fetchReport)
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

  it("rejects when the fetch fails", async () => {
    const fetchReport = vi.fn().mockRejectedValue(new Error("Bad Gateway"))
    await expect(buildBillingAllocations(participants, tariffs, fetchReport)).rejects.toThrow("Bad Gateway")
  })

  it("rejects when a time-based metering point comes back without buckets or not at all", async () => {
    await expect(buildBillingAllocations(participants, tariffs, vi.fn().mockResolvedValue(windowed(false))))
      .rejects.toThrow(ZVT_REPORT_FAILED)
    await expect(buildBillingAllocations(participants, tariffs, vi.fn().mockResolvedValue(
      {...windowed(), participantReports: []}))).rejects.toThrow(ZVT_REPORT_FAILED)
  })

  it("without a time-based tariff: no request, the allocations of the shown report", async () => {
    const fetchReport = vi.fn()
    const allocations = await buildBillingAllocations(participants, {...tariffs,
      zvt: tariffs.simple, zvtGen: {...tariffs.simple, type: "EZP"}}, fetchReport)
    expect(fetchReport).not.toHaveBeenCalled()
    expect(allocations).toEqual([
      {participantId: "p1", meteringPoint: ZVT, allocationKWh: 10},
      {participantId: "p1", meteringPoint: SIMPLE, allocationKWh: 7},
      {participantId: "p1", meteringPoint: GEN, allocationKWh: 15},
    ])
  })
})
