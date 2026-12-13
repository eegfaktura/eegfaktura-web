import React from "react";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {act, render, waitFor} from "@testing-library/react";
import "../../../util/I18n";
import LoadSharingComponent from "../../../components/dashboard/LoadSharing.component";
import {
  barDays, gapBars, gapCheckRequest, gapTooltip, gapValueMeters, markedBars, metersWithGapIn
} from "../../../components/dashboard/GapMarks.functions";
import {BALANCE_WARN_COLOR, unbalancedBars} from "../../../components/dashboard/Balance.functions";
import {ActiveTenant} from "../../../models/eeg.model";
import {EegParticipant} from "../../../models/members.model";
import {Metering} from "../../../models/meteringpoint.model";
import {ReportNamedData} from "../../../models/energy.model";

// Values inside a supply gap are marked in the "Lastverlauf" card like a Bilanzdifferenz (platform#310).

const fetchBillingCheck = vi.hoisted(() => vi.fn())
vi.mock("../../../service", () => ({Api: {energyService: {fetchBillingCheck}}}))

const meter = (id: string, gaps?: {from: string, to: string}[]) => ({
  meteringPoint: id, direction: 'CONSUMPTION', status: 'ACTIVE',
  participantState: {activeSince: new Date("2025-01-01"), inactiveSince: new Date("2999-12-31"), gaps},
}) as unknown as Metering
const participants = (...meters: Metering[]) => [{id: "p", firstname: "Max", lastname: "M", meters}] as EegParticipant[]

const oct = (a: number, b: number) => [new Date(2026, 9, a), new Date(2026, 9, b)] as const

describe("bars of the load curve and their days", () => {
  it("day bars take the year from the period, week bars the ISO week, month bars the month", () => {
    expect(barDays("D:10:23:04", ...oct(1, 31))).toEqual(["2026-10-23", "2026-10-23"])
    expect(barDays("D:12:31:02", new Date(2025, 11, 1), new Date(2026, 1, 28))).toEqual(["2025-12-31", "2025-12-31"])
    expect(barDays("D:11:05:00", ...oct(1, 31))).toBeUndefined()   // not in the period
    expect(barDays("W:2026:41:41", ...oct(1, 31))).toEqual(["2026-10-05", "2026-10-11"])
    expect(barDays("W:2026:01:01", new Date(2025, 11, 1), new Date(2026, 0, 31))).toEqual(["2025-12-29", "2026-01-04"])
    expect(barDays("M:2026:02:02", new Date(2026, 0, 1), new Date(2026, 11, 31))).toEqual(["2026-02-01", "2026-02-28"])
    expect(barDays(undefined, ...oct(1, 31))).toBeUndefined()
  })

  it("names the bars with gap value days, per metering point", () => {
    const meters = [{meteringPoint: "AT1", days: ["2026-10-07", "2026-10-23"]}, {meteringPoint: "AT2", days: ["2026-10-08"]}]
    const week = [{name: "40 KWo", code: "W:2026:40:40"}, {name: "41 KWo", code: "W:2026:41:41"}, {name: "43 KWo", code: "W:2026:43:43"}]
    expect(gapBars(week, meters, ...oct(1, 31))).toEqual(new Map([["41 KWo", ["AT1", "AT2"]], ["43 KWo", ["AT1"]]]))
    const month = [{name: "Okt", code: "M:2026:10:10"}, {name: "Nov", code: "M:2026:11:11"}]
    expect(gapBars(month, meters, new Date(2026, 0, 1), new Date(2026, 11, 31))).toEqual(new Map([["Okt", ["AT1", "AT2"]]]))
    const day = [{name: "07", code: "D:10:07:02"}, {name: "08", code: "D:10:08:03"}, {name: "09", code: "D:10:09:04"}]
    expect(gapBars(day, meters, ...oct(1, 31))).toEqual(new Map([["07", ["AT1"]], ["08", ["AT2"]]]))
  })

  it("the marked bars are the union of the unbalanced bars and the gap bars", () => {
    const unbalanced = unbalancedBars([{name: "07", balance: -5, days: 1}, {name: "08", balance: 0, days: 1}])
    const marked = markedBars(unbalanced, new Map([["08", ["AT1"]], ["09", ["AT1"]]]))
    expect(Array.from(marked).sort()).toEqual(["07", "08", "09"])
  })

  it("the tooltip names the metering points", () => {
    expect(gapTooltip(["AT1", "AT2"])).toBe("AT1, AT2")
    expect(gapTooltip(undefined)).toBe("")
  })
})

describe("check request", () => {
  it("is made only for metering points whose gap overlaps the period; none without such a gap", () => {
    const p = participants(meter("AT1", [{from: "2026-10-10", to: "2026-10-12"}]), meter("AT2"),
      meter("AT3", [{from: "2026-08-01", to: "2026-08-05"}]))
    expect(metersWithGapIn(p, ...oct(1, 31)).map(m => m.meteringPoint)).toEqual(["AT1"])
    expect(gapCheckRequest(p, ...oct(1, 31))!.cps.map(c => c.meteringPoint)).toEqual(["AT1"])
    expect(gapCheckRequest(p, ...oct(13, 31))).toBeUndefined()   // starts the day after the gap
    expect(gapCheckRequest(p, ...oct(12, 31))).toBeDefined()      // last gap day inside
  })

  it("takes the days per metering point from the answer, merged for an owner change; absent = nothing", () => {
    const request = {cps: [{meteringPoint: "AT1"}, {meteringPoint: "AT1"}, {meteringPoint: "AT2"}]}
    const res = {meters: [{gapValueDays: ["2026-10-12"]}, {gapValueDays: ["2026-10-11", "2026-10-12"]}, {}]} as any
    expect(gapValueMeters(request, res)).toEqual([{meteringPoint: "AT1", days: ["2026-10-11", "2026-10-12"]}])
  })
})

const row = (name: string, produced: number, distributed: number, unused: number) =>
  ({name, produced, distributed, unused, consumed: 10, allocated: 0, qoVConsumer: 0, qoVProducer: 0,
    cntConsumer: 1, cntProducer: 1}) as ReportNamedData

describe("Lastverlauf card", () => {
  const original = globalThis.ResizeObserver
  beforeEach(() => {
    fetchBillingCheck.mockReset()
    globalThis.ResizeObserver = class {
      constructor(private cb: any) {}
      observe(el: Element) { this.cb([{target: el, contentRect: {width: 800, height: 400}}]) }
      unobserve() {} disconnect() {}
    } as any
  })
  afterEach(() => { globalThis.ResizeObserver = original })

  const renderCard = (p: EegParticipant[]) => render(
    <LoadSharingComponent tenant={{tenant: "RC100100", ecId: "x"} as ActiveTenant} participants={p}
                          activePeriod={{type: "YM", year: 2026, segment: 10}}
                          energyDate={{begin: "01.01.2026 00:00:00", end: "24.10.2026 23:45:00"}}
                          report={[row("D:10:07:02", 100, 60, 40), row("D:10:08:03", 100, 60, 40), row("D:10:09:04", 100, 60, 40)]}/>)

  it("makes no billing check without a gap in the period", () => {
    renderCard(participants(meter("AT1"), meter("AT2", [{from: "2026-08-01", to: "2026-08-05"}])))
    expect(fetchBillingCheck).not.toHaveBeenCalled()
  })

  it("checks only the metering points with a gap and marks the day with a value in it, balanced or not", async () => {
    fetchBillingCheck.mockResolvedValue({meters: [{gapValueDays: ["2026-10-08"]}]})
    const {container} = renderCard(participants(meter("AT1", [{from: "2026-10-08", to: "2026-10-09"}]), meter("AT2")))
    await waitFor(() => expect(container.textContent).toContain("1 Balken auffällig"))
    expect(fetchBillingCheck).toHaveBeenCalledTimes(1)
    expect(fetchBillingCheck.mock.calls[0][1].cps.map((c: any) => c.meteringPoint)).toEqual(["AT1"])
    const ticks = Array.from(container.querySelectorAll(".recharts-xAxis text"))
    const fill = (l: string) => ticks.find(t => t.textContent === l)?.getAttribute("fill")
    expect(fill("08")).toBe(BALANCE_WARN_COLOR)
    expect(fill("07")).not.toBe(BALANCE_WARN_COLOR)
  })

  it("says so in the card line when the check fails", async () => {
    fetchBillingCheck.mockRejectedValue(new Error("down"))
    const {container} = renderCard(participants(meter("AT1", [{from: "2026-10-08", to: "2026-10-09"}])))
    await waitFor(() => expect(container.textContent).toContain("Prüfung auf Werte in Versorgungslücken nicht möglich"))
  })
  it("aborts the check and drops its answer when the request changes", async () => {
    const answers: ((v: unknown) => void)[] = []
    fetchBillingCheck.mockImplementation(() => new Promise(r => { answers.push(r) }))
    // same period and bars, only the gap changes: a late answer of the first request would still map to a bar
    const card = (to: string) => (
      <LoadSharingComponent tenant={{tenant: "RC100100", ecId: "x"} as ActiveTenant}
                            participants={participants(meter("AT1", [{from: "2026-10-08", to}]))}
                            activePeriod={{type: "YM", year: 2026, segment: 10}}
                            energyDate={{begin: "01.01.2026 00:00:00", end: "24.10.2026 23:45:00"}}
                            report={[row("D:10:08:03", 100, 60, 40)]}/>)
    const {container, rerender} = render(card("2026-10-09"))
    await waitFor(() => expect(fetchBillingCheck).toHaveBeenCalledTimes(1))
    const signal: AbortSignal = fetchBillingCheck.mock.calls[0][2]
    rerender(card("2026-10-10"))
    await waitFor(() => expect(fetchBillingCheck).toHaveBeenCalledTimes(2))
    expect(signal.aborted).toBe(true)
    await act(async () => answers[0]({meters: [{gapValueDays: ["2026-10-08"]}]}))
    expect(container.textContent).not.toContain("Balken auffällig")
    await act(async () => answers[1]({meters: [{gapValueDays: ["2026-10-08"]}]}))
    expect(container.textContent).toContain("1 Balken auffällig")
  })
})
