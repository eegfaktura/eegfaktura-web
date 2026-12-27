import {describe, expect, it, vi} from "vitest";
import {act, fireEvent, screen} from "@testing-library/react";
import React from "react";
import {renderWithProviders} from "../../test-utils";
import {EegParticipant} from "../../../models/members.model";
import {fetchParticipantModel, selectMetering, selectParticipant} from "../../../store/participant";
import {fetchEnergyReportV2, setSelectedPeriod} from "../../../store/energy";
import "../../../util/I18n";

// The chart of a metering point gets the report of the community period as a prop; a re-render of the details pane
// (here: another tab) must not hand it a new object, or the chart drops the period chosen in it (platform#288).

vi.mock("../../../store/hook/Eeg.provider", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../store/hook/Eeg.provider")>()),
  useTenant: () => ({tenant: "RC100100"}),
  useAccessGroups: () => ({isAdmin: false, isOwner: false, isUser: true}),
}))
vi.mock("../../../components/core/MemberForm.component", () => ({default: () => <div>Mitgliedsformular</div>}))
vi.mock("../../../components/core/MeterForm.component", () => ({default: () => <div>Zählpunktformular</div>}))
vi.mock("../../../components/participantPane/ContractDocument.component", () => ({default: () => <div>Dokumentliste</div>}))
vi.mock("../../../components/participantPane/InvoiceDocument.component", () => ({default: () => <div>Rechnungsliste</div>}))
const reports: unknown[] = []
let mounts = 0
vi.mock("../../../components/participantPane/MeterChart.component", async () => {
  const {useEffect} = await import("react")
  return {
    default: (props: {report: unknown}) => {
      reports.push(props.report)
      useEffect(() => { mounts++ }, [])
      return <div/>
    }
  }
})

import ParticipantDetailsPaneComponent from "../../../components/participantPane/ParticipantDetailsPane.component";
import {ParticipantContext} from "../../../store/hook/ParticipantProvider";

const meterId = "AT0030000000000000000000000000001"
const meter = {meteringPoint: meterId, direction: "CONSUMPTION", status: "ACTIVE", processState: "ACTIVE"}
const participant = {id: "p1", firstname: "Anna", lastname: "Muster", businessRole: "EEG_PRIVATE", status: "ACTIVE",
  meters: [meter]} as unknown as EegParticipant
// with an owner change the metering point has two participations
const successor = {...participant, id: "p2", firstname: "Bert"} as unknown as EegParticipant
const meterReport = (participantId: string) => ({participantId, meters: [{meterId, meterDir: "CONSUMPTION", report: {
  summary: {consumption: 3, utilization: 1, allocation: 1, production: 0},
  intermediate: {consumption: [1, 2], utilization: [0.5, 0.5], allocation: [0.5, 0.5], production: []}}}]})
const report = {totalConsumption: 3, totalProduction: 0, meta: [], participantReports: [meterReport("p1"), meterReport("p2")]}

describe("details pane: the metering point chart's report", () => {
  it("stays the same object when the pane renders again", () => {
    const r = renderWithProviders(
      <ParticipantContext.Provider value={{unsaved: {}, setUnsaved: vi.fn()} as any}>
        <ParticipantDetailsPaneComponent/>
      </ParticipantContext.Provider>)
    act(() => {
      r.store.dispatch(fetchParticipantModel.fulfilled({participants: [participant, successor]}, "req", {tenant: "RC100100"}))
      r.store.dispatch(setSelectedPeriod({type: "YM", year: 2026, segment: 11}))
      r.store.dispatch(fetchEnergyReportV2.fulfilled({report} as any, "rep", {} as any))
      r.store.dispatch(selectParticipant("p1"))
      r.store.dispatch(selectMetering(meterId))
    })
    const shown = reports.at(-1)
    expect(shown).toBeTruthy()
    fireEvent.click(screen.getByText("Dokumente"))
    expect(screen.getByText("Dokumentliste")).toBeTruthy()
    expect(reports.at(-1)).toBe(shown)
  })

  it("shows the grid operator's hint on a metering point waiting for the consent (platform#276)", () => {
    const r = renderWithProviders(
      <ParticipantContext.Provider value={{unsaved: {}, setUnsaved: vi.fn()} as any}>
        <ParticipantDetailsPaneComponent/>
      </ParticipantContext.Provider>)
    const waiting = {...participant, meters: [{...meter, status: "INIT", processState: "PENDING", statusCode: 182}]}
    act(() => {
      r.store.dispatch(fetchParticipantModel.fulfilled({participants: [waiting as unknown as EegParticipant]}, "req", {tenant: "RC100100"}))
      r.store.dispatch(selectParticipant("p1"))
      r.store.dispatch(selectMetering(meterId))
    })
    expect(screen.getByText("Zustimmung des Mitglieds noch ausstehend.")).toBeTruthy()
    expect(screen.getByText("Noch kein fernauslesbarer Zähler eingebaut")).toBeTruthy()
  })

  it("is a new chart for the other participation of the same metering point", () => {
    const r = renderWithProviders(
      <ParticipantContext.Provider value={{unsaved: {}, setUnsaved: vi.fn()} as any}>
        <ParticipantDetailsPaneComponent/>
      </ParticipantContext.Provider>)
    act(() => {
      r.store.dispatch(fetchParticipantModel.fulfilled({participants: [participant, successor]}, "req", {tenant: "RC100100"}))
      r.store.dispatch(setSelectedPeriod({type: "YM", year: 2026, segment: 11}))
      r.store.dispatch(fetchEnergyReportV2.fulfilled({report} as any, "rep", {} as any))
      r.store.dispatch(selectParticipant("p1"))
      r.store.dispatch(selectMetering(meterId))
    })
    const before = mounts
    act(() => {
      r.store.dispatch(selectParticipant("p2"))
      r.store.dispatch(selectMetering(meterId))
    })
    expect(mounts).toBe(before + 1)
  })
})
