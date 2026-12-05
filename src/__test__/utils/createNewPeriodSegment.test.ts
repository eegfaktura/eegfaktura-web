// @vitest-environment node
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {createNewPeriod} from "../../util/Helper.util";
import {SelectedPeriod} from "../../models/energy.model";

// Month, quarter and half year of the metering point chart: a switch opens on the metering point's last data, but
// not later than the chosen period (decision 02.12.2026; before, month and quarter jumped to the community's end).

const range = (end: string) => ({begin: "01.01.2025 00:00:00", end})
const q3: SelectedPeriod = {type: "YQ", year: 2026, segment: 3}
const q4: SelectedPeriod = {type: "YQ", year: 2026, segment: 4}
const y2025: SelectedPeriod = {type: "Y", year: 2025, segment: 0}

describe("createNewPeriod 'YM', 'YQ', 'YH'", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 2, 12, 0))   // 02.12.2026
  })
  afterEach(() => vi.useRealTimers())

  it("data ending inside the chosen quarter: its last month", () => {
    expect(createNewPeriod(q3, 'YM', range("08.09.2026 23:45:00"))).toEqual({type: "YM", year: 2026, segment: 9})
  })

  it("data going on after the chosen quarter: the quarter's last month, not the data end", () => {
    expect(createNewPeriod(q3, 'YM', range("30.11.2026 23:45:00"))).toEqual({type: "YM", year: 2026, segment: 9})
    expect(createNewPeriod({type: "YM", year: 2026, segment: 7}, 'YM', range("30.11.2026 23:45:00")))
      .toEqual({type: "YM", year: 2026, segment: 7})
  })

  it("the current quarter: the month of the last data", () => {
    expect(createNewPeriod(q4, 'YM', range("30.11.2026 23:45:00"))).toEqual({type: "YM", year: 2026, segment: 11})
  })

  it("an earlier year: its last month, quarter and half year", () => {
    expect(createNewPeriod(y2025, 'YM', range("30.11.2026 23:45:00"))).toEqual({type: "YM", year: 2025, segment: 12})
    expect(createNewPeriod(y2025, 'YQ', range("30.11.2026 23:45:00"))).toEqual({type: "YQ", year: 2025, segment: 4})
    expect(createNewPeriod(y2025, 'YH', range("30.11.2026 23:45:00"))).toEqual({type: "YH", year: 2025, segment: 2})
  })

  it("data ending before the chosen period: the last data", () => {
    expect(createNewPeriod(q4, 'YM', range("08.09.2026 23:45:00"))).toEqual({type: "YM", year: 2026, segment: 9})
  })

  it("from a month or a day to a longer period: the period containing it", () => {
    expect(createNewPeriod({type: "YM", year: 2026, segment: 8}, 'YQ', range("30.11.2026 23:45:00")))
      .toEqual({type: "YQ", year: 2026, segment: 3})
    expect(createNewPeriod({type: "D", year: 2026, segment: 100}, 'YM', range("30.11.2026 23:45:00")))
      .toEqual({type: "YM", year: 2026, segment: 4})
    expect(createNewPeriod({type: "YM", year: 2026, segment: 5}, 'YH', range("30.11.2026 23:45:00")))
      .toEqual({type: "YH", year: 2026, segment: 1})
  })

  it("to a type at least as long: the period containing the chosen one, also when the data ended before it", () => {
    const sep = range("08.09.2026 23:45:00")
    expect(createNewPeriod({type: "YM", year: 2026, segment: 11}, 'YQ', sep)).toEqual({type: "YQ", year: 2026, segment: 4})
    expect(createNewPeriod({type: "YM", year: 2026, segment: 11}, 'YM', sep)).toEqual({type: "YM", year: 2026, segment: 11})
    expect(createNewPeriod({type: "D", year: 2026, segment: 324}, 'YM', sep)).toEqual({type: "YM", year: 2026, segment: 11})
  })

  it("without a known data end: not later than today", () => {
    expect(createNewPeriod({type: "Y", year: 2026, segment: 0}, 'YM')).toEqual({type: "YM", year: 2026, segment: 12})
    expect(createNewPeriod(q3, 'YQ')).toEqual({type: "YQ", year: 2026, segment: 3})
  })

  it("'Y' keeps the year", () => {
    expect(createNewPeriod(q3, 'Y', range("30.11.2026 23:45:00"))).toEqual({type: "Y", year: 2026, segment: 0})
  })
})
