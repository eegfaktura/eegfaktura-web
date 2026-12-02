import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {act, cleanup, fireEvent} from "@testing-library/react";
import {Eeg} from "../../models/eeg.model";
import {renderEegPage, restoreEegService, stubUpdateEeg, TENANT} from "./eegPage.helper";

vi.mock("react-oidc-context", () => ({useAuth: () => ({})}))
// one list for every render: the EEG page sorts it in an effect on it
const tenants = vi.hoisted(() => ["RC100100"])
vi.mock("../../store/hook/AuthProvider", () => ({useTenants: () => tenants}))
vi.mock("../../components/EegBillingConfigCard.component", () => ({default: () => <div>Abrechnungs-Einstellungen</div>}))

// platform#263: the label of the register number follows the legal form chosen in the form
const eegWith = (legal?: string) => ({id: TENANT, name: "Test", rcNumber: TENANT, area: "LOCAL",
  allocationMode: "DYNAMIC", settlementInterval: "MONTHLY", online: true, legal, businessNr: "1446617102",
  address: {}, contact: {}, accountInfo: {}, optionals: {}} as unknown as Eeg)

const setup = (legal?: string, admin = true) => {
  const eeg = eegWith(legal)
  const r = renderEegPage(eeg, admin)
  const businessNr = () => r.container.querySelector('ion-input[name="businessNr"]') as any
  const businessNrLabel = () => businessNr().label
  const chooseLegal = (value: string) => {
    const select = r.container.querySelector('ion-select[label="Rechtsform"]') as any
    select.value = value
    act(() => { fireEvent(select, new CustomEvent("ionChange", {detail: {value}})) })
  }
  return {businessNr, businessNrLabel, chooseLegal}
}

describe("EEG page: label of the register number (platform#263)", () => {
  // choosing a legal form saves it: no real request
  beforeEach(() => { stubUpdateEeg(eegWith()) })
  afterEach(() => {
    restoreEegService()
    cleanup()
  })

  it.each([
    ["verein", "ZVR-Zahl"],
    ["genossenschaft", "Firmenbuchnummer"],
    ["gesellschaft", "Firmenbuchnummer"],
    ["keine", "Registernummer"],
    ["", "Firmennummer"],
    [undefined, "Firmennummer"],
    ["unbekannt", "Firmennummer"],
  ])("legal form %s: label %s", (legal, label) => {
    expect(setup(legal).businessNrLabel()).toBe(label)
  })

  it("changes the label when another legal form is chosen, before saving", () => {
    const {businessNrLabel, chooseLegal} = setup("gesellschaft")
    expect(businessNrLabel()).toBe("Firmenbuchnummer")
    chooseLegal("verein")
    expect(businessNrLabel()).toBe("ZVR-Zahl")
    chooseLegal("keine")
    expect(businessNrLabel()).toBe("Registernummer")
  })

  it("asks for the number only, without a prefix", () => {
    expect(setup("verein").businessNr().helperText).toBe("Nur die Nummer eintragen, ohne „ZVR“ oder „FN“ davor.")
  })

  it("shows no hint to a user who can only read", () => {
    const {businessNr} = setup("verein", false)
    expect(businessNr().readonly).toBe(true)
    expect(businessNr().helperText).toBeFalsy()
  })
})
