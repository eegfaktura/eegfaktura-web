import React, {FC, useRef, useState} from "react";
import {IonButton, IonIcon, IonText} from "@ionic/react";
import {useToasts} from "../../store/hook/useToasts";
import {mailOutline} from "ionicons/icons";
import {BillingRun} from "../../models/meteringpoint.model";
import {reformatDateTimeStamp} from "../../util/Helper.util";
import {useConfirm} from "../core/useConfirm";
import {BillingTotals} from "./BillingTotals.functions";
import {count} from "../notification/EnergyRequestSummary.functions";
import {useAppDispatch} from "../../store";
import {billingRunSendmail, fetchBillingRunById} from "../../store/billingRun";
import {withReason} from "../../service/error.text";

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

// platform#252: the send report lists what happened to every mail, after a send and after a failed one
export const REPORT_HINT = "Den Versandbericht findest du unter Nachrichten."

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

  return (
    <>
      <IonButton disabled={state.disabled || sending} onClick={ask}>
        <IonIcon slot="end" icon={mailOutline}></IonIcon>
        {state.label}
      </IonButton>
      {state.hint && <div style={{fontSize: "0.85em"}}>{state.hint}</div>}
      {(run.mailStatus === "SENT" || run.mailStatus === "FAILED") && <div style={{fontSize: "0.85em"}}>{REPORT_HINT}</div>}
      {run.mailStatus === "SENT" && run.mailTemplateFallback &&
        <IonText color="warning"><div style={{fontSize: "0.85em"}}>{TEMPLATE_FALLBACK_HINT}</div></IonText>}
    </>
  )
}

export default BillingSendButton
