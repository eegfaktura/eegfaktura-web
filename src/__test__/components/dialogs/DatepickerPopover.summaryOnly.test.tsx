import {describe, expect, it, vi} from "vitest";
import {act, fireEvent, render, screen} from "@testing-library/react";
import DatepickerPopover from "../../../components/dialogs/datepicker.popover";

// platform#303: the energy export brings the sheet with the quarter-hour values only when asked for.

const typeRange = (container: HTMLElement, value: string) =>
  act(() => { container.querySelector("ion-input")!.dispatchEvent(new CustomEvent("ionInput", {detail: {value}})) })

const exportRange = (tick: boolean) => {
  const onDismiss = vi.fn()
  const {container} = render(<DatepickerPopover tenant="RC100100" onDismiss={onDismiss}/>)
  typeRange(container, "01.11.2026 - 30.11.2026")
  if (tick) {
    fireEvent(document.querySelector("ion-checkbox")!, new CustomEvent("ionChange", {detail: {checked: true}}))
  }
  fireEvent.click(screen.getByText("Export"))
  return onDismiss
}

describe("energy export dialog: details only when ticked (platform#303)", () => {
  it("exports only the summary by default", () => {
    const onDismiss = exportRange(false)
    expect(onDismiss).toHaveBeenCalledWith(0, expect.any(Date), expect.any(Date), false)
  })

  it("exports the details when ticked", () => {
    expect(exportRange(true)).toHaveBeenCalledWith(0, expect.any(Date), expect.any(Date), true)
  })

  it("says why nothing happens without a period, the hint goes once a period is chosen", () => {
    const onDismiss = vi.fn()
    const {container} = render(<DatepickerPopover tenant="RC100100" onDismiss={onDismiss}/>)
    expect(screen.queryByText(/Zeitraum wählen\./)).toBeNull()
    fireEvent.click(screen.getByText("Export"))
    expect(onDismiss).not.toHaveBeenCalled()
    expect(screen.getByText("Bitte zuerst einen Zeitraum wählen.")).toBeTruthy()
    typeRange(container, "01.11.2026 - 30.11.2026")
    expect(screen.queryByText("Bitte zuerst einen Zeitraum wählen.")).toBeNull()
    fireEvent.click(screen.getByText("Export"))
    expect(onDismiss).toHaveBeenCalledWith(0, expect.any(Date), expect.any(Date), false)
  })

  it("has no details choice for the master data", () => {
    const onDismiss = vi.fn()
    render(<DatepickerPopover tenant="RC100100" onDismiss={onDismiss}/>)
    fireEvent.click(screen.getByText("Stammdaten"))
    expect(document.querySelector("ion-checkbox")).toBeNull()
    fireEvent.click(screen.getByText("Export"))
    expect(onDismiss).toHaveBeenCalledWith(1, expect.any(Date), expect.any(Date), false)
  })
})
