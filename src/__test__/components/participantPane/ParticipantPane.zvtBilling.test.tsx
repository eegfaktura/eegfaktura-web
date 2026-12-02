import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {act, cleanup, fireEvent, screen, waitFor} from "@testing-library/react";
import React from "react";
import {configureStore} from "@reduxjs/toolkit";
import "../../../util/I18n";
import {renderWithProviders} from "../../test-utils";
import {EegContext, EegState} from "../../../store/hook/Eeg.provider";
import {Eeg} from "../../../models/eeg.model";
import {EegParticipant} from "../../../models/members.model";
import {reducer} from "../../../store/store";
import {selectTenant} from "../../../store/eeg";
import {fetchParticipantModel} from "../../../store/participant";
import {fetchRatesModel} from "../../../store/rate";
import {fetchEnergyReportV2} from "../../../store/energy";
import {fetchBillingRun} from "../../../store/billingRun";
import {Api} from "../../../service";
import {ParticipantContext} from "../../../store/hook/ParticipantProvider";
import {MemberViewContext} from "../../../store/hook/MemberViewProvider";
import {ZVT_REPORT_FAILED} from "../../../components/participantPane/ParticipantPane.functions";
import ParticipantPaneComponent from "../../../components/participantPane/ParticipantPane.component";

// platform#289 (concept day sums, stage 5): the shown report has no time windows; starting a run fetches the
// per-window sums of the time-based metering points for the billing period, and without them no run starts.

const ui = vi.hoisted(() => ({alert: null as any, showLoading: null as any, dismissLoading: null as any}))
vi.mock("@ionic/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ionic/react")>()),
  // the check dialog before a run is confirmed at once
  useIonModal: () => [(opts: any) => opts?.onWillDismiss?.({detail: {role: "confirm"}}), () => {}],
  useIonAlert: () => [ui.alert],
  useIonLoading: () => [ui.showLoading, ui.dismissLoading],
}))
// a fresh store per test: the pane and the billing functions read the module's store
const current = vi.hoisted(() => ({store: undefined as any}))
vi.mock("../../../store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../store")>()),
  get store() { return current.store },
}))
vi.mock("react-oidc-context", () => ({useAuth: () => ({})}))
vi.mock("react-virtuoso", () => ({
  Virtuoso: ({totalCount, itemContent, context}: any) =>
    <div>{Array.from({length: totalCount}, (_, i) => <div key={i}>{itemContent(i, undefined, context)}</div>)}</div>,
}))

const TENANT = "RC100100"
const ZVT = "AT0030000000000000000000000000001"
const SIMPLE = "AT0030000000000000000000000000002"
const T1 = [{key: "T1", from: "11:00", to: "14:00"}]
const FROM = new Date("2026-01-01").getTime(), UNTIL = new Date("2999-12-31").getTime()
const period = {type: "YM", year: 2026, segment: 10} as const
const ctx = {tenant: TENANT, eeg: {id: TENANT, rcNumber: TENANT, area: "LOCAL", communityId: "AT00999900000RC100100000000000001"} as unknown as Eeg,
  getTenants: () => [], isAdmin: () => true, isOwner: () => false, isUser: () => false, setTenant: () => {},
  refresh: () => {}} as unknown as EegState

const meter = (meteringPoint: string, tariff_id: string) => ({meteringPoint, tariff_id, direction: "CONSUMPTION",
  status: "ACTIVE", processState: "ACTIVE", participantState: {activeSince: "2026-01-01", inactiveSince: "2999-12-31"}})
const member = {id: "001", firstname: "Anna", lastname: "Muster", businessRole: "EEG_PRIVATE", status: "ACTIVE",
  participantNumber: "001", meters: [meter(ZVT, "zvt"), meter(SIMPLE, "simple")]} as unknown as EegParticipant
const zvtTariff = {id: "zvt", type: "VZP", useTimeTariff: true, timeTariff1Active: true, timeTariff1From: "11:00",
  timeTariff1To: "14:00"}
const simpleTariff = {id: "simple", type: "VZP", useTimeTariff: false}

const summary = (utilization: number) => ({utilization, production: 0, allocation: 0})
// the shown report, loaded without windows; the energystore echoes the range of each entry
const shownReport = {id: "YM/2026/10", meta: [], totalProduction: 0, totalConsumption: 0, participantReports: [
  {participantId: "001", meters: [
    {meterId: ZVT, meterDir: "CONSUMPTION", from: FROM, until: UNTIL, report: {summary: summary(10)}},
    {meterId: SIMPLE, meterDir: "CONSUMPTION", from: FROM, until: UNTIL, report: {summary: summary(7)}}]}]}
const windowedReport = {...shownReport, participantReports: [{participantId: "001", meters: [
  {meterId: ZVT, meterDir: "CONSUMPTION", from: FROM, until: UNTIL, timeWindows: T1,
    report: {summary: summary(10), buckets: [{key: "BASE", kWh: 6}, {key: "T1", kWh: 4}]}}]}]}

const fetchReport = vi.fn()
const startBilling = vi.fn()
const services = {energy: Api.energyService, eeg: Api.eegService}

const renderPane = async (zvtTariffs: boolean) => {
  const store = configureStore({reducer, middleware: (d) => d({serializableCheck: false})})
  current.store = store
  store.dispatch(selectTenant(TENANT))
  store.dispatch(fetchRatesModel.fulfilled({rates: zvtTariffs ? [zvtTariff, simpleTariff] as any
      : [{...zvtTariff, useTimeTariff: false}, simpleTariff] as any}, "r", {tenant: TENANT}))
  store.dispatch(fetchParticipantModel.fulfilled({participants: [member]}, "r", {tenant: TENANT}))
  store.dispatch(fetchEnergyReportV2.fulfilled({report: shownReport as any}, "r",
    {tenant: {tenant: TENANT} as any, ...period, participants: []}))
  // no run in the period yet: the preview can be started
  store.dispatch(fetchBillingRun.fulfilled({billingRunList: []}, "r",
    {tenant: TENANT, clearingPeriodType: "YM", clearingPeriodIdentifier: "2026-10"}))
  renderWithProviders(
    <EegContext.Provider value={ctx}>
      <ParticipantContext.Provider value={{participants: [member], allParticipants: [member], activePeriod: period,
        billingEnabled: true, unsaved: {}, setUnsaved: vi.fn(), setBillingEnabled: vi.fn(), setShowAddMeterPane: vi.fn(),
        showDetailsPage: vi.fn(), reloadEnergyReport: vi.fn()} as any}>
        <MemberViewContext.Provider value={{showAmount: true, toggleShowAmount: vi.fn(), toggleMembersMeter: vi.fn(),
          toggleMetering: vi.fn(), hideMeter: false, hideMember: false, hideConsumers: false, hideProducers: false} as any}>
          <ParticipantPaneComponent/>
        </MemberViewContext.Provider>
      </ParticipantContext.Provider>
    </EegContext.Provider>, {store})
  const button = await screen.findByText("VORSCHAU ERSTELLEN")
  await act(async () => { fireEvent.click(button) })
}

describe("billing run with time-based tariffs (platform#289)", () => {
  beforeEach(() => {
    ui.alert = vi.fn()
    ui.showLoading = vi.fn().mockResolvedValue(undefined)
    ui.dismissLoading = vi.fn().mockResolvedValue(undefined)
    fetchReport.mockReset()
    // billing refuses at once: the test looks at the request only, no polling
    startBilling.mockReset().mockResolvedValue({status: 400, abstractText: "test"})
    Api.energyService = {...services.energy, fetchReportV2: fetchReport} as any
    Api.eegService = {startBilling, fetchBillingRun: vi.fn().mockResolvedValue([]),
      fetchBillingDocuments: vi.fn().mockResolvedValue([])} as any
  })
  afterEach(() => {
    cleanup()
    current.store = undefined
    vi.restoreAllMocks()
    Api.energyService = services.energy
    Api.eegService = services.eeg
  })

  it("fetches the windows of the time-based metering points for the billing period and sends their buckets", async () => {
    fetchReport.mockResolvedValue(windowedReport)
    await renderPane(true)
    await waitFor(() => expect(startBilling).toHaveBeenCalledTimes(1))
    expect(fetchReport).toHaveBeenCalledTimes(1)
    const [tenant, year, segment, type, request] = fetchReport.mock.calls[0]
    expect(tenant.tenant).toBe(TENANT)
    expect([year, segment, type]).toEqual([2026, 10, "YM"])
    expect(request).toEqual([{participantId: "001", meters: [{meterId: ZVT, meterDir: "CONSUMPTION",
      from: FROM, until: UNTIL, timeWindows: T1}]}])
    expect(startBilling.mock.calls[0][1].allocations).toEqual([
      {participantId: "001", meteringPoint: ZVT, allocationKWh: 10, timeWindows: T1,
        buckets: [{key: "BASE", kWh: 6}, {key: "T1", kWh: 4}]},
      {participantId: "001", meteringPoint: SIMPLE, allocationKWh: 7},
    ])
  })

  it("a failed fetch starts no run, closes the loading overlay and tells the user", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    fetchReport.mockRejectedValue(new Error("Bad Gateway"))
    await renderPane(true)
    await waitFor(() => expect(ui.alert).toHaveBeenCalledWith(expect.objectContaining({message: ZVT_REPORT_FAILED})))
    expect(startBilling).not.toHaveBeenCalled()
    expect(ui.showLoading).toHaveBeenCalledTimes(1)
    expect(ui.dismissLoading).toHaveBeenCalledTimes(1)
    expect(log).toHaveBeenCalled()
  })

  it("missing per-window sums start no run and name the metering point", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    fetchReport.mockResolvedValue({...windowedReport, participantReports: []})
    await renderPane(true)
    await waitFor(() => expect(ui.alert).toHaveBeenCalledWith(expect.objectContaining({
      message: expect.stringContaining(`Für den Zählpunkt ${ZVT} fehlen die Energiemengen der Zeitfenster.`)})))
    expect(startBilling).not.toHaveBeenCalled()
  })

  it("without a time-based tariff: no further request", async () => {
    await renderPane(false)
    await waitFor(() => expect(startBilling).toHaveBeenCalledTimes(1))
    expect(fetchReport).not.toHaveBeenCalled()
    expect(ui.showLoading).not.toHaveBeenCalled()
    expect(startBilling.mock.calls[0][1].allocations).toEqual([
      {participantId: "001", meteringPoint: ZVT, allocationKWh: 10},
      {participantId: "001", meteringPoint: SIMPLE, allocationKWh: 7},
    ])
  })
})
