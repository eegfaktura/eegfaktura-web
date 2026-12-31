import React, {FC, useMemo, useRef, useState} from "react";
import {IonButton, IonContent, IonItem} from "@ionic/react";
import {useToasts} from "../../store/hook/useToasts";
import InputForm from "../form/InputForm.component";
import SelectForm from "../form/SelectForm.component";
import DatePicker from "react-datepicker";
import DateTextInput from "../form/DateTextInput.component";
import {DATE_PICKER_PROPS} from "../../util/DateFormat.util";
import {useForm} from "react-hook-form";
import {Metering} from "../../models/meteringpoint.model";
import {EdaProcess, Eeg} from "../../models/eeg.model";
import {EegParticipant} from "../../models/members.model";
import CorePageTemplate from "../core/CorePage.template";
import ProcessHeaderComponent from "./ProcessHeader.component";
import ProcessContentComponent from "./ProcessContent.component";
import {BasicSelectComponent} from "../form/BasicSelect.component";
import {Api} from "../../service";
import {memberOptions, meteringDisplayName, selectedMeters} from "../../util/FilterHelper";
import {useLocale} from "../../store/hook/useLocale";
import moment from "moment";
import {useRegistrationWindow} from "../form/useRegistrationWindow.hook";
import {useProcessFeedback} from "./useProcessFeedback";
import {useConfirm} from "../core/useConfirm";
import {cleanRevokeReason, REVOKE_REASON_MAX, revokeReasonLength, revokeSummary} from "./ProcessConfirm.functions";

interface ProcessValues {
  communityId: string | undefined
  participantId: string | undefined
  meteringPoints: string[] | undefined
  reason: string | undefined
}
interface ProcessRevokeMeteringpointComponentProps {
  eeg: Eeg
  meters: Metering[]
  participants: EegParticipant[]
  edaProcess: EdaProcess
}

const ProcessRevokeMeteringpointComponent: FC<ProcessRevokeMeteringpointComponentProps> = ({eeg, meters, participants, edaProcess}) => {
  const processValues = {
    communityId: eeg.communityId,
    participantId: undefined,
    meteringPoints: undefined,
    reason: undefined,
  }

  const {t} = useLocale("common")
  const {sent, failed} = useProcessFeedback()
  const {t: errorT} = useLocale("error")

  const {handleSubmit, reset,
    control, watch,
    setValue, formState} = useForm<ProcessValues>({defaultValues: processValues})
  const [consentEndDate, setConsentEndDate] = useState<Date|null>(null);
  // CM_REV_SP: from today to the 30th working day after it (platform#327). The last day is the one of a registration, so
  // the backend's window is used; until it has answered there is no upper bound here, the backend checks it anyway
  const {to: lastDay} = useRegistrationWindow(eeg.id.toUpperCase(), true)
  const tooLate = !!consentEndDate && !!lastDay && moment(consentEndDate).isAfter(lastDay, "day")
  const picker = useRef<DatePicker<never, false>>(null)
  const [meteringPoints, participantId, reasonInput] = watch(['meteringPoints', 'participantId', 'reason'])
  const reasonLength = revokeReasonLength(reasonInput)

  const toasts = useToasts();
  const confirm = useConfirm()

  const infoToast = (message: string) => toasts.info(message, 3500)

  const errorToast = (message: string) => toasts.error(message, 25500, {buttons: [{text: "OK"}]})

  const useableMeters = useMemo(
    () => (participantId ? participants.find(p => p.id === participantId)?.meters : undefined) ?? [],
    [participantId, participants])

  const onRequest = async (data: ProcessValues) => {
    if (data.participantId && data.meteringPoints && consentEndDate) {

      const meter = selectedMeters(useableMeters, data.meteringPoints)
      if (meter.length > 0) {  // empty: the selection does not belong to the chosen participant
        if (meter.filter(m => !(m.consentId && m.consentId.length > 0)).length === 0) {
          // revoking ends the data consent at the grid operator: ask first
          const participantId = data.participantId, endDate = consentEndDate
          // the optional reason goes to the grid operator (CMRevoke ReasonKey 0 + Reason); empty is not sent
          const reason = cleanRevokeReason(data.reason) || undefined
          // awaited: the submit stays disabled while the dialog is open and the request runs (no second revoke)
          if (!await confirm("Datenfreigabe aufheben", revokeSummary(meter, endDate, reason), "Aufheben")) return
          return Api.eegService.revokeMeteringPoint(
            eeg.id.toUpperCase(), participantId,
            meter.map(m => {return {meter: m.meteringPoint, direction: m.direction, consentId: m.consentId}}),
            endDate.getTime(), reason)
            .then(() => {
              sent()
              reset()
              setConsentEndDate(null)
            })
            .catch(failed)  // keep the input on failure
        } else {
          errorToast(errorT("process.revoke_consentIdEmpty"))
        }
      }
    }
  }

  return (
    <>
      <ProcessHeaderComponent name={edaProcess.name} />
      <ProcessContentComponent>
        <CorePageTemplate>
          <>
            <InputForm name="communityId" label={t("common-info.community-id")} control={control} protectedControl={true}/>
            <BasicSelectComponent control={control} name={"participantId"}
                                  options={memberOptions(participants)} label={t("participant")} rules={{required: true}}/>
            <SelectForm control={control} name={"meteringPoints"} options={useableMeters.map((p) => {
              return {key: p.meteringPoint, value: meteringDisplayName(p, t)}
            })} label={t("metering")} selectInterface={"popover"} multiple={true} rules={{required: true}}/>
            {/* counted after cleaning, as the backend counts it; the native maxlength would count blanks and UTF-16 units */}
            <InputForm name="reason" label={t("process.revokeMeter.reason")} control={control}
                       rules={{validate: (v?: string) => revokeReasonLength(v) <= REVOKE_REASON_MAX}}/>
            <div className="form-element" style={{fontSize: "0.8em", marginTop: "-6px"}}>
              <span>{t("process.revokeMeter.reason_hint")}</span>{" "}
              <span data-testid="reason-counter">{reasonLength}/{REVOKE_REASON_MAX}</span>
              {reasonLength > REVOKE_REASON_MAX &&
                <div className="error-line">{t("process.revokeMeter.reason_too_long", {max: REVOKE_REASON_MAX})}</div>}
            </div>
            <div className="form-element">
              <DatePicker
                selectsRange={false}
                selected={consentEndDate}
                onChange={(update) => {
                  setConsentEndDate(update);
                }}
                customInput={<DateTextInput label={t("button_labels.calendar")}/>}
                placeholderText="Datum wählen"
                ref={picker}
                onBlur={() => picker.current?.setOpen(false, true)} // drops typed text that is no valid date
                {...DATE_PICKER_PROPS}
                minDate={moment().startOf('day').toDate()}
                maxDate={lastDay}
              />
              <div className={tooLate ? "error-line" : undefined} style={{fontSize: "0.8em"}}>
                {t("process.revokeMeter.end_hint")}
                {lastDay && ` ${t("process.revokeMeter.end_last", {date: moment(lastDay).format("DD.MM.YYYY")})}`}
              </div>
            </div>
            <IonItem lines="none" style={{zIndex: "0"}}>
              <IonButton slot="end" onClick={handleSubmit(onRequest)} disabled={(!formState.isValid || !consentEndDate || tooLate || formState.isSubmitting)}>
                {t("process.submit")}
              </IonButton>
            </IonItem>
          </>
      </CorePageTemplate>
      </ProcessContentComponent>
    </>
  )
}

export default ProcessRevokeMeteringpointComponent