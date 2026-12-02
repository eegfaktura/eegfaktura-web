import React from "react";
import {beforeEach, describe, expect, it, vi} from "vitest";
import {act, render} from "@testing-library/react";
import {Provider} from "react-redux";
import {configureStore} from "@reduxjs/toolkit";
import {reducer} from "../../store/store";
import {selectTenant} from "../../store/eeg";
import {fetchParticipantModel, updateParticipant} from "../../store/participant";
import {fetchRatesModel} from "../../store/rate";
import {setSelectedPeriod} from "../../store/energy";
import {EegContext, EegState} from "../../store/hook/Eeg.provider";
import ParticipantProvider from "../../store/hook/ParticipantProvider";

// The energy report takes seconds for a large community: a member or metering point change that does not change the
// request must not load it again; a change of the request must.

const fetchReport = vi.hoisted(() => vi.fn())
vi.mock("../../service", () => ({Api: {energyService: {fetchReportV2: fetchReport}}}))

const eegContext = (isFetching = false) => ({tenant: "RC100100", isFetching, getTenants: () => [],
  eeg: {communityId: "AT00999900000RC100100000000000001", rcNumber: "RC100100"}}) as unknown as EegState

const meter = (meteringPoint: string, changes: any = {}) => ({meteringPoint, direction: "CONSUMPTION", tariff_id: "z",
  status: "ACTIVE", participantState: {activeSince: "2025-01-01", inactiveSince: "2999-12-31"}, ...changes})
const member = (changes: any = {}) => ({id: "a1", firstname: "Anna", meters: [meter("AT001")], ...changes} as any)
const tariff = (changes: any = {}) => ({id: "z", name: "Bezug", useTimeTariff: true, timeTariff1Active: true,
  timeTariff1From: "11:00", timeTariff1To: "14:00", ...changes} as any)

const rates = (rates: any[]) => fetchRatesModel.fulfilled({rates}, "r", {tenant: "RC100100"})

const setup = (initialRates: any[] = [tariff()]) => {
  const store = configureStore({reducer, middleware: (d) => d({serializableCheck: false})})
  store.dispatch(selectTenant("RC100100"))
  store.dispatch(rates(initialRates))
  store.dispatch(fetchParticipantModel.fulfilled({participants: [member()]}, "r", {tenant: "RC100100"}))
  store.dispatch(setSelectedPeriod({type: "Y", year: 2026, segment: 0}))
  const tree = (isFetching: boolean) => <Provider store={store}>
    <EegContext.Provider value={eegContext(isFetching)}><ParticipantProvider><div/></ParticipantProvider></EegContext.Provider>
  </Provider>
  const r = render(tree(false))
  expect(fetchReport).toHaveBeenCalledTimes(1)
  const dispatch = (action: any) => act(() => { store.dispatch(action) })
  return {dispatch, loading: (isFetching: boolean) => r.rerender(tree(isFetching))}
}
const update = (changes: any) => updateParticipant.fulfilled(member(changes), "r", {tenant: "RC100100", participant: member()})

describe("ParticipantProvider: the energy report loads again only for another request", () => {
  beforeEach(() => { fetchReport.mockReset().mockReturnValue(new Promise(() => {})) })

  it("a member or metering point change outside the request loads nothing", () => {
    const {dispatch} = setup()
    dispatch(update({firstname: "Anne"}))
    dispatch(update({meters: [meter("AT001", {partFact: 50, equipmentName: "Keller"})]}))
    dispatch(rates([tariff({name: "Bezug neu"})]))
    dispatch(setSelectedPeriod({type: "Y", year: 2026, segment: 0}))
    expect(fetchReport).toHaveBeenCalledTimes(1)
  })

  it("another period loads again", () => {
    const {dispatch} = setup()
    dispatch(setSelectedPeriod({type: "YM", year: 2026, segment: 10}))
    expect(fetchReport).toHaveBeenCalledTimes(2)
    expect(fetchReport.mock.calls[1].slice(1, 4)).toEqual([2026, 10, "YM"])
  })

  it("an added metering point, another direction or active range loads again", () => {
    const {dispatch} = setup()
    dispatch(update({meters: [meter("AT001"), meter("AT002")]}))
    expect(fetchReport).toHaveBeenCalledTimes(2)
    expect(fetchReport.mock.calls[1][4][0].meters.map((m: any) => m.meterId)).toEqual(["AT001", "AT002"])
    dispatch(update({meters: [meter("AT001"), meter("AT002", {direction: "GENERATION"})]}))
    expect(fetchReport).toHaveBeenCalledTimes(3)
    dispatch(update({meters: [meter("AT001"),
        meter("AT002", {direction: "GENERATION", participantState: {activeSince: "2025-01-01", inactiveSince: "2026-06-30"}})]}))
    expect(fetchReport).toHaveBeenCalledTimes(4)
  })

  // platform#289 (concept day sums, stage 5): the shown report carries no time windows, so the energystore answers it
  // from its day sums; only a billing run fetches the per-window sums
  it("the request carries no time windows, also for a time-based tariff", () => {
    setup()
    expect(fetchReport.mock.calls[0][4]).toEqual([{participantId: "a1", meters: [{meterId: "AT001",
      meterDir: "CONSUMPTION", from: new Date("2025-01-01").getTime(), until: new Date("2999-12-31").getTime()}]}])
  })

  it("other time windows, a tariff becoming time-based or tariffs loading after the members load nothing", () => {
    const {dispatch} = setup([])
    dispatch(rates([tariff({useTimeTariff: false})]))
    dispatch(rates([tariff()]))
    dispatch(rates([tariff({timeTariff1To: "15:00"})]))
    expect(fetchReport).toHaveBeenCalledTimes(1)
  })

  it("a refresh loads again with the same request", () => {
    const {loading} = setup()
    loading(true)
    expect(fetchReport).toHaveBeenCalledTimes(1)
    loading(false)
    expect(fetchReport).toHaveBeenCalledTimes(2)
    expect(fetchReport.mock.calls[1]).toEqual(fetchReport.mock.calls[0])
  })
})
