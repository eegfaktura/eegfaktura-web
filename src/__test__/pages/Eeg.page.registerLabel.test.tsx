import {afterEach, describe, expect, it, vi} from "vitest";
import {act, cleanup, fireEvent} from "@testing-library/react";
import React from "react";
import {MemoryRouter} from "react-router";
import "../../util/I18n";
import {renderWithProviders} from "../test-utils";
import {EegContext, EegState} from "../../store/hook/Eeg.provider";
import {Eeg} from "../../models/eeg.model";
import {fetchEegModel, selectTenant} from "../../store/eeg";

vi.mock("react-oidc-context", () => ({useAuth: () => ({})}))
// one list for every render: the EEG page sorts it in an effect on it
const tenants = vi.hoisted(() => ["RC100100"])
vi.mock("../../store/hook/AuthProvider", () => ({useTenants: () => tenants}))
vi.mock("../../components/EegBillingConfigCard.component", () => ({default: () => <div>Abrechnungs-Einstellungen</div>}))

import EegPage from "../../pages/Eeg.page";

// platform#263: the label of the register number follows the legal form chosen in the form
const TENANT = "RC100100"
const eegWith = (legal?: string) => ({id: TENANT, name: "Test", rcNumber: TENANT, area: "LOCAL",
  allocationMode: "DYNAMIC", settlementInterval: "MONTHLY", online: true, legal, businessNr: "1446617102",
  address: {}, contact: {}, accountInfo: {}, optionals: {}} as unknown as Eeg)

const setup = (legal?: string) => {
  const eeg = eegWith(legal)
  const ctx = {tenant: TENANT, eeg, getTenants: () => [], isAdmin: () => true, isOwner: () => false,
    isUser: () => false, setTenant: () => {}, refresh: () => {}} as unknown as EegState
  const r = renderWithProviders(<MemoryRouter><EegContext.Provider value={ctx}><EegPage/></EegContext.Provider></MemoryRouter>)
  act(() => {
    r.store.dispatch(selectTenant(TENANT))
    r.store.dispatch(fetchEegModel.fulfilled({eeg}, "req", {tenant: TENANT}))
  })
  const businessNrLabel = () => (r.container.querySelector('ion-input[name="businessNr"]') as any).label
  const chooseLegal = (value: string) => {
    const select = r.container.querySelector('ion-select[label="Rechtsform"]') as any
    select.value = value
    act(() => { fireEvent(select, new CustomEvent("ionChange", {detail: {value}})) })
  }
  return {businessNrLabel, chooseLegal}
}

describe("EEG page: label of the register number (platform#263)", () => {
  afterEach(() => cleanup())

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
    setup("verein")
    const input = document.querySelector('ion-input[name="businessNr"]') as any
    expect(input.helperText).toBe("Nur die Nummer eintragen, ohne „ZVR“ oder „FN“ davor.")
  })
})
