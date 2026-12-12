import React, {FC, useEffect, useRef, useState} from "react";
import {IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonText, IonTitle, IonToolbar} from "@ionic/react";
import {useToasts} from "../../store/hook/useToasts";
import {documentTextOutline, mailOutline} from "ionicons/icons";
import {BillingRun} from "../../models/meteringpoint.model";
import {reformatDateTimeStamp} from "../../util/Helper.util";
import {useConfirm} from "../core/useConfirm";
import {BillingTotals} from "./BillingTotals.functions";
import {count} from "../notification/EnergyRequestSummary.functions";
import {useAppDispatch} from "../../store";
import {billingRunSendmail, fetchBillingRunById} from "../../store/billingRun";
import {withReason} from "../../service/error.text";
import {Api} from "../../service";
import {MailReport} from "../../models/eeg.model";
import MailReportComponent from "../notification/MailReport.component";

// billing sends one mail per document: every document of the run is counted once in the totals
export const documentCount = (totals: BillingTotals | undefined) =>
  totals ? totals.invoices.count + totals.creditNotes.count + totals.infos.count : undefined

// platform#228 step 3: the billing mails of a run can be sent once. billing records the send in mailStatus
// ("IN PROGRESS", then "SENT") and refuses a further send of the run (since bc52c5b), so the button is disabled
// then and says why. Only "FAILED" (no send reported success) can be sent again. Before the send it asks and names the number of mails (one per document; the count comes from the
// documents loaded for the totals, undefined while they load).
const FAILED_HINT = "Der Mailserver hat beim letzten Versand keine E-Mail bestätigt. Einzelne können trotzdem angekommen sein."

// billing sent the default text because the EEG's own text of „Rechnung / Gutschrift“ could not be used (platform#280);
// only for a sent run (as billing sets it); the reload after the send shows it at once
export const TEMPLATE_FALLBACK_HINT = "Beim Versand konnte euer eigener Mailtext nicht verwendet werden, die Mails "
  + "gingen mit dem Standardtext hinaus. Bitte den Text „Rechnung / Gutschrift“ unter „E-Mail-Texte“ auf der Seite eurer Gemeinschaft prüfen."

const mailCount = (documentCount: number | undefined) => documentCount === undefined
  ? "alle Abrechnungsdokumente"
  : documentCount === 1 ? "1 Abrechnungsdokument" : `${count(documentCount)} Abrechnungsdokumente`

export const sendMailState = (run: BillingRun, documentCount: number | undefined) => {
  if (run.mailStatus === "SENT") {
    return {disabled: true, label: run.mailStatusDateTime
        ? `Bereits versendet (${reformatDateTimeStamp(run.mailStatusDateTime)})` : "Bereits versendet"}
  }
  if (run.mailStatus === "FAILED") {
    return {disabled: false, label: "Erneut senden", hint: FAILED_HINT,
      message: `${FAILED_HINT} Jetzt ${mailCount(documentCount)} erneut per E-Mail an die Mitglieder versenden?`}
  }
  if (run.mailStatus) {
    // billing sets it before the first mail and "SENT" after the last; it stays when billing stops in between
    return {disabled: true, label: "Wird versendet …",
      hint: "Der Versand läuft. Bleibt dieser Stand bestehen, bitte den Support kontaktieren."}
  }
  return {disabled: false, label: "SENDEN", message: `Jetzt ${mailCount(documentCount)} per E-Mail an die Mitglieder versenden?`}
}

// platform#309: after the send the button opens the send report; problems show their number in red
export const reportLabel = (run: BillingRun, report: MailReport) => {
  if (report.notSent > 0) return `Versandbericht · ${count(report.notSent)} nicht versendet`
  return run.mailStatusDateTime ? `Versandbericht (${reformatDateTimeStamp(run.mailStatusDateTime)})` : "Versandbericht"
}

interface BillingSendButtonProps {
  tenant: string
  run: BillingRun
  documentCount: number | undefined
}

const BillingSendButton: FC<BillingSendButtonProps> = ({tenant, run, documentCount}) => {
  const dispatcher = useAppDispatch()
  const confirm = useConfirm()
  const toasts = useToasts()
  const state = sendMailState(run, documentCount)
  // from the click until billing answered: a double click opens one dialog and sends once
  const busy = useRef(false)
  const [sending, setSending] = useState(false)
  const [report, setReport] = useState<MailReport | undefined>()
  const [reportOpen, setReportOpen] = useState(false)

  // read when the run is sent or failed, and again after a send (mailStatusDateTime changes); a missing report
  // (runs sent before it existed) or a failed read leaves the button as it was, without a message
  useEffect(() => {
    setReport(undefined)
    setReportOpen(false)
    if (run.mailStatus !== "SENT" && run.mailStatus !== "FAILED") return
    let current = true
    Api.eegService.fetchMailReport(tenant, run.id)
      .then(r => { if (current) setReport(r) })
      .catch(() => {})
    return () => { current = false }
  }, [tenant, run.id, run.mailStatus, run.mailStatusDateTime])

  const ask = async () => {
    if (busy.current || !state.message) return
    busy.current = true
    setSending(true)
    try {
      if (await confirm("Senden", state.message, "Senden")) await send()
    } finally {
      busy.current = false
      setSending(false)
    }
  }

  const send = async () => {
    const billingRunId = run.id
    const result = await dispatcher(billingRunSendmail({tenant, billingRunId}))
    if (billingRunSendmail.rejected.match(result)) {
      // billing refuses e.g. a busy run (409) or one sent meanwhile from elsewhere: say so, with billing's reason
      // (web 261030-mm1: the result was ignored)
      toasts.error(withReason("Der Mailversand ist fehlgeschlagen.", result.error.message), 8000)
    }
    // once after the send: the button shows the state billing recorded (no polling)
    const reloaded = await dispatcher(fetchBillingRunById({tenant, billingRunId}))
    if (billingRunSendmail.fulfilled.match(result) && fetchBillingRunById.fulfilled.match(reloaded)
      && reloaded.payload.billingRun.mailStatus === "FAILED") {
      toasts.error("Der Mailversand ist fehlgeschlagen: Der Mailserver hat keine E-Mail bestätigt.", 8000)
    }
  }

  // the window shows the state of the moment it is opened (delivery status of stage 2 changes after the send)
  const openReport = () => {
    setReportOpen(true)
    Api.eegService.fetchMailReport(tenant, run.id).then(r => { if (r) setReport(r) }).catch(() => {})
  }

  const reportModal = report && (
    <IonModal isOpen={reportOpen} onDidDismiss={() => setReportOpen(false)}>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Versandbericht</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => setReportOpen(false)}>Schließen</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="ion-padding">
        <MailReportComponent report={report}/>
      </IonContent>
    </IonModal>
  )

  return (
    <>
      {run.mailStatus === "SENT" && report ? (
        <IonButton color={report.notSent > 0 ? "danger" : undefined} onClick={openReport}>
          <IonIcon slot="end" icon={documentTextOutline}></IonIcon>
          {reportLabel(run, report)}
        </IonButton>
      ) : (
        <IonButton disabled={state.disabled || sending} onClick={ask}>
          <IonIcon slot="end" icon={mailOutline}></IonIcon>
          {state.label}
        </IonButton>
      )}
      {run.mailStatus === "FAILED" && report &&
        <IonButton fill="clear" title="Versandbericht" aria-label="Versandbericht" onClick={openReport}>
          <IonIcon slot="icon-only" icon={documentTextOutline}></IonIcon>
        </IonButton>}
      {state.hint && <div style={{fontSize: "0.85em"}}>{state.hint}</div>}
      {run.mailStatus === "SENT" && run.mailTemplateFallback &&
        <IonText color="warning"><div style={{fontSize: "0.85em"}}>{TEMPLATE_FALLBACK_HINT}</div></IonText>}
      {reportModal}
    </>
  )
}

export default BillingSendButton
