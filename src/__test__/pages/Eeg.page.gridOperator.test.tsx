import {afterEach, describe, expect, it, vi} from "vitest";
import {cleanup} from "@testing-library/react";
import {Eeg} from "../../models/eeg.model";
import {renderEegPage, TENANT} from "./eegPage.helper";

vi.mock("react-oidc-context", () => ({useAuth: () => ({})}))
// one list for every render: the EEG page sorts it in an effect on it
const tenants = vi.hoisted(() => ["RC100100"])
vi.mock("../../store/hook/AuthProvider", () => ({useTenants: () => tenants}))
vi.mock("../../components/EegBillingConfigCard.component", () => ({default: () => <div>Abrechnungs-Einstellungen</div>}))

// platform#281: the grid operator fields are read only for non-admins, like the other fields of the page
const eeg = {id: TENANT, name: "Test", rcNumber: TENANT, area: "LOCAL", allocationMode: "DYNAMIC",
  settlementInterval: "MONTHLY", online: true, gridOperator: "AT003000", operatorName: "Netz NÖ",
  address: {}, contact: {}, accountInfo: {}, optionals: {}} as unknown as Eeg

describe("EEG page: grid operator fields (platform#281)", () => {
  afterEach(() => cleanup())

  it.each([[true, false], [false, true]])("admin %s: grid operator ID and name read only %s", (admin, readonly) => {
    const r = renderEegPage(eeg, admin)
    const input = (label: string) => r.container.querySelector(`ion-input[label="${label}"]`) as any
    expect(input("Netzbetreiber-ID").readonly).toBe(readonly)
    expect(input("Netzbetreiber-Name").readonly).toBe(readonly)
    // the same as the other fields of the page
    expect(input("Firmennummer").readonly).toBe(readonly)
  })
})
