import {afterEach, describe, expect, it, vi} from "vitest";
import {renderWithProviders, stubApi, flush} from "../test-utils";

vi.mock("../../store/hook/Eeg.provider", () => ({useTenant: () => ({tenant: "TE100100"})}))

import NotificationPage from "../../pages/Notification.page";
import {Api} from "../../service";

const mailNotification = {
  id: 1, date: "2026-11-01T10:00:00", type: "NOTIFICATION", process: "EDA_PROCESS",
  message: {type: "ZUSTIMMUNG_ECON", meteringPoint: "AT0030000000000000000000000111111"},
}
const report = (extra: object = {}) => ({
  billingRunId: "run-1", clearingPeriodType: "MONTHLY", clearingPeriodIdentifier: "2026-10", mailStatus: "SENT",
  sentAt: "2026-11-10T14:05:12", domainCheck: "CHECKED", documents: 12, handedOver: 11, notSent: 1,
  problems: [{participantNumber: "88", name: "Franz Huber", email: "franz.huber@", outcome: "INVALID_ADDRESS"}], ...extra,
})

const stub = (reports: () => Promise<object[]>) => stubApi({eegService: {
  getNotifications: vi.fn().mockImplementation(async () => [JSON.parse(JSON.stringify(mailNotification))]),
  fetchMailReports: vi.fn().mockImplementation(reports),
} as unknown as typeof Api.eegService})

describe("Messages page: send report of the billing (platform#252 stage 1)", () => {
  afterEach(() => vi.restoreAllMocks())

  it("shows the report between the backend notifications, newest first", async () => {
    stub(async () => [report()])
    const page = renderWithProviders(<NotificationPage/>)
    await flush()
    const text = page.container.textContent ?? ""
    expect(text).toContain("Versandbericht Abrechnung 2026-10")
    expect(text).toContain("Belege 12 · an den Mailserver übergeben 11 · nicht versendet 1")
    expect(text).toContain("Nicht versendet (1)")
    expect(text).toContain("88 Franz Huber, franz.huber@ – Adresse fehlt oder ungültig")
    expect(text).toContain("Zustellstatus nicht verfügbar. An den Mailserver übergeben: 11.")
    expect(text).toContain("Zählpunkte")  // the backend notification is still there
    expect(text.indexOf("Versandbericht Abrechnung")).toBeLessThan(text.indexOf("Zählpunkte"))
  })

  it("says that all mails were handed over when there are no problems", async () => {
    stub(async () => [report({notSent: 0, handedOver: 12, problems: []})])
    const page = renderWithProviders(<NotificationPage/>)
    await flush()
    expect(page.container.textContent).toContain("Alle Mails wurden an den Mailserver übergeben.")
    expect(page.container.textContent).not.toContain("Nicht versendet (")
  })

  it("lists at most 20 problems and names the rest", async () => {
    const problems = Array.from({length: 25}, (_, i) =>
      ({participantNumber: `${100 + i}`, name: `Mitglied ${i}`, email: `m${i}@`, outcome: "INVALID_ADDRESS"}))
    stub(async () => [report({notSent: 25, problems})])
    const page = renderWithProviders(<NotificationPage/>)
    await flush()
    const text = page.container.textContent ?? ""
    expect(text).toContain("Nicht versendet (25)")
    expect(text).toContain("119 Mitglied 19")
    expect(text).not.toContain("120 Mitglied 20")
    expect(text).toContain("… und 5 weitere")
  })

  it("keeps the backend notifications when billing fails, and reports the error once", async () => {
    stub(() => Promise.reject(new Error("Bad Gateway")))
    const page = renderWithProviders(<NotificationPage/>)
    await flush()
    expect(page.container.textContent).toContain("Zählpunkte")
    expect(page.container.textContent).not.toContain("Versandbericht Abrechnung")
    expect((page.store.getState() as any).eeg.error.message)
      .toBe("Der Versandbericht konnte nicht geladen werden. (Bad Gateway)")
  })
})
