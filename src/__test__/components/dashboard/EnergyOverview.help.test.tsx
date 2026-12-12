import {afterEach, describe, expect, it, vi} from "vitest";
import {cleanup} from "@testing-library/react";
import React from "react";
import "../../../util/I18n";
import {renderWithProviders} from "../../test-utils";
import {EegContext, EegState} from "../../../store/hook/Eeg.provider";
import {Eeg} from "../../../models/eeg.model";
import EnergyOverviewComponent from "../../../components/dashboard/EnergyOverview.component";
import {PieSeriesType} from "../../../pages/Dashboard.page";

vi.mock("react-oidc-context", () => ({useAuth: () => ({})}))

// the help texts next to "Produziert", "Verteilt" and "EVU" open on click/tap: phones and tablets have no hover
const TENANT = "TE100100"
const ctx = {tenant: TENANT, getTenants: () => [], isAdmin: true, isOwner: false, isUser: false,
  setTenant: () => {}, refresh: () => {},
  eeg: {id: TENANT, name: "Test", rcNumber: TENANT, area: "LOCAL", allocationMode: "DYNAMIC", settlementInterval: "MONTHLY",
    online: true, address: {}, contact: {}, accountInfo: {}, optionals: {}} as unknown as Eeg} as unknown as EegState

afterEach(cleanup)

describe("dashboard energy overview help", () => {
  it("opens the help popovers on click, each bound to its own icon", () => {
    const series = {name: "", value: 0, fill: ""} as PieSeriesType
    renderWithProviders(<EegContext.Provider value={ctx}>
      <EnergyOverviewComponent consumed={series} produced={series} allocated={series} rates={{}}/>
    </EegContext.Provider>)
    const popovers = Array.from(document.querySelectorAll("ion-popover[trigger^='overview-help-']"))
    expect(popovers.length).toBe(3)
    popovers.forEach(p => {
      expect(p.getAttribute("trigger-action") ?? (p as any).triggerAction).toBe("click")
      expect(document.getElementById(p.getAttribute("trigger")!)?.tagName).toBe("ION-ICON")
    })
  })
})
