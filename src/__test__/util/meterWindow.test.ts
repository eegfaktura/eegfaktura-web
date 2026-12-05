import {describe, expect, it} from "vitest"
import {meterWindow} from "../../util/FilterHelper.unit"
import {Metering} from "../../models/meteringpoint.model"

// 261205-mm2-2: one place builds the window of a metering point for the energy report; billing matches the echoed
// from/until by exact numbers
describe("meterWindow", () => {
  it("metering point, direction and the active range as timestamps", () => {
    const m = {meteringPoint: "AT001", direction: "GENERATION",
      participantState: {activeSince: "2025-01-01", inactiveSince: "2999-12-31"}} as unknown as Metering
    expect(meterWindow(m)).toEqual({meterId: "AT001", meterDir: "GENERATION",
      from: new Date("2025-01-01").getTime(), until: new Date("2999-12-31").getTime()})
  })
})
