import {afterEach, describe, expect, it} from "vitest";
import {cleanup, render, screen} from "@testing-library/react";
import React from "react";
import "../../../util/I18n";
import SupplyGapsComponent from "../../../components/participantPane/SupplyGaps.component";

// platform#310: the stored supply gaps are shown read only below the energy chart of the metering point

const LABEL = "Nicht in der Gemeinschaft (Versorgungslücken)"

afterEach(cleanup)

describe("supply gaps below the energy chart", () => {
  it("lists the gaps in one line", () => {
    render(<SupplyGapsComponent gaps={[{from: "2026-10-12", to: "2026-10-31"}, {from: "2026-11-05", to: "2026-11-05"}]}/>)
    expect(screen.getByText(LABEL)).toBeTruthy()
    expect(screen.getByText("12.10.2026 – 31.10.2026 ; 05.11.2026 – 05.11.2026")).toBeTruthy()
  })

  it("has an info icon that says since when gaps are recorded", () => {
    render(<SupplyGapsComponent gaps={[{from: "2026-10-12", to: "2026-10-31"}]}/>)
    // the text opens in a popover on click; the icon carries it as its label
    expect(screen.getByLabelText(/ab Dezember 2026 aufgezeichnet.*Ältere Unterbrechungen sind nicht enthalten/)).toBeTruthy()
  })

  it.each([[undefined], [[]]])("shows nothing without gaps (%j)", gaps => {
    render(<SupplyGapsComponent gaps={gaps as any}/>)
    expect(screen.queryByText(LABEL)).toBeNull()
  })
})
