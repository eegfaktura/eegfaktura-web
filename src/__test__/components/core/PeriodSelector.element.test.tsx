import {afterEach, describe, expect, it, vi} from "vitest";
import React from "react";
import {render} from "@testing-library/react";

// the Ionic select is not part of this test: a plain element that shows the selected value and the options
vi.mock("@ionic/react", () => ({
  IonSelect: ({value, children}: any) => <div data-testid="select" data-value={value}>{children}</div>,
  IonSelectOption: ({value, children}: any) => <span data-value={value}>{children}</span>,
}))

import PeriodSelectorElement from "../../../components/core/PeriodSelector.element";
import {periodDisplayString} from "../../../util/Helper.util";
import {generatePeriodOptions} from "../../../util/PeriodHelper.functions";

const options = (c: HTMLElement) => Array.from(c.querySelectorAll("span")).map(s => s.textContent)

afterEach(() => { vi.useRealTimers() })

describe("PeriodSelectorElement", () => {
  // pins the current behaviour (it does not fail on the old code: the current period is added anyway)
  it("offers the January of a period end in January, selected as the active period", () => {
    vi.useFakeTimers({toFake: ["Date"]})
    vi.setSystemTime(new Date(2027, 0, 15))
    const {container} = render(<PeriodSelectorElement periods={{begin: "01.11.2026 00:00:00", end: "31.01.2027 00:00:00"}}
                                                       activePeriod={{type: "YM", year: 2027, segment: 1}} onUpdatePeriod={() => {}}/>)
    const shown = options(container)
    expect(shown[0]).toBe(periodDisplayString({type: "YM", year: 2027, segment: 1}))
    expect(shown).toHaveLength(3)
    expect(container.querySelector("[data-testid=select]")!.getAttribute("data-value")).toBe("1")
  })

  // pins the current behaviour (it does not fail on the old code: the current period is added anyway).
  // No end date: the period runs to today; in January that is January
  it("without a period end in January the current month is the last option", () => {
    vi.useFakeTimers({toFake: ["Date"]})
    vi.setSystemTime(new Date(2027, 0, 15))
    const {container} = render(<PeriodSelectorElement periods={{begin: "01.11.2026 00:00:00", end: ""}}
                                                       activePeriod={{type: "YM", year: 2026, segment: 12}} onUpdatePeriod={() => {}}/>)
    const shown = options(container)
    expect(shown[0]).toBe(periodDisplayString({type: "YM", year: 2027, segment: 1}))
    expect(container.querySelector("[data-testid=select]")!.getAttribute("data-value")).toBe("2")
  })
})

// the month arguments are 1-based: a 0-based month (the old fallback) would drop the last month
describe("generatePeriodOptions end month", () => {
  it("includes the end month when it is 1-based, not when it is 0-based", () => {
    const has = (em: number) => generatePeriodOptions("YM", em, 2027, 11, 2026).some(o => o.year === 2027 && o.segment === 1)
    expect(has(1)).toBe(true)
    expect(has(0)).toBe(false)
  })
})
