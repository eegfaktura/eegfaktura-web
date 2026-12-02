import {vi} from "vitest";
import {act} from "@testing-library/react";
import React from "react";
import {MemoryRouter} from "react-router";
import "../../util/I18n";
import {renderWithProviders} from "../test-utils";
import {EegContext, EegState} from "../../store/hook/Eeg.provider";
import {Eeg} from "../../models/eeg.model";
import {fetchEegModel, selectTenant} from "../../store/eeg";
import EegPage from "../../pages/Eeg.page";
import {Api} from "../../service";
import {EegService} from "../../service/eeg.service";
import {AuthService} from "../../service/auth.service";

// Shared setup of the EEG page tests. Each test file still mocks react-oidc-context, AuthProvider and the billing
// config card itself (vi.mock applies only to the file that calls it).
export const TENANT = "RC100100"

/** The EEG page with this community loaded, for an admin or a user who can only read. */
export const renderEegPage = (eeg: Eeg, admin = true) => {
  const ctx = {tenant: TENANT, eeg, getTenants: () => [], isAdmin: () => admin, isOwner: () => false,
    isUser: () => !admin, setTenant: () => {}, refresh: () => {}} as unknown as EegState
  const r = renderWithProviders(<MemoryRouter><EegContext.Provider value={ctx}><EegPage/></EegContext.Provider></MemoryRouter>)
  act(() => {
    r.store.dispatch(selectTenant(TENANT))
    r.store.dispatch(fetchEegModel.fulfilled({eeg}, "req", {tenant: TENANT}))
  })
  return r
}

const eegService = Api.eegService

/** Saving on the page goes to this stub, no request: it answers with the community and the changes. */
export const stubUpdateEeg = (eeg: Eeg) => {
  Api.eegService = new EegService({} as AuthService)
  return vi.spyOn(Api.eegService, "updateEeg").mockImplementation(async (_tenant, changes) => ({...eeg, ...changes}) as Eeg)
}

export const restoreEegService = () => {
  vi.restoreAllMocks()
  Api.eegService = eegService
}
