import {EegNotification} from "../models/eeg.model";
import {ReactNode} from "react";
import EnergyRequestSummaryComponent from "../components/notification/EnergyRequestSummary.component";
import {DATA_DELAY_HINT, EnergyRequestSummary} from "../components/notification/EnergyRequestSummary.functions";
import {PARTFACT_WINDOW_TEXT} from "./PartFactWindow.util";
import MailReportComponent from "../components/notification/MailReport.component";
import {MAIL_REPORT_PROCESS} from "../components/notification/MailReport.functions";
import {MailReport} from "../models/eeg.model";


export function buildNotificationText(type: string, process: string, notification: object): ReactNode {

  switch (process) {
    case "EDA_PROCESS": {
      const n = notification as EegNotification
      switch (n.message.type) {
        case 'ZUSTIMMUNG_ECON':
        case 'ZUSTIMMUNG_ECOF':
          if (CONSENT_MISSING_REASONS.some(r => n.message.responseCode.includes(r))) {
            // one message for several metering points can hold both answers
            if (n.message.responseCode.includes(CONSENT_GRANTED)) {
              return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> kamen unterschiedliche Antworten zur
                Datenfreigabe.{reasonSuffix(n.message.responseCode)}</p>
            }
            return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die Datenfreigabe <strong><u>nicht
              bestätigt</u></strong>.{reasonSuffix(n.message.responseCode)}</p>
          }
          return (<p>Die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurden vom <strong><u>Mitglied
              erfolgreich bestätigt.</u></strong></p>
          )
        case 'ANFORDERUNG_ECON':
          return <p>Die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurden für die <strong><u>Online-Registrierung</u></strong> angefordert.</p>
        case 'ANFORDERUNG_ECOF':
          return <p>Die <strong><u>Anmeldung</u></strong> der Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde angefordert.</p>
        case 'ANFORDERUNG_PT':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurden <strong><u>Energiedaten
            angefordert.</u></strong></p>
        case 'ANTWORT_ECON':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die <strong><u>Online-Registrierung</u></strong> gestartet.{answerHint(n.message.responseCode)}</p>
        case 'ANTWORT_ECOF':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die <strong><u>Anmeldung</u></strong> gestartet.{answerHint(n.message.responseCode)}</p>
        case 'ANTWORT_PT':
          return <p>Die <strong><u>ENERGIEDATENANFRAGE</u></strong> für die
            Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde
            angenommen.<br/><small>{DATA_DELAY_HINT}</small></p>
        case 'ABLEHNUNG_ECON':
          if (isAlreadyAssigned(n.message.responseCode)) return alreadyAssignedText(n.message.meteringPoint)
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die <strong><u>Online-Registrierung</u></strong> abgelehnt. ({n.message.responseCode})</p>
        case 'ABLEHNUNG_ECOF':
          if (isAlreadyAssigned(n.message.responseCode)) return alreadyAssignedText(n.message.meteringPoint)
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die <strong><u>Anmeldung</u></strong> abgelehnt.{reasonSuffix(n.message.responseCode)}</p>
        case 'ABBRUCH_ECON':
        case 'ABBRUCH_ECOF':
          return <p>Die <strong><u>Anmeldung</u></strong> der Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde <strong><u>abgebrochen</u></strong>.{reasonSuffix(n.message.responseCode)}</p>
        case 'ABSCHLUSS_ECON':
        case 'ABSCHLUSS_ECOF':
          return <p>Die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurden vom Netzbetreiber in <strong><u>deine
            EEG aufgenommen.</u></strong></p>
        case 'ZUSAMMENFASSUNG_PT':
          return <EnergyRequestSummaryComponent summary={n.message.properties as EnergyRequestSummary}/>
        case 'ABLEHNUNG_PT':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die ENERGIEDATENANFRAGE
            abgelehnt. ({n.message.responseCode})</p>
        case 'AUFHEBUNG_CCMS':
          // the community's own request: the metering point stays active until the grid operator answers
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die <strong>AUFHEBUNG der
            DATENFREIGABE</strong> beim Netzbetreiber angefordert.</p>
        case 'AUFHEBUNG_CCMC':
        case 'AUFHEBUNG_CCMI':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die DATENFREIGABE aufgehoben.
            ({n.message.responseCode})</p>
        case 'ANTWORT_CCMS':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die Anfrage auf <strong>AUFHEBUNG
            der DATENFREIGABE</strong> bestätigt.</p>
        case 'ABLEHNUNG_CCMS':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurde die Anfrage auf <strong>AUFHEBUNG
            der DATENFREIGABE</strong> abgelehnt{reasonSuffix(n.message.responseCode)}.</p>
        case 'ABLEHNUNG_CPF':
          return buildPartFactRejectionText(n.message.meteringPoint, n.message.responseCode)
        case 'ANFORDERUNG_CPF':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurden <strong><u>Änderungen des
            Teilnahmefaktors
            angefordert.</u></strong></p>
        case 'ANTWORT_CPF':
          return <p>Für die Zählpunkte <strong>{n.message.meteringPoint}</strong> wurden <strong><u>die Änderungen des
            Teilnahmefaktors
            angenommen.</u></strong></p>
        case 'Mail': {
          // Notices about the community's customised mails (E_MAIL_TEMPLATE: default sent instead,
          // I_MAIL_TEMPLATE_DEFAULT: new default available) carry a complete text; the mail was sent.
          // W_MAIL_UNCONFIRMED: the mail server did not answer in time, the mail was most likely sent.
          // Other entries are failed mails (z. B. ungültige Empfänger-Adresse). A notification may hold several kinds.
          const all = n.message.logMessages ?? []
          const isTemplateNotice = (m: { message_code: string }) => (m.message_code ?? "").includes("_MAIL_TEMPLATE")
          const isUnconfirmed = (m: { message_code: string }) => m.message_code === "W_MAIL_UNCONFIRMED"
          const notices = all.filter(isTemplateNotice)
          const unconfirmed = all.filter(isUnconfirmed)
          const failures = all.filter(m => !isTemplateNotice(m) && !isUnconfirmed(m))
          return <>
            {notices.length > 0 &&
              <p><strong><u>E-Mail-Texte:</u></strong> {notices.map(m => m.message).join(" ")}</p>}
            {unconfirmed.length > 0 &&
              <p><strong><u>Mailversand nicht bestätigt:</u></strong> {
                unconfirmed.map(m => `${m.metering_point} — ${m.message}`).join("; ")
              }</p>}
            {(failures.length > 0 || (notices.length === 0 && unconfirmed.length === 0)) &&
              <p><strong><u>Mailversand fehlgeschlagen:</u></strong> {
                failures.map(m => `${m.metering_point} — ${m.message}`).join("; ")
              }</p>}
          </>
        }
      }
      break
    }
    case MAIL_REPORT_PROCESS:
      return <MailReportComponent report={notification as MailReport}/>
    case "EXCEL_IMPORT": {
      const n = notification as EegNotification
      const hints = n.message?.logMessages ?? []
      if (hints.length > 0) {
        return (<p>Excel Stammdaten importiert — <strong>Hinweise:</strong> {
          hints.map(m => `${m.metering_point}: ${m.message}`).join("; ")
        }</p>)
      }
      return (<p>Excel Stammdaten importiert </p>)
    }
  }
  return ""
}

// the backend's texts of code 172 and 173: the member did not give the data release
const CONSENT_MISSING_REASONS = ["Kunde hat Datenfreigabe abgelehnt", "Kunde hat auf Datenfreigabe nicht reagiert"]

const CONSENT_GRANTED = "Zustimmung erteilt"

// ANTWORT: the grid operator's hint besides the receipt (code 182/183: no smart meter yet, allocation above 100 %)
const answerHint = (responseCode: string | string[]) =>
  String(responseCode) === "Meldung erhalten" ? "" : reasonSuffix(responseCode)

// Code 156 (already assigned): the backend sets the metering point ACTIVE and stores "0" as the code of the rejection
const isAlreadyAssigned = (responseCode: string | string[]) => String(responseCode) === "0"
const alreadyAssignedText = (meteringPoint: string | string[]) =>
  <p>Die Zählpunkte <strong>{meteringPoint}</strong> waren beim Netzbetreiber <strong><u>bereits zugeordnet</u></strong> und
    sind aktiv.</p>

// The backend stores the reason codes as text (unknown codes as the number). Returns " (A, B)", or "" without a code
// ("-" for a missing field, "" or an empty list).
function reasonSuffix(responseCode: string | string[]): string {
  const reason = Array.isArray(responseCode) ? responseCode.join(", ") : responseCode
  return reason && reason !== "-" ? ` (${reason})` : ""
}

// The backend stores the rejection without metering points ([]; for a list it adds empty entries) but with the
// reason as text; „Prozessdatum falsch“ (code 82) means the request reached the grid operator outside the time
// window (see PartFactWindow.util).
function buildPartFactRejectionText(meteringPoint: string | string[], responseCode: string | string[]): ReactNode {
  const reason = String(responseCode)
  const meters = String(meteringPoint).split(",").map(m => m.trim()).filter(m => m && m !== "-").join(", ")
  return (
    <p>
      {meters
        ? <>Für die Zählpunkte <strong>{meters}</strong> wurde die Anfrage auf <strong>ÄNDERUNG
          TEILNAHMEFAKTOR</strong> abgelehnt</>
        : <>Die Anfrage auf <strong>ÄNDERUNG TEILNAHMEFAKTOR</strong> wurde abgelehnt</>}
      {reasonSuffix(responseCode)}.
      {reason.includes("Prozessdatum falsch") && <> Der Netzbetreiber nimmt Änderungen nur zwischen
        {PARTFACT_WINDOW_TEXT} an. Bitte fordere die Änderung in dieser Zeit erneut an.</>}
    </p>
  )
}
