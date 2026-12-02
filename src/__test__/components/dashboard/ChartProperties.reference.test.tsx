import {afterEach, beforeEach, describe, expect, it, vi} from "vitest"
import {render, screen} from "@testing-library/react"
import ChartProperties from "../../../components/dashboard/ChartProperties.component"
import {SelectedPeriod} from "../../../models/energy.model"
import {transformPeriodFromSegment} from "../../../util/PeriodHelper.functions"
import moment from "moment"

// Switching the period type in the dashboard (decision 02.12.2026): the reference is the last day with energy data
// (dayRange.last), not today, and from a chosen day that day.

const periods = {begin: "01.01.2025 00:00:00", end: "31.12.2026 23:45:00"}
const dayRange = {first: new Date(2025, 0, 1), last: new Date(2026, 10, 30)}   // data until 30.11.2026

const rowSelect = (label: string) =>
  (screen.getByText(label).closest("ion-row") as HTMLElement).querySelector("ion-select") as HTMLElement & {value?: string}

const show = (selectedPeriod: SelectedPeriod, range = dayRange) =>
  render(<ChartProperties selectedPeriod={selectedPeriod} periods={periods} onDismiss={vi.fn()} dayRange={range}/>)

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

describe("transformPeriodFromSegment from a day", () => {
  it("a longer type contains the chosen day, whatever the reference date", () => {
    const day: SelectedPeriod = {type: "D", year: 2026, segment: 69}   // 10.03.2026
    const reference = moment("2026-11-30")
    expect(transformPeriodFromSegment('YM', day, reference)).toEqual({type: "YM", segment: 3, year: 2026})
    expect(transformPeriodFromSegment('YQ', day, reference)).toEqual({type: "YQ", segment: 1, year: 2026})
    expect(transformPeriodFromSegment('YH', day, reference)).toEqual({type: "YH", segment: 1, year: 2026})
  })
})
