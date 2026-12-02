import {afterEach, describe, expect, it, vi} from "vitest";
import {act, cleanup, fireEvent} from "@testing-library/react";
import {Eeg} from "../../models/eeg.model";
import {renderEegPage, restoreEegService, stubUpdateEeg, TENANT} from "./eegPage.helper";

vi.mock("react-oidc-context", () => ({useAuth: () => ({})}))
// one list for every render: the EEG page sorts it in an effect on it
const tenants = vi.hoisted(() => ["RC100100"])
vi.mock("../../store/hook/AuthProvider", () => ({useTenants: () => tenants}))
vi.mock("../../components/EegBillingConfigCard.component", () => ({default: () => <div>Abrechnungs-Einstellungen</div>}))

// The legal form chosen in the community settings is saved like the other fields of the page; it was never sent
// (pre-existing, tracking web 261130-mm1).
const eeg = {id: TENANT, name: "Test", rcNumber: TENANT, area: "GEA", allocationMode: "DYNAMIC",
  settlementInterval: "MONTHLY", online: true, legal: "verein", businessNr: "", address: {}, contact: {},
  accountInfo: {}, optionals: {}} as unknown as Eeg

describe("EEG page: legal form", () => {
  afterEach(() => {
    restoreEegService()
    cleanup()
  })

  it("is saved when another one is chosen", async () => {
    const updateEeg = stubUpdateEeg(eeg)
    const r = renderEegPage(eeg)
    const select = r.container.querySelector('ion-select[label="Rechtsform"]') as any
    select.value = "keine"
    await act(async () => { fireEvent(select, new CustomEvent("ionChange", {detail: {value: "keine"}})) })
    expect(updateEeg).toHaveBeenCalledWith(TENANT, {legal: "keine"})
  })
})
