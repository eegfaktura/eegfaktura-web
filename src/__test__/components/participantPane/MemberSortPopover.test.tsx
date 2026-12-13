import {describe, expect, it, vi} from "vitest"
import {fireEvent, render, screen} from "@testing-library/react"
import MemberSortPopover from "../../../components/participantPane/MemberSortPopover.component"
import {EnergySortState, MemberSortChoice} from "../../../components/participantPane/participantSort"
import "../../../util/I18n"

const NUMBER: MemberSortChoice = {sort: "participantNumber", reversed: false}

const renderPopover = (memberSort: MemberSortChoice = NUMBER, energySort: EnergySortState = "available",
                       onApply = vi.fn(), onDismiss = vi.fn(), actionFirst = true) =>
  render(<MemberSortPopover memberSort={memberSort} actionFirst={actionFirst} energySort={energySort}
                            onApply={onApply} onDismiss={onDismiss}/>)

const pickSort = (value: string) =>
  fireEvent(document.querySelector("ion-radio-group")!, new CustomEvent("ionChange", {detail: {value}}))
const pickDirection = (value: string) =>
  fireEvent(document.querySelector("ion-segment")!, new CustomEvent("ionChange", {detail: {value}}))
const directions = () => Array.from(document.querySelectorAll("ion-segment-button")).map(b => b.textContent)

describe("MemberSortPopover (platform#214)", () => {
  it("offers each criterion once, the action toggle and German buttons", () => {
    renderPopover()
    for (const label of ["Mitgliedsnummer", "Name", "Mitglied seit", "Aktiv ab",
      "Energiemenge", "Mitglieder mit nötiger Aktion oben", "Abbrechen", "Übernehmen"]) {
      expect(screen.getByText(label)).toBeTruthy()
    }
    expect(document.querySelectorAll("ion-radio")).toHaveLength(5)
    expect(screen.queryByText("Standard")).toBeNull()
    expect(screen.queryByText("Nachname")).toBeNull()
    expect(screen.queryByText("Vorname")).toBeNull()
    expect(screen.queryByText("Einzugsart")).toBeNull()
    expect(screen.queryByText("Ort")).toBeNull()
  })

  it("applies the changed choice only with 'Übernehmen'", () => {
    const onApply = vi.fn()
    renderPopover(NUMBER, "available", onApply)
    pickSort("name")
    fireEvent(document.querySelector("ion-checkbox")!, new CustomEvent("ionChange", {detail: {checked: false}}))
    expect(onApply).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText("Übernehmen"))
    expect(onApply).toHaveBeenCalledWith({sort: "name", reversed: false}, false)
  })

  it("names the directions the way the list shows them", () => {
    renderPopover()
    expect(directions()).toEqual(["1 → 9", "9 → 1"])
    pickSort("name")
    expect(directions()).toEqual(["A → Z", "Z → A"])
    pickSort("since")
    expect(directions()).toEqual(["neueste zuerst", "älteste zuerst"])
    pickSort("energy")
    expect(directions()).toEqual(["größte zuerst", "kleinste zuerst"])
  })

  it("applies the other direction", () => {
    const onApply = vi.fn()
    renderPopover(NUMBER, "available", onApply)
    pickSort("since")
    pickDirection("reversed")
    fireEvent.click(screen.getByText("Übernehmen"))
    expect(onApply).toHaveBeenCalledWith({sort: "since", reversed: true}, true)
  })

  it("starts another criterion in its usual direction", () => {
    const onApply = vi.fn()
    renderPopover({sort: "name", reversed: true}, "available", onApply)
    expect(document.querySelector("ion-segment")!.getAttribute("value")).toBe("reversed")
    pickSort("activeSince")
    fireEvent.click(screen.getByText("Übernehmen"))
    expect(onApply).toHaveBeenCalledWith({sort: "activeSince", reversed: false}, true)
  })

  // platform#259
  it("offers the energy sort when a direction is chosen", () => {
    renderPopover(NUMBER, "available")
    expect(screen.getByText("Energiemenge").closest("ion-radio")!.getAttribute("disabled")).not.toBe("true")
    expect(screen.queryByText(/zuerst Erzeuger oder Verbraucher wählen/)).toBeNull()
  })

  it("greys out the energy sort, the hint behind an ⓘ in its row that opens a bubble", () => {
    renderPopover(NUMBER, "disabled")
    expect(screen.getByText("Energiemenge").closest("ion-radio")!.getAttribute("disabled")).toBe("true")
    // a button, not a bare icon: Ionic blocks clicks on a row with a disabled radio unless it holds a button
    const info = document.querySelector("ion-button.sort-hint-button")!
    expect(info.getAttribute("aria-label")).toMatch(/zuerst Erzeuger oder Verbraucher wählen/)
    expect(info.closest("ion-item")!.textContent).toContain("Energiemenge")
    // the bubble is wired to the button (Ionic opens it on click; jsdom does not run the overlay)
    expect(info.id).not.toBe("")
    expect(document.querySelector(`ion-popover[trigger="${info.id}"]`)).toBeTruthy()
  })

  it("shows no ⓘ while the energy sort can be chosen", () => {
    renderPopover(NUMBER, "available")
    expect(document.querySelector("ion-button.sort-hint-button")).toBeNull()
  })

  it("does not show the energy sort in „Nur Mitglieder“", () => {
    renderPopover(NUMBER, "hidden")
    expect(screen.queryByText(/Energiemenge/)).toBeNull()
    expect(screen.getByText("Aktiv ab")).toBeTruthy()
  })

  it("'Abbrechen' only closes", () => {
    const onApply = vi.fn()
    const onDismiss = vi.fn()
    renderPopover({sort: "name", reversed: false}, "available", onApply, onDismiss, false)
    fireEvent.click(screen.getByText("Abbrechen"))
    expect(onDismiss).toHaveBeenCalled()
    expect(onApply).not.toHaveBeenCalled()
  })
})
