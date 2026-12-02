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
    for (const label of ["Mitgliedsnummer", "Nachname", "Vorname", "Mitglied seit", "Aktiv ab", "Einzugsart", "Ort",
      "Energiemenge", "Mitglieder mit nötiger Aktion oben", "Abbrechen", "Übernehmen"]) {
      expect(screen.getByText(label)).toBeTruthy()
    }
    expect(document.querySelectorAll("ion-radio")).toHaveLength(8)
    expect(screen.queryByText("Standard")).toBeNull()
  })

  it("applies the changed choice only with 'Übernehmen'", () => {
    const onApply = vi.fn()
    renderPopover(NUMBER, "available", onApply)
    pickSort("city")
    fireEvent(document.querySelector("ion-checkbox")!, new CustomEvent("ionChange", {detail: {checked: false}}))
    expect(onApply).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText("Übernehmen"))
    expect(onApply).toHaveBeenCalledWith({sort: "city", reversed: false}, false)
  })

  it("names the directions the way the list shows them", () => {
    renderPopover()
    expect(directions()).toEqual(["1 → 9", "9 → 1"])
    pickSort("lastname")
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
    renderPopover({sort: "lastname", reversed: true}, "available", onApply)
    expect(document.querySelector("ion-segment")!.getAttribute("value")).toBe("reversed")
    pickSort("city")
    fireEvent.click(screen.getByText("Übernehmen"))
    expect(onApply).toHaveBeenCalledWith({sort: "city", reversed: false}, true)
  })

  it("greys out the direction for the debit type, with a hint", () => {
    renderPopover({sort: "debitType", reversed: false})
    expect(document.querySelector("ion-segment")!.getAttribute("disabled")).toBe("true")
    expect(screen.getByText("Bei der Einzugsart gibt es nur eine Reihenfolge.")).toBeTruthy()
    pickSort("city")
    expect(document.querySelector("ion-segment")!.getAttribute("disabled")).not.toBe("true")
    expect(screen.queryByText(/nur eine Reihenfolge/)).toBeNull()
  })

  // platform#259
  it("offers the energy sort when a direction is chosen", () => {
    renderPopover(NUMBER, "available")
    expect(screen.getByText("Energiemenge").closest("ion-radio")!.getAttribute("disabled")).not.toBe("true")
    expect(screen.queryByText(/zuerst Erzeuger oder Verbraucher wählen/)).toBeNull()
  })

  it("greys out the energy sort with a hint when no direction is chosen", () => {
    renderPopover(NUMBER, "disabled")
    expect(screen.getByText("Energiemenge").closest("ion-radio")!.getAttribute("disabled")).toBe("true")
    expect(screen.getByText(/zuerst Erzeuger oder Verbraucher wählen/)).toBeTruthy()
  })

  it("does not show the energy sort in „Nur Mitglieder“", () => {
    renderPopover(NUMBER, "hidden")
    expect(screen.queryByText(/Energiemenge/)).toBeNull()
    expect(screen.getByText("Ort")).toBeTruthy()
  })

  it("'Abbrechen' only closes", () => {
    const onApply = vi.fn()
    const onDismiss = vi.fn()
    renderPopover({sort: "lastname", reversed: false}, "available", onApply, onDismiss, false)
    fireEvent.click(screen.getByText("Abbrechen"))
    expect(onDismiss).toHaveBeenCalled()
    expect(onApply).not.toHaveBeenCalled()
  })
})
