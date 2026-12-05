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

const options = (c: HTMLElement) => Array.from(c.querySelectorAll("span")).map(s => s.textContent)

afterEach(() => { vi.useRealTimers() })

describe("PeriodSelectorElement", () => {
  // months are 1-based (DD.MM.YYYY): a period ending in January 2027 offers January 2027
  it("offers the January of a period end in January, selected as the active period", () => {
    const {container} = render(<PeriodSelectorElement periods={{begin: "01.11.2026 00:00:00", end: "31.01.2027 00:00:00"}}
                                                       activePeriod={{type: "YM", year: 2027, segment: 1}} onUpdatePeriod={() => {}}/>)
    const shown = options(container)
    expect(shown[0]).toBe(periodDisplayString({type: "YM", year: 2027, segment: 1}))
    expect(shown).toHaveLength(3)
    expect(container.querySelector("[data-testid=select]")!.getAttribute("data-value")).toBe("1")
  })

  // no end date: the period runs to today; in January that is January (the fallback month is 1-based like the dates)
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
