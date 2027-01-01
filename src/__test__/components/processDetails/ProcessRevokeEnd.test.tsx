import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import React from "react";
import {act, fireEvent, render, screen} from "@testing-library/react";
import {Controller} from "react-hook-form";
import moment from "moment";

// platform#327: „Zählpunkt abmelden“ with the real calendar: the data release may end from today to the 30th working day
// after it (CM_REV_SP); the last day comes from the backend.
const alert = vi.fn()
vi.mock("@ionic/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ionic/react")>()),
  useIonAlert: () => [alert],
  useIonToast: () => [vi.fn()],
}))
const select = vi.hoisted(() => ({control, name, rules, multiple}: any) =>
  <Controller control={control} name={name} rules={rules} render={({field}) =>
    <input aria-label={name} value={(multiple ? (field.value ?? []).join(",") : field.value) ?? ""}
           onChange={e => field.onChange(multiple ? e.target.value.split(",") : e.target.value)}/>}/>)
vi.mock("../../../components/form/BasicSelect.component", () => ({BasicSelectComponent: select}))
vi.mock("../../../components/form/SelectForm.component", () => ({default: select}))

import "../../../util/I18n";
import {Api} from "../../../service";
import {EegService} from "../../../service/eeg.service";
import {AuthService} from "../../../service/auth.service";
import {Eeg, EdaProcess} from "../../../models/eeg.model";
import {EegParticipant} from "../../../models/members.model";
import {tomorrow} from "../../../components/form/useRegistrationWindow.hook";
import ProcessRevokeMeteringpointComponent from "../../../components/processDetails/ProcessRevokeMeteringpoint.component";
import {flush, stubApi} from "../../test-utils";

const mp = "AT0030000000000000000000000000001"
const eeg = {id: "te100200", communityId: "AT00999900000TC100200000000000001"} as unknown as Eeg
const member = {id: "p1", participantNumber: "7", firstname: "Anna", lastname: "Muster",
  meters: [{meteringPoint: mp, direction: "CONSUMPTION", consentId: "C1"}]} as unknown as EegParticipant
const isDisabled = (e: Element) => e.hasAttribute("disabled") && e.getAttribute("disabled") !== "false"
const inDays = (n: number) => moment().add(n, "days").startOf("day")

const setup = async () => {
  const {container} = render(<ProcessRevokeMeteringpointComponent eeg={eeg} meters={member.meters} participants={[member]}
                                                                  edaProcess={{name: "Zählpunkt abmelden"} as EdaProcess}/>)
  fireEvent.change(screen.getByLabelText("participantId"), {target: {value: "p1"}})
  fireEvent.change(screen.getByLabelText("meteringPoints"), {target: {value: mp}})
  await flush()
  const typeEnd = async (day: moment.Moment) => {
    const input = container.querySelector('ion-input[name="consentEnd"]') as any
    await act(async () => {
      input.value = day.format("DD.MM.YYYY")
      fireEvent(input, new CustomEvent("ionInput", {detail: {value: input.value}}))
    })
    await act(async () => { fireEvent.focusOut(input) })
    await flush()
  }
  const button = () => container.querySelector("ion-button[slot=\"end\"]") as HTMLElement
  return {container, typeEnd, button}
}

beforeEach(() => {
  alert.mockReset()
  stubApi({eegService: new EegService({} as AuthService)})
  vi.spyOn(Api.eegService, "revokeMeteringPoint").mockResolvedValue({} as any)
  vi.spyOn(Api.eegService, "fetchRegistrationWindow").mockResolvedValue({from: tomorrow(), to: inDays(42).toDate()})
})
afterEach(() => vi.restoreAllMocks())

describe("Zählpunkt abmelden: Ende der Datenfreigabe (platform#327)", () => {
  it.each([["today", 0], ["the last day", 42]])("%s can be sent", async (_, days) => {
    const {typeEnd, button} = await setup()
    await typeEnd(inDays(days))
    expect(isDisabled(button())).toBe(false)
    fireEvent.click(button())
    await flush()
    await act(async () => alert.mock.lastCall![0].onDidDismiss({detail: {role: "confirm"}}))
    await flush()
    const end = vi.mocked(Api.eegService.revokeMeteringPoint).mock.lastCall![3]
    expect(moment(end).format("YYYY-MM-DD")).toBe(inDays(days).format("YYYY-MM-DD"))
  })

  it.each([
    ["yesterday", -1, "Frühestens heute."],
    ["the day after the last", 43, `Höchstens 30 Arbeitstage im Voraus, also bis ${inDays(42).format("DD.MM.YYYY")}.`],
  ])("%s typed over a valid day is an error, the earlier day is not sent", async (_, days, message) => {
    const {container, typeEnd, button} = await setup()
    await typeEnd(inDays(5))
    expect(isDisabled(button())).toBe(false)
    await typeEnd(inDays(days))
    expect(container.querySelector(".error-line")?.textContent).toBe(message)
    expect(isDisabled(button())).toBe(true)
  })

  it("today is refused when the form is sent after midnight", async () => {
    const {container, typeEnd, button} = await setup()
    await typeEnd(inDays(0))
    const now = Date.now()
    vi.spyOn(Date, "now").mockReturnValue(now + 24 * 3600 * 1000)
    fireEvent.click(button())
    await flush()
    expect(container.querySelector(".error-line")?.textContent).toBe("Frühestens heute.")
    expect(document.querySelector(".react-datepicker")).toBeNull()  // no calendar over the message
    expect(alert).not.toHaveBeenCalled()
  })

  it("names the first and the last day", async () => {
    const {container} = await setup()
    expect(container.textContent).toContain("frühestens heute, höchstens 30 Arbeitstage im Voraus. "
      + `Letzter möglicher Tag: ${inDays(42).format("DD.MM.YYYY")}.`)
  })

  it("a day chosen before the window has arrived is refused once it is known", async () => {
    let arrive = (_: {from: Date, to: Date}) => {}
    vi.mocked(Api.eegService.fetchRegistrationWindow).mockReturnValue(new Promise(r => { arrive = r }))
    const {container, typeEnd, button} = await setup()
    await typeEnd(inDays(60))
    expect(isDisabled(button())).toBe(false)
    await act(async () => arrive({from: tomorrow(), to: inDays(42).toDate()}))
    expect(isDisabled(button())).toBe(true)
    expect(container.querySelector(".error-line")?.textContent).toContain("Höchstens 30 Arbeitstage")
  })
})
