import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {act, fireEvent, render, screen} from "@testing-library/react";
import React from "react";
import {Provider} from "react-redux";
import {configureStore} from "@reduxjs/toolkit";
import {reducer} from "../../../store/store";
import {fetchEnergyReportV2} from "../../../store/energy";
import {Api} from "../../../service";
import {EnergyReportResponse, MeterEnergySeries} from "../../../models/energy.model";
import {Metering} from "../../../models/meteringpoint.model";
import {EegParticipant} from "../../../models/members.model";

// Switching the period of a metering point's chart (platform#288): a slow answer for a period chosen before must not
// replace the one chosen last, the chart says it is loading, and a period loaded once is not loaded again.

// recharts draws nothing in jsdom: show the data the chart gets
vi.mock("recharts", () => {
  const Chart = ({data}: {data: unknown}) => <div data-testid="chart">{JSON.stringify(data)}</div>
  const Nothing = () => null
  return {
    ResponsiveContainer: ({children}: {children: React.ReactNode}) => <div>{children}</div>,
    BarChart: Chart, LineChart: Chart,
    Bar: Nothing, Line: Nothing, CartesianGrid: Nothing, XAxis: Nothing, YAxis: Nothing, Tooltip: Nothing, Legend: Nothing,
  }
})

import MeterChartComponent from "../../../components/participantPane/MeterChart.component";

const meterId = "AT0030000000000000000000000000001"
const meter = {meteringPoint: meterId, direction: "CONSUMPTION",
  participantState: {activeSince: "2025-01-01", inactiveSince: "2099-12-31"}} as unknown as Metering
const participant = {id: "p1"} as unknown as EegParticipant
const initial: MeterEnergySeries = {period: {type: "YQ", year: 2026, segment: 4}, series: [{segmentIdx: 0, allocated: 7, consumed: 7}]}

// an answer whose single value tells which request it belongs to
const answer = (value: number) => ({
  participantReports: [{participantId: "p1", meters: [{meterId, meterDir: "CONSUMPTION",
    report: {intermediate: {consumption: [2 * value], utilization: [value], allocation: [], production: []}}}]}],
}) as unknown as EnergyReportResponse

const deferred = () => {
  let resolve!: (r: EnergyReportResponse) => void
  const promise = new Promise<EnergyReportResponse>(r => { resolve = r })
  return {promise, resolve}
}

const renderChart = () => {
  const store = configureStore({reducer, middleware: (d) => d({serializableCheck: false})})
  const chart = (report: MeterEnergySeries) =>
    <Provider store={store}>
      <MeterChartComponent tenant={{tenant: "RC100100", ecId: "AT00300000000RC100100000000000001", rcNr: "RC100100"} as any}
                           report={report} activePeriod={report.period} selectedMeter={meter}
                           selectedParticipant={participant}/>
    </Provider>
  // the community's data range, from which the navbar builds the periods
  store.dispatch(fetchEnergyReportV2.fulfilled({report: {totalConsumption: 0, totalProduction: 0, participantReports: [],
    meta: [{name: meterId, sourceIdx: 0, dir: "CONSUMPTION", period_start: "01.01.2025 00:00:00",
      period_end: "20.11.2026 23:45:00"}]}} as any, "r", {} as any))
  const {rerender} = render(chart(initial))
  return {store, show: (report: MeterEnergySeries) => rerender(chart(report))}
}

const chartValue = () => JSON.parse(screen.getByTestId("chart").textContent!)[0].distributed

describe("meter chart: switching the period", () => {
  const energyService = Api.energyService
  const fetchReport = vi.fn()
  beforeEach(() => {
    fetchReport.mockReset()
    Api.energyService = {fetchReportV2: fetchReport} as unknown as typeof Api.energyService
  })
  afterEach(() => { Api.energyService = energyService })

  it("keeps the period chosen last when the answer for an earlier one comes later", async () => {
    const year = deferred(), month = deferred()
    fetchReport.mockReturnValueOnce(year.promise).mockReturnValueOnce(month.promise)
    renderChart()
    fireEvent.click(screen.getByText("Y"))
    fireEvent.click(screen.getByText("YM"))
    await act(async () => month.resolve(answer(2)))
    expect(chartValue()).toBe(2)
    await act(async () => year.resolve(answer(1)))
    expect(chartValue()).toBe(2)
    expect((fetchReport.mock.calls[0].find((a: unknown) => a instanceof AbortSignal) as AbortSignal).aborted).toBe(true)
  })

  it("says it is loading until the answer is there", async () => {
    const year = deferred()
    fetchReport.mockReturnValueOnce(year.promise)
    renderChart()
    expect(screen.queryByText("Energiedaten werden geladen …")).toBeNull()
    fireEvent.click(screen.getByText("Y"))
    expect(screen.getByText("Energiedaten werden geladen …")).toBeTruthy()
    await act(async () => year.resolve(answer(1)))
    expect(screen.queryByText("Energiedaten werden geladen …")).toBeNull()
    expect(chartValue()).toBe(1)
  })

  it("loads a period once and shows it again without asking the server", async () => {
    fetchReport.mockResolvedValueOnce(answer(1)).mockResolvedValueOnce(answer(2))
    renderChart()
    await act(async () => fireEvent.click(screen.getByText("Y")))
    expect(chartValue()).toBe(1)
    await act(async () => fireEvent.click(screen.getByText("YM")))
    expect(chartValue()).toBe(2)
    await act(async () => fireEvent.click(screen.getByText("Y")))
    expect(chartValue()).toBe(1)
    expect(fetchReport).toHaveBeenCalledTimes(2)
  })

  it("keeps a period loading when a new community report comes in", async () => {
    const year = deferred()
    fetchReport.mockReturnValueOnce(year.promise)
    const {show} = renderChart()
    fireEvent.click(screen.getByText("Y"))
    show({...initial, series: [{segmentIdx: 0, allocated: 8, consumed: 8}]})
    expect(screen.getByText("Energiedaten werden geladen …")).toBeTruthy()
    await act(async () => year.resolve(answer(1)))
    expect(chartValue()).toBe(1)
  })

  it("shows the community report of a new period only when it is there", async () => {
    const {store, show} = renderChart()
    const november: MeterEnergySeries = {period: {type: "YM", year: 2026, segment: 11}, series: initial.series}
    // the community period changed, its report is still loading: the selector still holds the former values
    act(() => { store.dispatch(fetchEnergyReportV2.pending("next", {} as any)) })
    show(november)
    expect(screen.getByText("Energiedaten werden geladen …")).toBeTruthy()
    act(() => { store.dispatch(fetchEnergyReportV2.fulfilled({report: {totalConsumption: 0, totalProduction: 0,
      participantReports: [], meta: []}} as any, "next", {} as any)) })
    show({...november, series: [{segmentIdx: 0, allocated: 9, consumed: 9}]})
    expect(screen.queryByText("Energiedaten werden geladen …")).toBeNull()
    expect(chartValue()).toBe(9)
  })

  it("follows the community period in the order the app changes it: period first, then the report loads", async () => {
    const {store, show} = renderChart()
    const november: MeterEnergySeries = {period: {type: "YM", year: 2026, segment: 11}, series: initial.series}
    show(november)
    act(() => { store.dispatch(fetchEnergyReportV2.pending("next", {} as any)) })
    expect(screen.getByText("Energiedaten werden geladen …")).toBeTruthy()
    act(() => { store.dispatch(fetchEnergyReportV2.fulfilled({report: {totalConsumption: 0, totalProduction: 0,
      participantReports: [], meta: []}} as any, "next", {} as any)) })
    show({...november, series: [{segmentIdx: 0, allocated: 9, consumed: 9}]})
    expect(screen.queryByText("Energiedaten werden geladen …")).toBeNull()
    expect(chartValue()).toBe(9)
  })

  it("drops a period still loading when the community period changes", async () => {
    const year = deferred()
    fetchReport.mockReturnValueOnce(year.promise)
    const {show} = renderChart()
    fireEvent.click(screen.getByText("Y"))
    show({period: {type: "YM", year: 2026, segment: 11}, series: [{segmentIdx: 0, allocated: 9, consumed: 9}]})
    expect((fetchReport.mock.calls[0].find((a: unknown) => a instanceof AbortSignal) as AbortSignal).aborted).toBe(true)
    await act(async () => year.resolve(answer(1)))
    expect(chartValue()).toBe(9)
  })

  it("says so when the energy data cannot be loaded", async () => {
    fetchReport.mockRejectedValueOnce(new Error("500"))
    renderChart()
    await act(async () => fireEvent.click(screen.getByText("Y")))
    expect(screen.getByText("Energiedaten konnten nicht geladen werden.")).toBeTruthy()
    expect(screen.queryByText("Energiedaten werden geladen …")).toBeNull()
  })
})
