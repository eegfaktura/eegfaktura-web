import {describe, expect, it} from "vitest";
import {
  ALL_HANDED_OVER,
  hasMailProblems,
  hasRunningReport,
  mergeEntries,
  moreLine,
  reportDate,
  notSentProblems,
  partialProblems,
  problemLine,
  reportCounts,
  reportNotes,
  reportStatusLine,
  DELAY_NOTE,
  reportTitle
} from "../../../components/notification/MailReport.functions";
import {MailReport} from "../../../models/eeg.model";

const report = (extra: Partial<MailReport> = {}): MailReport => ({
  billingRunId: "run-1", clearingPeriodType: "MONTHLY", clearingPeriodIdentifier: "2026-10", mailStatus: "SENT",
  sentAt: "2026-11-10T14:05:12", domainCheck: "CHECKED", documents: 12, handedOver: 11, notSent: 1, problems: [], ...extra,
})

const backend = (id: number, date: string) => ({type: "NOTIFICATION", process: "EDA_PROCESS", date: new Date(date), notification: {id}})

describe("mail report text (platform#252 stage 1)", () => {
  it("titles a finished run with its period and a running one as running", () => {
    expect(reportTitle(report())).toBe("Versandbericht Abrechnung 2026-10")
    expect(reportTitle(report({mailStatus: "IN PROGRESS"}))).toBe("Versand Abrechnung 2026-10 läuft …")
  })

  it("builds the number line", () => {
    expect(reportCounts(report())).toBe("Belege 12 · an den Mailserver übergeben 11 · nicht versendet 1")
    expect(reportCounts(report({documents: 2380, handedOver: 2380, notSent: 0})))
      .toBe("Belege 2.380 · an den Mailserver übergeben 2.380 · nicht versendet 0")
  })

  it("splits the problems into not sent and partly sent", () => {
    const r = report({problems: [
      {participantNumber: "88", name: "Franz Huber", email: "franz.huber@", outcome: "INVALID_ADDRESS"},
      {participantNumber: "64", name: "Lisa Hofer", email: "lisa@gmx.att", outcome: "NO_MAIL_DOMAIN",
        detail: "Domain nimmt keine Mails an - Tippfehler? (lisa@gmx.att)"},
      {participantNumber: "7", name: "Eva Beispiel", email: "eva@beispiel.at", outcome: "FAILED",
        detail: "Übergabe an den Mailserver fehlgeschlagen"},
      {participantNumber: "9", name: "Karl Gruber", email: "k@beispiel.at", outcome: "HANDED_OVER", detail: "nicht versendet an: k2@beispiel.at"},
      {participantNumber: "10", name: "Ohne Detail", email: "o@beispiel.at", outcome: "HANDED_OVER"},
    ]})
    expect(notSentProblems(r).map(problemLine)).toEqual([
      "88 Franz Huber, franz.huber@ – Adresse fehlt oder ungültig",
      "64 Lisa Hofer, lisa@gmx.att – Domain nimmt keine Mails an - Tippfehler?",
      "7 Eva Beispiel, eva@beispiel.at – Übergabe an den Mailserver fehlgeschlagen",
    ])
    expect(partialProblems(r).map(problemLine)).toEqual(["9 Karl Gruber, k@beispiel.at – nicht versendet an: k2@beispiel.at"])
    expect(hasMailProblems(r)).toBe(true)
  })

  it("shows billing's detail instead of web's reason, and web's reason without a detail", () => {
    expect(problemLine({participantNumber: "1", name: "A", email: "a@b.at", outcome: "INVALID_ADDRESS", detail: "Keine gültige Empfängeradresse"}))
      .toBe("1 A, a@b.at – Keine gültige Empfängeradresse")
    expect(problemLine({participantNumber: "1", name: "A", email: "a@b.at", outcome: "NO_MAIL_DOMAIN"}))
      .toBe("1 A, a@b.at – Domain nimmt keine Mails an – Tippfehler?")
  })

  it("shows the address once: billing's bracket part is dropped when it only repeats the shown address", () => {
    const line = (email: string, detail: string) =>
      problemLine({participantNumber: "64", name: "Lisa", email, outcome: "NO_MAIL_DOMAIN", detail})
    expect(line("lisa@gmx.att", "Domain nimmt keine Mails an - Tippfehler? (lisa@gmx.att)"))
      .toBe("64 Lisa, lisa@gmx.att – Domain nimmt keine Mails an - Tippfehler?")
    expect(line("lisa@gmx.att;l2@gmx.att", "Domain nimmt keine Mails an - Tippfehler? (lisa@gmx.att, l2@gmx.att)"))
      .toBe("64 Lisa, lisa@gmx.att;l2@gmx.att – Domain nimmt keine Mails an - Tippfehler?")
    // mixed addresses (an invalid part besides the refused one): the bracket says which one was refused
    expect(line("franz.huber@;lisa@gmx.att", "Domain nimmt keine Mails an - Tippfehler? (lisa@gmx.att)"))
      .toBe("64 Lisa, franz.huber@;lisa@gmx.att – Domain nimmt keine Mails an - Tippfehler? (lisa@gmx.att)")
    // an address the line does not show stays
    expect(line("lisa@gmx.at", "Domain nimmt keine Mails an - Tippfehler? (lisa@gmx.att)"))
      .toBe("64 Lisa, lisa@gmx.at – Domain nimmt keine Mails an - Tippfehler? (lisa@gmx.att)")
    expect(problemLine({participantNumber: "9", name: "K", email: "k@b.at", outcome: "HANDED_OVER",
      detail: "nicht versendet an: X (ungültig), Y (Domain nimmt keine Mails an)"}))
      .toBe("9 K, k@b.at – nicht versendet an: X (ungültig), Y (Domain nimmt keine Mails an)")
  })

  it("lists at most 20 entries and names the rest", () => {
    expect(moreLine(20)).toBeUndefined()
    expect(moreLine(21)).toBe("… und 1 weitere")
    expect(moreLine(1250)).toBe("… und 1.230 weitere")
  })

  it("leaves out a missing address", () => {
    expect(problemLine({participantNumber: "93", name: "Anna Berger", outcome: "INVALID_ADDRESS"}))
      .toBe("93 Anna Berger – Adresse fehlt oder ungültig")
  })

  it("has no problems without entries", () => {
    expect(hasMailProblems(report())).toBe(false)
    expect(hasMailProblems(report({problems: undefined as unknown as []}))).toBe(false)
    expect(ALL_HANDED_OVER).toBe("Alle Mails wurden an den Mailserver übergeben.")
  })

  it("says that all mails were handed over only for a finished send without problems", () => {
    expect(reportStatusLine(report({documents: 12, handedOver: 12, notSent: 0}))).toBe(ALL_HANDED_OVER)
    expect(reportStatusLine(report({documents: 12, handedOver: 11, notSent: 1}))).toBeUndefined()
    expect(reportStatusLine(report({documents: 12, handedOver: 12, problems: [{participantNumber: "1", name: "A", outcome: "FAILED"}]})))
      .toBeUndefined()
  })

  it("shows a running send as running, with the counts so far", () => {
    const r = report({mailStatus: "IN PROGRESS", documents: 2380, handedOver: 1000, notSent: 0, sentAt: undefined})
    expect(reportStatusLine(r)).toBe("Der Versand läuft: bisher 1.000 von 2.380 Mails an den Mailserver übergeben.")
    expect(mergeEntries([], [r])[0].type).toBe("MESSAGE")
  })

  it("shows a failed send without problems as failed and as error", () => {
    const r = report({mailStatus: "FAILED", documents: 12, handedOver: 12, notSent: 0, problems: []})
    expect(reportStatusLine(r)).toBe(
      "Der Versand ist fehlgeschlagen oder wurde abgebrochen: 12 von 12 Mails wurden an den Mailserver übergeben.")
    expect(mergeEntries([], [r])[0].type).toBe("ERROR")
  })

  it("shows a run that billing ended SENT after an abort as aborted, when documents have no outcome", () => {
    const r = report({mailStatus: "SENT", documents: 12, handedOver: 5, notSent: 0, problems: []})
    expect(reportStatusLine(r)).toContain("5 von 12 Mails")
    expect(mergeEntries([], [r])[0].type).toBe("ERROR")
  })

  it("says that no delivery status exists, and when the domain check was not possible", () => {
    expect(reportNotes(report())).toBe("Zustellstatus nicht verfügbar. An den Mailserver übergeben: 11." + DELAY_NOTE)
    expect(reportNotes(report({domainCheck: "OFF"}))).toBe("Zustellstatus nicht verfügbar. An den Mailserver übergeben: 11." + DELAY_NOTE)
    expect(reportNotes(report({domainCheck: "UNAVAILABLE"})))
      .toBe("Zustellstatus nicht verfügbar. An den Mailserver übergeben: 11. Domain-Prüfung nicht oder nur teilweise möglich." + DELAY_NOTE)
  })
})

describe("merge of backend notifications and mail reports", () => {
  it("sorts by date, newest first", () => {
    const merged = mergeEntries(
      [backend(1, "2026-11-12T10:00:00Z"), backend(2, "2026-11-01T10:00:00Z")],
      [report({billingRunId: "a", sentAt: "2026-11-10T14:05:12"})])
    expect(merged.map(e => e.key ?? (e.notification as {id: number}).id)).toEqual([1, "mailreport-a", 2])
  })

  it("reads billing's sentAt without offset as UTC, so it lands between backend entries by its real time", () => {
    expect(reportDate(report({sentAt: "2026-11-10T14:05:12"})).toISOString()).toBe("2026-11-10T14:05:12.000Z")
    expect(reportDate(report({sentAt: "2026-11-10T14:05:12.345"})).toISOString()).toBe("2026-11-10T14:05:12.345Z")
    expect(reportDate(report({sentAt: "2026-11-10T14:05:12+01:00"})).toISOString()).toBe("2026-11-10T13:05:12.000Z")
    // 14:05 UTC is after a backend entry of 13:30Z, read as local time (UTC+1) it would be before it
    const merged = mergeEntries([backend(1, "2026-11-10T13:30:00Z")], [report({billingRunId: "a", sentAt: "2026-11-10T14:05:12"})])
    expect(merged.map(e => e.key ?? (e.notification as {id: number}).id)).toEqual(["mailreport-a", 1])
  })

  it("takes the date of backend entries that arrive as text", () => {
    const merged = mergeEntries([{...backend(1, "2026-11-01T10:00:00Z"), date: "2026-11-12T10:00:00Z" as unknown as Date}],
      [report({sentAt: "2026-11-10T14:05:12"})])
    expect(merged[0].process).toBe("EDA_PROCESS")
  })

  it("keeps the order of equal dates and puts a running report without time on top", () => {
    const now = new Date("2026-12-01T00:00:00")
    const merged = mergeEntries([backend(1, "2026-11-01T10:00:00Z"), backend(2, "2026-11-01T10:00:00Z")],
      [report({billingRunId: "run", mailStatus: "IN PROGRESS", sentAt: undefined})], now)
    expect(merged.map(e => e.key ?? (e.notification as {id: number}).id)).toEqual(["mailreport-run", 1, 2])
  })

  it("types the entry by its problems: green without, red with", () => {
    const ok = mergeEntries([], [report()])[0]
    const bad = mergeEntries([], [report({problems: [{participantNumber: "1", name: "A", outcome: "FAILED"}]})])[0]
    expect([ok.process, ok.type, bad.type]).toEqual(["BILLING_MAIL_REPORT", "MESSAGE", "ERROR"])
  })

  it("knows a running report", () => {
    expect(hasRunningReport([report(), report({mailStatus: "IN PROGRESS"})])).toBe(true)
    expect(hasRunningReport([report()])).toBe(false)
  })
})
