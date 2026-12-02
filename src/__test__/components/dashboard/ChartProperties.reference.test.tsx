import {afterEach, beforeEach, describe, expect, it, vi} from "vitest"
import {render, screen} from "@testing-library/react"
import ChartProperties from "../../../components/dashboard/ChartProperties.component"
import {dayBounds} from "../../../components/dashboard/DayView.functions"
import {SelectedPeriod} from "../../../models/energy.model"
import {transformPeriodFromSegment} from "../../../util/PeriodHelper.functions"
import moment from "moment"

// ion-datetime uses IntersectionObserver, which jsdom lacks
globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } } as any

// Switching the period type in the dashboard (decision 02.12.2026): the reference is the last day with energy data
// (dayRange.last), not today, held within the chosen period; from a chosen day that day.

const periods = {begin: "01.01.2025 00:00:00", end: "30.11.2026 23:45:00"}   // data until 30.11.2026

const rowSelect = (label: string) =>
  (screen.getByText(label).closest("ion-row") as HTMLElement).querySelector("ion-select") as HTMLElement & {value?: string}

const show = (selectedPeriod: SelectedPeriod) =>
  render(<ChartProperties selectedPeriod={selectedPeriod} periods={periods} onDismiss={vi.fn()}
                          dayRange={dayBounds(periods, new Date())}/>)

describe("ChartProperties – the segment a switch of the period type opens", () => {
  beforeEach(() => {
    vi.useFakeTimers({toFake: ["Date"]})
    vi.setSystemTime(new Date(2026, 11, 2, 12, 0))   // 02.12.2026
  })
  afterEach(() => vi.useRealTimers())

  it("the current quarter: the month of the last data, not the current month", () => {
    show({type: "YQ", year: 2026, segment: 4})
    expect(rowSelect("Monat").value).toBe("YM_11_2026")
  })

  it("an earlier quarter: its last month", () => {
    show({type: "YQ", year: 2026, segment: 3})
    expect(rowSelect("Monat").value).toBe("YM_9_2026")
  })

  it("the current year: the quarter and month of the last data", () => {
    show({type: "Y", year: 2026, segment: 0})
    expect(rowSelect("Vierteljahr").value).toBe("YQ_4_2026")
    expect(rowSelect("Monat").value).toBe("YM_11_2026")
  })

  it("without a data range: today, as before", () => {
    render(<ChartProperties selectedPeriod={{type: "YQ", year: 2026, segment: 4}} periods={periods} onDismiss={vi.fn()}/>)
    expect(rowSelect("Monat").value).toBe("YM_12_2026")
  })
})

describe("transformPeriodFromSegment", () => {
  it("from a day: a longer type contains the chosen day, whatever the reference date", () => {
    const day: SelectedPeriod = {type: "D", year: 2026, segment: 69}   // 10.03.2026
    const reference = moment("2026-11-30")
    expect(transformPeriodFromSegment('YM', day, reference)).toEqual({type: "YM", segment: 3, year: 2026})
    expect(transformPeriodFromSegment('YQ', day, reference)).toEqual({type: "YQ", segment: 1, year: 2026})
    expect(transformPeriodFromSegment('YH', day, reference)).toEqual({type: "YH", segment: 1, year: 2026})
  })

  it("a reference before the chosen period (its first days): stays inside it", () => {
    const end = moment("2026-09-30")   // data of the period before
    expect(transformPeriodFromSegment('YQ', {type: "YM", year: 2026, segment: 10}, end)).toEqual({type: "YQ", segment: 4, year: 2026})
    expect(transformPeriodFromSegment('YH', {type: "YM", year: 2026, segment: 10}, end)).toEqual({type: "YH", segment: 2, year: 2026})
    expect(transformPeriodFromSegment('YM', {type: "YQ", year: 2026, segment: 4}, end)).toEqual({type: "YM", segment: 10, year: 2026})
  })

  it("a reference in the year before: the first segment of the chosen year", () => {
    const end = moment("2026-12-31")
    expect(transformPeriodFromSegment('YM', {type: "Y", year: 2027, segment: 0}, end)).toEqual({type: "YM", segment: 1, year: 2027})
    expect(transformPeriodFromSegment('YM', {type: "YQ", year: 2027, segment: 1}, end)).toEqual({type: "YM", segment: 1, year: 2027})
  })
})
