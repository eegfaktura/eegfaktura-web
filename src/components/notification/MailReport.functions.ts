import {count} from "./EnergyRequestSummary.functions";
import {MailProblem, MailReport, NotificationEntry} from "../../models/eeg.model";

export const MAIL_REPORT_PROCESS = "BILLING_MAIL_REPORT"

const REASONS: Record<string, string> = {
  INVALID_ADDRESS: "Adresse fehlt oder ungültig",
  NO_MAIL_DOMAIN: "Domain nimmt keine Mails an – Tippfehler?",
  FAILED: "Übergabe an den Mailserver fehlgeschlagen",
}

export const reportTitle = (r: MailReport) => r.mailStatus === "IN PROGRESS"
  ? `Versand Abrechnung ${r.clearingPeriodIdentifier} läuft …`
  : `Versandbericht Abrechnung ${r.clearingPeriodIdentifier}`

export const reportCounts = (r: MailReport) =>
  `Belege ${count(r.documents)} · an den Mailserver übergeben ${count(r.handedOver)} · nicht versendet ${count(r.notSent)}`

export const notSentProblems = (r: MailReport) => (r.problems ?? []).filter(p => p.outcome !== "HANDED_OVER")

// handed over, but billing has a remark (e.g. one of several addresses of the member was refused)
export const partialProblems = (r: MailReport) =>
  (r.problems ?? []).filter(p => p.outcome === "HANDED_OVER" && !!p.detail)

// a list shows at most this many entries, the rest as "… und N weitere"
export const MAX_LISTED = 20
export const moreLine = (total: number) => total > MAX_LISTED ? `… und ${count(total - MAX_LISTED)} weitere` : undefined

export const hasMailProblems = (r: MailReport) => notSentProblems(r).length > 0 || partialProblems(r).length > 0

// billing's detail may end with the refused addresses in brackets: drop them only when they are exactly the
// addresses the line shows (";"-separated); with mixed addresses the bracket says which one was refused
const withoutShownAddress = (detail: string, email?: string) => {
  const m = /^(.*\S)\s*\(([^()]*)\)$/.exec(detail)
  if (!m || !email) return detail
  const shown = new Set(m[2].split(",").map(a => a.trim()))
  const parts = new Set(email.split(";").map(a => a.trim()).filter(a => !!a))
  return shown.size === parts.size && [...parts].every(a => shown.has(a)) ? m[1] : detail
}

// "Mitgliedsnr Name, Adresse – Grund"
export const problemLine = (p: MailProblem) => {
  const who = [p.participantNumber, p.name].filter(x => !!x).join(" ")
  const head = [who, p.email].filter(x => !!x).join(", ")
  const reason = p.outcome === "HANDED_OVER" ? undefined : (REASONS[p.outcome] ?? p.outcome)
  // billing's detail already carries the reason (and the refused addresses): it replaces web's reason
  const why = p.detail ? withoutShownAddress(p.detail, p.email) : reason
  return why ? `${head} – ${why}` : head
}

// the outgoing mail server sends throttled; when a mail really leaves is stage 2 of platform#252
export const DELAY_NOTE =
  " Die Mails werden gedrosselt verschickt: Bei großen Abrechnungen erreichen die letzten Mails die Mitglieder erst einige Stunden nach dem Versand."

export const reportNotes = (r: MailReport) =>
  `Zustellstatus nicht verfügbar. An den Mailserver übergeben: ${count(r.handedOver)}.`
  + (r.domainCheck === "UNAVAILABLE" ? " Domain-Prüfung nicht oder nur teilweise möglich." : "")
  + DELAY_NOTE

export const ALL_HANDED_OVER = "Alle Mails wurden an den Mailserver übergeben."

// the status line under the title: only a finished send without problems says that all mails were handed over
// FAILED, or a finished run where documents have no outcome (billing ends an aborted run SENT once one mail went out)
const isAborted = (r: MailReport) =>
  r.mailStatus === "FAILED" || (r.mailStatus !== "IN PROGRESS" && r.handedOver + r.notSent < r.documents)

export const reportStatusLine = (r: MailReport): string | undefined => {
  if (r.mailStatus === "IN PROGRESS")
    return `Der Versand läuft: bisher ${count(r.handedOver)} von ${count(r.documents)} Mails an den Mailserver übergeben.`
  if (isAborted(r))
    return `Der Versand ist fehlgeschlagen oder wurde abgebrochen: ${count(r.handedOver)} von ${count(r.documents)} Mails wurden an den Mailserver übergeben.`
  return r.handedOver === r.documents && !hasMailProblems(r) ? ALL_HANDED_OVER : undefined
}

// billing's sentAt is LocalDateTime.now() of a UTC container: a wall clock without offset, read as UTC
// (same rule as reformatDateTimeStamp)
export const reportDate = (r: MailReport, now = new Date()) =>
  r.sentAt ? new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(r.sentAt) ? r.sentAt : r.sentAt + "Z") : now

export const mailReportEntry = (r: MailReport, now = new Date()): NotificationEntry => ({
  type: hasMailProblems(r) || isAborted(r) ? "ERROR" : "MESSAGE",
  process: MAIL_REPORT_PROCESS,
  date: reportDate(r, now),
  notification: r,
  key: `mailreport-${r.billingRunId}`,
})

// backend notifications and send reports in one list, newest first (entries of the same time keep their order)
export const mergeEntries = (backend: NotificationEntry[], reports: MailReport[], now = new Date()): NotificationEntry[] =>
  [...backend, ...reports.map(r => mailReportEntry(r, now))]
    .map((e, i) => ({e, i, t: new Date(e.date).getTime()}))
    .sort((a, b) => (b.t - a.t) || (a.i - b.i))
    .map(x => x.e)

export const hasRunningReport = (reports: MailReport[]) => reports.some(r => r.mailStatus === "IN PROGRESS")
