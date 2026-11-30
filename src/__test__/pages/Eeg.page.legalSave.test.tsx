import {afterEach, describe, expect, it, vi} from "vitest";
import {act, cleanup, fireEvent} from "@testing-library/react";
import React from "react";
import {MemoryRouter} from "react-router";
import "../../util/I18n";
import {renderWithProviders} from "../test-utils";
import {EegContext, EegState} from "../../store/hook/Eeg.provider";
import {Eeg} from "../../models/eeg.model";
import {fetchEegModel, selectTenant} from "../../store/eeg";
import {Api} from "../../service";

vi.mock("react-oidc-context", () => ({useAuth: () => ({})}))
// one list for every render: the EEG page sorts it in an effect on it
const tenants = vi.hoisted(() => ["RC100100"])
vi.mock("../../store/hook/AuthProvider", () => ({useTenants: () => tenants}))
vi.mock("../../components/EegBillingConfigCard.component", () => ({default: () => <div>Abrechnungs-Einstellungen</div>}))

import EegPage from "../../pages/Eeg.page";

// The legal form chosen in the community settings is saved like the other fields of the page; it was never sent
// (pre-existing, tracking web 261130-mm1).
const TENANT = "RC100100"
const eeg = {id: TENANT, name: "Test", rcNumber: TENANT, area: "GEA", allocationMode: "DYNAMIC",
  settlementInterval: "MONTHLY", online: true, legal: "verein", businessNr: "", address: {}, contact: {},
  accountInfo: {}, optionals: {}} as unknown as Eeg

describe("EEG page: legal form", () => {
  const eegService = Api.eegService
  afterEach(() => {
    Api.eegService = eegService
    cleanup()
  })

  it("is saved when another one is chosen", async () => {
    const updateEeg = vi.fn(async (_tenant: string, changes: Record<string, any>) => ({...eeg, ...changes}))
    Api.eegService = {...eegService, updateEeg} as unknown as typeof Api.eegService
    const ctx = {tenant: TENANT, eeg, getTenants: () => [], isAdmin: () => true, isOwner: () => false,
      isUser: () => false, setTenant: () => {}, refresh: () => {}} as unknown as EegState
    const r = renderWithProviders(<MemoryRouter><EegContext.Provider value={ctx}><EegPage/></EegContext.Provider></MemoryRouter>)
    act(() => {
      r.store.dispatch(selectTenant(TENANT))
      r.store.dispatch(fetchEegModel.fulfilled({eeg}, "req", {tenant: TENANT}))
    })
    const select = r.container.querySelector('ion-select[label="Rechtsform"]') as any
    select.value = "keine"
    await act(async () => { fireEvent(select, new CustomEvent("ionChange", {detail: {value: "keine"}})) })
    expect(updateEeg).toHaveBeenCalledWith(TENANT, {legal: "keine"})
  })
})
