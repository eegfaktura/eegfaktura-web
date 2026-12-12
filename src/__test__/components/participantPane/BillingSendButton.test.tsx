import {beforeEach, describe, expect, it, vi} from "vitest";
import React from "react";
import {act, fireEvent, screen} from "@testing-library/react";
import {renderWithProviders, stubApi, flush} from "../../test-utils";

const alert = vi.fn()
const toaster = vi.fn()
vi.mock("@ionic/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ionic/react")>()),
  useIonAlert: () => [alert],
  useIonToast: () => [toaster],
}))

import BillingSendButton, {
  documentCount,
  REPORT_HINT,
  sendMailState,
  TEMPLATE_FALLBACK_HINT
} from "../../../components/participantPane/BillingSendButton.component";
import {Api} from "../../../service";
import {useAppSelector} from "../../../store";
import {billingRunSelector, fetchBillingRunById} from "../../../store/billingRun";
import {sendmailRefusal} from "../../../service/eeg.service";
import {BillingRun} from "../../../models/meteringpoint.model";
import {BillingTotals} from "../../../components/participantPane/BillingTotals.functions";
import {reformatDateTimeStamp} from "../../../util/Helper.util";

const run = (extra: Partial<BillingRun> = {}) => ({id: "run-1", runStatus: "DONE", mailStatus: null,
  mailStatusDateTime: null, ...extra} as unknown as BillingRun)
const sum = (count: number) => ({count, net: 0, vat: 0, gross: 0})

const dismiss = (role: string) => act(async () => alert.mock.lastCall![0].onDidDismiss({detail: {role}}))

describe("sendMailState (platform#228 step 3)", () => {
  it("counts every document of the run once", () => {
    expect(documentCount({invoices: sum(30), creditNotes: sum(12), infos: sum(1)} as BillingTotals)).toBe(43)
    expect(documentCount(undefined)).toBeUndefined()
  })

  it("names the number of mails before the send; without loaded documents it says „alle“", () => {
    expect(sendMailState(run(), 1234)).toEqual({disabled: false, label: "SENDEN",
      message: "Jetzt 1.234 Abrechnungsdokumente per E-Mail an die Mitglieder versenden?"})
    expect(sendMailState(run(), undefined).message)
      .toBe("Jetzt alle Abrechnungsdokumente per E-Mail an die Mitglieder versenden?")
  })

  it("is disabled once billing recorded the send (billing refuses every further send), with the send time", () => {
    const sentAt = "2026-10-28T13:05:00.000"
    const state = sendMailState(run({mailStatus: "SENT", mailStatusDateTime: sentAt}), 43)
    expect(state.disabled).toBe(true)
    expect(state.message).toBeUndefined()
    expect(state.label).toBe(`Bereits versendet (${reformatDateTimeStamp(sentAt)})`)
    expect(sendMailState(run({mailStatus: "SENT"}), 43).label).toBe("Bereits versendet")
  })

  it("offers a run again when no mail went out", () => {
    const hint = "Der Mailserver hat beim letzten Versand keine E-Mail bestätigt. Einzelne können trotzdem angekommen sein."
    expect(sendMailState(run({mailStatus: "FAILED"}), 43)).toEqual({disabled: false, label: "Erneut senden", hint,
      message: `${hint} Jetzt 43 Abrechnungsdokumente erneut per E-Mail an die Mitglieder versenden?`})
  })

  it("is disabled while the send runs", () => {
    expect(sendMailState(run({mailStatus: "IN PROGRESS"}), 43)).toEqual({disabled: true, label: "Wird versendet …",
      hint: "Der Versand läuft. Bleibt dieser Stand bestehen, bitte den Support kontaktieren."})
  })
})

describe("BillingSendButton", () => {
  beforeEach(() => {
    alert.mockReset()
    toaster.mockReset()
    stubApi({eegService: {
      billingRunSendmail: vi.fn().mockResolvedValue(true),
      fetchBillingRunById: vi.fn().mockResolvedValue(run({mailStatus: "SENT"})),
    } as unknown as typeof Api.eegService})
  })

  const click = () => {
    renderWithProviders(<BillingSendButton tenant="TE100200" run={run()} documentCount={43}/>)
    fireEvent.click(screen.getByText("SENDEN"))
  }

  it("asks with the number of mails; cancel sends nothing", async () => {
    click()
    expect(alert.mock.lastCall![0].message).toBe("Jetzt 43 Abrechnungsdokumente per E-Mail an die Mitglieder versenden?")
    await dismiss("cancel")
    expect(Api.eegService.billingRunSendmail).not.toHaveBeenCalled()
  })

  it("a sent run offers no send", () => {
    renderWithProviders(<BillingSendButton tenant="TE100200" run={run({mailStatus: "SENT"})} documentCount={43}/>)
    fireEvent.click(screen.getByText("Bereits versendet"))
    expect(alert).not.toHaveBeenCalled()
    expect(Api.eegService.billingRunSendmail).not.toHaveBeenCalled()
  })

  it("a sent or failed run points to the send report under Nachrichten, an unsent one does not (platform#252)", () => {
    const sent = renderWithProviders(<BillingSendButton tenant="TE100200" run={run({mailStatus: "SENT"})} documentCount={43}/>)
    expect(sent.container.textContent).toContain(REPORT_HINT)
    sent.unmount()
    const failed = renderWithProviders(<BillingSendButton tenant="TE100200" run={run({mailStatus: "FAILED"})} documentCount={43}/>)
    expect(failed.container.textContent).toContain(REPORT_HINT)
    failed.unmount()
    const open = renderWithProviders(<BillingSendButton tenant="TE100200" run={run()} documentCount={43}/>)
    expect(open.container.textContent).not.toContain(REPORT_HINT)
  })

  it("confirm sends the run's mails as before and reloads the run", async () => {
    click()
    await dismiss("confirm")
    await flush()
    expect(Api.eegService.billingRunSendmail).toHaveBeenCalledWith("TE100200", "run-1")
    expect(Api.eegService.fetchBillingRunById).toHaveBeenCalledWith("TE100200", "run-1")
    expect(toaster).not.toHaveBeenCalled()
  })

  it("a send that ends FAILED says so, billing answers 200 for it", async () => {
    Api.eegService.fetchBillingRunById = vi.fn().mockResolvedValue(run({mailStatus: "FAILED"}))
    click()
    await dismiss("confirm")
    await flush()
    expect(toaster.mock.lastCall![0].color).toBe("danger")
    expect(toaster.mock.lastCall![0].message).toContain("keine E-Mail bestätigt")
  })

  it("a double click opens one dialog and sends once", async () => {
    click()
    fireEvent.click(screen.getByText("SENDEN"))
    expect(alert).toHaveBeenCalledTimes(1)
    await dismiss("confirm")
    await flush()
    expect(Api.eegService.billingRunSendmail).toHaveBeenCalledTimes(1)
    expect(toaster).not.toHaveBeenCalled()
  })

  it("a refused send says so with billing's reason (web 261030-mm1)", async () => {
    vi.mocked(Api.eegService.billingRunSendmail).mockRejectedValue(new Error(
      "Dieser Abrechnungslauf wird gerade bearbeitet (Export, Mailversand oder Löschen) – bitte danach erneut versuchen."))
    click()
    await dismiss("confirm")
    await flush()
    expect(toaster.mock.lastCall![0].color).toBe("danger")
    expect(toaster.mock.lastCall![0].message).toBe("Der Mailversand ist fehlgeschlagen. (Dieser Abrechnungslauf wird "
      + "gerade bearbeitet (Export, Mailversand oder Löschen) – bitte danach erneut versuchen.)")
    expect(Api.eegService.fetchBillingRunById).toHaveBeenCalled()
  })

  // platform#280: billing sent the default text because the EEG's own text could not be used
  it.each([
    ["SENT", true, true],
    ["SENT", false, false],
    ["SENT", undefined, false],
    ["FAILED", true, false],
    ["IN PROGRESS", true, false],
  ] as [string, boolean | undefined, boolean][])("mailStatus %s, mailTemplateFallback %s: default-text hint %s",
    (mailStatus, mailTemplateFallback, shown) => {
      renderWithProviders(<BillingSendButton tenant="TE100200" run={run({mailStatus, mailTemplateFallback})}
                                             documentCount={43}/>)
      expect(!!screen.queryByText(TEMPLATE_FALLBACK_HINT)).toBe(shown)
    })

  it("the hint names where the text is edited", () => {
    expect(TEMPLATE_FALLBACK_HINT).toContain("„Rechnung / Gutschrift“ unter „E-Mail-Texte“")
  })

  it("shows the default-text hint right after the send, from the reloaded run", async () => {
    Api.eegService.fetchBillingRunById = vi.fn().mockResolvedValue(run({mailStatus: "SENT", mailTemplateFallback: true}))
    // the member list passes the run of the store, which the reload after the send replaces
    const FromStore = () => {
      const stored = useAppSelector(billingRunSelector)
      return stored ? <BillingSendButton tenant="TE100200" run={stored} documentCount={43}/> : null
    }
    const {store} = renderWithProviders(<FromStore/>)
    act(() => { store.dispatch(fetchBillingRunById.fulfilled({billingRun: run()}, "req", {tenant: "TE100200", billingRunId: "run-1"})) })
    expect(screen.queryByText(TEMPLATE_FALLBACK_HINT)).toBeNull()
    fireEvent.click(screen.getByText("SENDEN"))
    await dismiss("confirm")
    await flush()
    expect(screen.getByText(TEMPLATE_FALLBACK_HINT)).toBeInTheDocument()
  })
})

describe("sendmailRefusal", () => {
  it("billing's plain-text refusal (500) is the error", async () => {
    const text = "Mailversand fuer 2026-09 (run-1) nicht moeglich. Status = SENT"
    await expect(sendmailRefusal(new Response(text, {status: 500}))).rejects.toThrow(text)
  })

  it("an HTML page or a long text gives the generic message (left to handleErrors)", async () => {
    const html = new Response("<html><body>Bad Gateway</body></html>", {status: 500})
    expect(await sendmailRefusal(html)).toBe(html)
    const long = new Response("x".repeat(301), {status: 500})
    expect(await sendmailRefusal(long)).toBe(long)
  })

  it("leaves JSON errors and other answers to handleErrors", async () => {
    const json = new Response(JSON.stringify({httpStatus: 500}), {status: 500})
    expect(await sendmailRefusal(json)).toBe(json)
    const busy = new Response(JSON.stringify({error: "busy"}), {status: 409})
    expect(await sendmailRefusal(busy)).toBe(busy)
    const ok = new Response("protocol", {status: 200})
    expect(await sendmailRefusal(ok)).toBe(ok)
  })
})
