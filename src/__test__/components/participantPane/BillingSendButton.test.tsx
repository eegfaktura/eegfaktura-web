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
  reportLabel,
  sendMailState,
  TEMPLATE_FALLBACK_HINT
} from "../../../components/participantPane/BillingSendButton.component";
import {Api} from "../../../service";
import {useAppSelector} from "../../../store";
import {billingRunSelector, fetchBillingRunById} from "../../../store/billingRun";
import {sendmailRefusal} from "../../../service/eeg.service";
import {MailReport} from "../../../models/eeg.model";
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
      fetchMailReport: vi.fn().mockResolvedValue(undefined),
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

  // platform#309: the send button becomes the report button
  describe("send report", () => {
    const report = (extra: Partial<MailReport> = {}) => ({billingRunId: "run-1", clearingPeriodType: "MONTHLY",
      clearingPeriodIdentifier: "2026-10", mailStatus: "SENT", sentAt: "2026-12-12T09:21:00", domainCheck: "CHECKED",
      documents: 12, handedOver: 12, notSent: 0, problems: [], ...extra} as MailReport)
    const sentAt = "2026-12-12T09:21:00"
    const sent = (extra: Partial<BillingRun> = {}) => run({mailStatus: "SENT", mailStatusDateTime: sentAt, ...extra})
    const show = (r: BillingRun, rep?: MailReport | Error) => {
      const fetch = Api.eegService.fetchMailReport as ReturnType<typeof vi.fn>
      if (rep instanceof Error) fetch.mockRejectedValue(rep); else fetch.mockResolvedValue(rep)
      return renderWithProviders(<BillingSendButton tenant="TE100200" run={r} documentCount={43}/>)
    }

    it("a sent run with a report offers the report instead of the disabled button", async () => {
      show(sent(), report())
      await flush()
      expect(Api.eegService.fetchMailReport).toHaveBeenCalledWith("TE100200", "run-1")
      const button = screen.getByText(`Versandbericht (${reformatDateTimeStamp(sentAt)})`).closest("ion-button")!
      expect(button).not.toHaveAttribute("disabled")
      expect(button).not.toHaveAttribute("color", "danger")
      expect(screen.queryByText(/Bereits versendet/)).toBeNull()
      expect(screen.queryByText(/findest du unter Nachrichten/)).toBeNull()
    })

    it("problems show their number on the button, in red", async () => {
      show(sent(), report({notSent: 1234}))
      await flush()
      expect(screen.getByText("Versandbericht · 1.234 nicht versendet").closest("ion-button"))
        .toHaveAttribute("color", "danger")
    })

    it("the label without a send time is just „Versandbericht“", () => {
      expect(reportLabel(run({mailStatus: "SENT"}), report())).toBe("Versandbericht")
      expect(reportLabel(sent(), report())).toBe(`Versandbericht (${reformatDateTimeStamp(sentAt)})`)
    })

    it("a click opens the report with the Nachrichten component, with a close button", async () => {
      show(sent(), report({notSent: 1, problems: [{participantNumber: "88", name: "Franz Huber",
        email: "franz.huber@", outcome: "INVALID_ADDRESS"}] as MailReport["problems"]}))
      await flush()
      expect(screen.queryByText(/Franz Huber/)).toBeNull()
      fireEvent.click(screen.getByText(/Versandbericht · 1 nicht versendet/))
      await flush()
      expect(screen.getByText(/Belege 12/)).toBeInTheDocument()
      expect(screen.getByText(/Franz Huber/)).toBeInTheDocument()
      expect((document.querySelector("ion-modal") as HTMLIonModalElement).isOpen).toBe(true)
      // closing needs Ionic's overlay runtime, which jsdom does not have: only the close button is checked
      expect(screen.getByText("Schließen")).toBeInTheDocument()
    })

    it.each([
      ["has no report (404)", undefined],
      ["cannot be read", new Error("boom")],
    ] as [string, MailReport | Error | undefined][])("a sent run that %s keeps the grey disabled button, without a toast",
      async (_, answer) => {
        show(sent(), answer)
        await flush()
        const button = screen.getByText(`Bereits versendet (${reformatDateTimeStamp(sentAt)})`).closest("ion-button")!
        expect(button).toHaveAttribute("disabled")
        expect(screen.queryByText(/Versandbericht/)).toBeNull()
        expect(toaster).not.toHaveBeenCalled()
      })

    it("a failed run keeps „Erneut senden“ and the hint; the report is a small icon button in the row", async () => {
      show(run({mailStatus: "FAILED", mailStatusDateTime: sentAt}), report({mailStatus: "FAILED", handedOver: 0, notSent: 12}))
      await flush()
      expect(screen.getByText("Erneut senden")).toBeInTheDocument()
      expect(screen.getByText(/keine E-Mail bestätigt/)).toBeInTheDocument()
      // Ionic moves aria-label into the shadow button once hydrated; the title stays on the host
      const icon = document.querySelector('ion-button[title="Versandbericht"]')!
      fireEvent.click(icon)
      await flush()
      expect(screen.getByText(/Belege 12/)).toBeInTheDocument()
    })

    it("a failed run without a report has no icon button", async () => {
      show(run({mailStatus: "FAILED"}), undefined)
      await flush()
      expect(screen.getByText("Erneut senden")).toBeInTheDocument()
      expect(document.querySelector('ion-button[title="Versandbericht"]')).toBeNull()
    })

    it("opening the window reads the report again and shows the current state", async () => {
      show(sent(), report())
      await flush()
      ;(Api.eegService.fetchMailReport as ReturnType<typeof vi.fn>).mockResolvedValue(report({handedOver: 12, documents: 77}))
      fireEvent.click(screen.getByText(/^Versandbericht/))
      await flush()
      expect(Api.eegService.fetchMailReport).toHaveBeenCalledTimes(2)
      expect(screen.getByText(/Belege 77/)).toBeInTheDocument()
    })

    it("an unsent run and a run in progress read no report", async () => {
      show(run(), report())
      show(run({mailStatus: "IN PROGRESS"}), report())
      await flush()
      expect(Api.eegService.fetchMailReport).not.toHaveBeenCalled()
      expect(screen.queryByText(/Versandbericht/)).toBeNull()
    })

    it("reads the report again after a send (mailStatusDateTime changes)", async () => {
      const first = renderWithProviders(<BillingSendButton tenant="TE100200" run={sent()} documentCount={43}/>)
      await flush()
      expect(Api.eegService.fetchMailReport).toHaveBeenCalledTimes(1)
      first.rerender(<BillingSendButton tenant="TE100200" run={sent({mailStatusDateTime: "2026-12-12T10:00:00"})} documentCount={43}/>)
      await flush()
      expect(Api.eegService.fetchMailReport).toHaveBeenCalledTimes(2)
    })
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
