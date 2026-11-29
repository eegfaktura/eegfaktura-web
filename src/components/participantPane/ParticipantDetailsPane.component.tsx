import React, {FC, useMemo, useState} from "react";
import {EegParticipant} from "../../models/members.model";
import cn from "classnames";

import "./ParticipantDetailsPane.compoenent.css"
import {
  IonButton, IonButtons, IonCard, IonChip,
  IonIcon,
  IonItem,
  IonLabel,
  IonTitle,
  IonToggle,
  IonToolbar, useIonAlert, useIonModal, useIonToast
} from "@ionic/react";
import {
  caretForwardOutline,
  documentTextOutline,
  logoEuro, moveOutline,
  person,
} from "ionicons/icons";
import {eegExclamation, eegPlug, eegSandClass, eegShieldCrown, eegSolar, eegStar} from "../../eegIcons";
import {store, useAppDispatch, useAppSelector} from "../../store";
import {Metering} from "../../models/meteringpoint.model";
import MemberFormComponent from "../core/MemberForm.component";
import MeterFormComponent from "../core/MeterForm.component";
import {
  archiveParticipant,
  confirmParticipant, moveMeteringPoint, allParticipantsSelector, removeMeteringPoint,
  selectedMeterSelector,
  selectedParticipantSelector,
  updateParticipant, updateParticipantPartial
} from "../../store/participant";
import {formatMeteringPointString} from "../../util/Helper.util";
import {isValidEmailList} from "../../util/EmailAddress.util";
import AllowParticipantDialog from "../dialogs/AllowParticipant.dialog";
import {OverlayEventDetail} from "@ionic/react/dist/types/components/react-component-lib/interfaces";
import InvoiceDocumentComponent from "./InvoiceDocument.component";
import ContractDocumentComponent from "./ContractDocument.component";
import {ratesSelector} from "../../store/rate";
import {meteringInterReportSelectorV2, selectedPeriodSelector} from "../../store/energy";
import MeterChartComponent from "./MeterChart.component";
import {Api} from "../../service";
import {uploadActivationDocuments} from "./ParticipantPane.functions";
import {useLocale} from "../../store/hook/useLocale";
import {useAccessGroups, useTenant} from "../../store/hook/Eeg.provider";
import {useMoveMeteringPointHook} from "../../store/hook/MoveMeteringPoint.hook";
import moment from "moment";
import {formatDate} from "../../util/DateFormat.util";
import {useDeleteParticipantMutation} from "../../store/participant/api";
import {deleteParticipantErrTxt, withReason} from "../../service/error.text";
import {useConfirm} from "../core/useConfirm";
import {meterActiveText, processStateText} from "./meterStatusText";
import {useLeaveUnsaved} from "../../store/hook/ParticipantProvider";

type DynamicComponentKey = "memberForm" | "meterForm" | "documentForm" | "invoiceForm" | "participantDocumentForm"

// interface ParticipantDetailsPaneProps {
//   activePeriod: SelectedPeriod | undefined;
// }
//
// type NonNullable<T> = Exclude<T, null | undefined>;

// const MoveParticipantModel: FC<{meter: Metering, participants: EegParticipant[]}> = ({meter, participants}) => {
//   const {control} = useForm<Metering>({defaultValues: meter})
//   return (
//     <IonPage>
//       {/*<IonCard>*/}
//         <IonCardHeader>Zählpunkt verschieben</IonCardHeader>
//         <IonCardContent>
//           <BasicSelectComponent control={control} name="participantId"
//                                 options={participants.sort((a,b) => a.lastname.localeCompare(b.lastname)).map((p) => {
//             return {value: p.id, label: JoinStrings(" ", "-", p.participantNumber, p.lastname, p.firstname)}
//           })} label={"Verschieben zu"} />
//           <div style={{padding: "25px"}}>
//           <p style={{paddingBottom: "20px"}}>
//             Wenn ein Zählpunkt innerhalb Ihrer Gemeinschaft auf ein anderes Mitglied übertragen wird,
//             ändert sich ab diesem Zeitpunkt die Zuordnung für die Abrechnung. Bitte beachten Sie,
//             dass eine Übertragung innerhalb eines Abrechnungszeitraums Auswirkungen auf spätere Abrechnungen haben kann.
//             Der gesamte Verbrauch des Zählpunkts wird dem Mitglied in Rechnung gestellt, dem er zu diesem Zeitpunkt zugeordnet ist.
//           </p>
//           <p>Alle bisher ausgestellten Rechnungen werden nicht verschoben.</p>
//           </div>
//         </IonCardContent>
//       {/*</IonCard>*/}
//       <IonFooter>
//         <IonButton onClick={() => dism}>Abbrechen</IonButton>
//         <IonButton>Verschieben</IonButton>
//       </IonFooter>
//     </IonPage>
//   )
// }

const ParticipantDetailsPaneComponent: FC = () => {

  const {t} = useLocale('common')
  const dispatcher = useAppDispatch();
  const selectedParticipant = useAppSelector(selectedParticipantSelector);
  const selectedMeter = useAppSelector(selectedMeterSelector);
  const tenant = useTenant()
  const rates = useAppSelector(ratesSelector);
  const activePeriod = useAppSelector(selectedPeriodSelector);
  // one selector per participant and metering point: a new one on every render would hand the chart a new report
  // object each time, and the chart would drop the period chosen in it (platform#288)
  const reportSelector = useMemo(() => meteringInterReportSelectorV2(selectedParticipant?.id, selectedMeter?.meteringPoint),
    [selectedParticipant?.id, selectedMeter?.meteringPoint])
  const report = useAppSelector(reportSelector)

  const [activeMenu, setActiveMenuState] = useState<DynamicComponentKey>("meterForm")
  // another tab replaces the member or metering point form: ask first while it holds failed or invalid changes
  // (platform#228 step 4)
  const leaveUnsaved = useLeaveUnsaved(["details"])
  const setActiveMenu = (key: DynamicComponentKey) => {
    if (key !== activeMenu) leaveUnsaved(() => setActiveMenuState(key))
  }

  const {isAdmin} = useAccessGroups()
  // const [moveMeterModal] = useIonModal(MoveParticipantModel, {meter: selectedMeter, participants: participantsSelector1(store.getState())});
  const {showMoveMeteringModal} = useMoveMeteringPointHook(selectedMeter!,
    allParticipantsSelector(store.getState()), (name: string, value: string, event?: any) => {
      dispatcher(moveMeteringPoint({tenant: tenant.tenant, sParticipantId: selectedParticipant!.id, dParticipantId: value, meter: selectedMeter!}))
    });

  const [toaster] = useIonToast();
  const [participantAlert] = useIonAlert();
  const confirm = useConfirm()

  const isMeterNew = () => selectedMeter?.processState === 'NEW';
  const isMeterActive = () => selectedMeter?.processState === "ACTIVE" || selectedMeter?.processState === "INACTIVE"
  const isMeterInactive = () => selectedMeter?.processState !== "ACTIVE"
  const isMeterPending = () => selectedMeter?.processState === "PENDING"

  const isGenerator = () => selectedMeter?.direction === 'GENERATION';

  const meterInvalidCodes = [56, 57, 76, 104, 156, 157, 158, 159, 172, 173, 177, 181, 184, 185, 196]

  const [deleteParticipant] = useDeleteParticipantMutation()

  const onUpdateParticipant = (participant: EegParticipant) => {
    dispatcher(updateParticipant({
      tenant: tenant!.tenant,
      participant: participant
    })).unwrap().then(() => console.log("Participant Updated"))
  }

  const onUpdateParticipantPartial = (participantId: string, value: Record<string, any>) => {
    console.log("Participant Update Participant Partial", value)
    return dispatcher(updateParticipantPartial({
      tenant: tenant!.tenant,
      participantId: participantId,
      value: {path: Object.keys(value)[0], value: Object.values(value)[0]}
    })).unwrap()
      .then(() => true)
      .catch((e) => {
        console.error("Error by updating participant: ", e)
        return false
      })
  }

  const dynamicComponent = (componentKey: DynamicComponentKey) => {

    switch (componentKey) {
      case "memberForm":
        return selectedParticipant ? <MemberFormComponent key={selectedParticipant.id} participant={selectedParticipant} rates={rates} formId={""}
                                                          onSubmit={onUpdateParticipant}
                                                          onSubmitPartial={onUpdateParticipantPartial}
                                                          changeable={false}/> : <></>
      case "meterForm":
        return selectedMeter ? <MeterFormComponent key={selectedMeter.meteringPoint} meteringPoint={selectedMeter}/> : <></>
      case "invoiceForm":
        return selectedParticipant ?
          <InvoiceDocumentComponent tenant={tenant!.tenant} participant={selectedParticipant}/> : <></>
      case "documentForm":
        return selectedParticipant ?
          <ContractDocumentComponent tenant={tenant!.tenant} participant={selectedParticipant}/> : <></>
      default:
        return <></>
    }
  }

  const presentToast = (message: string) => {
    toaster({
      message: message,
      duration: 3500,
      position: 'bottom'
    });
  };

  function onWillDismiss(participant: EegParticipant, meters: Metering[], ev: CustomEvent<OverlayEventDetail<FormData>>) {

    if (ev.detail.role === 'confirm') {
      const files = ev.detail.data ? ev.detail.data.getAll("docfiles").map(e => e as File) : []
      uploadActivationDocuments(f => Api.fileService.uploadContractDocuments(tenant!.tenant, participant.id, f), files)
        .then((uploadWarning) => {
          if (uploadWarning) {
            toaster({message: uploadWarning, duration: 8000, position: 'top', color: "warning"})
          }
          return dispatcher(confirmParticipant(
            {tenant: tenant!.tenant,
              participantId: participant.id,
              meters: meters.filter(m=>m.enabled)
            })).unwrap()
        })
        .then((value) => presentToast(`${value.firstname} ist nun Mitglied deiner EEG. Ein Infomail wurde an ${value.contact.email} gesendet.`))
        // with the backend's reason, e.g. a requested day beyond 30 working days (platform#272)
        .catch((e) => presentToast(withReason('Mitglied konnte nicht aktiviert werden.', e?.message)))
    }
  }

  const meterStatusText = (meter: Metering) => {
    return (
      <div>
        <span>{processStateText(t, meter.processState)}</span>
        {hasStatusCode(meter) && <span> <strong>{t(`meter.status_code_${meter.statusCode}`)}</strong></span>}
      </div>
    )
  }

  const meterInvalidStatusText = (meter: Metering) => {

    const inaktiveMsg = () => {
      const diff = moment(meter.participantState.inactiveSince).diff(moment(), "days")
      if (diff >= 0) {
        return (
          <span>Zählpunkt inaktiv am <strong>{formatDate(meter.participantState.inactiveSince)}</strong></span>
        )
      }
      return (
        <span>Zählpunkt inaktiv seit <strong>{formatDate(meter.participantState.inactiveSince)}</strong></span>
      )
    }

    return (
      <div>
        {/*<p>*/}
        {/*  <span>{t(`meter.status_text_${meter.status}`)}</span>*/}
        {/*</p>*/}
        <p>{inaktiveMsg()}</p>
      </div>
    )
  }

  const failedToast = (message: string) => toaster({message, duration: 4500, color: "danger"})

  const onRemoveMeteringPoint = () => {
    if (selectedMeter && selectedParticipant) {
      const meter = selectedMeter, participantId = selectedParticipant.id
      confirm("Zählpunkt löschen", `Soll der Zählpunkt ${meter.meteringPoint} gelöscht werden?`, "Löschen", () =>
        dispatcher(removeMeteringPoint({tenant: tenant!.tenant, participantId, meter}))
          .unwrap()
          .catch(() => failedToast("Der Zählpunkt konnte nicht gelöscht werden.")))
    }
  }

  const onDeleteParticipant = (sp: EegParticipant) =>
    confirm("Mitglied löschen",
      `Soll ${sp.firstname} ${sp.lastname} mit allen Zählpunkten gelöscht werden? Das lässt sich nicht rückgängig machen.`,
      "Löschen", () => deleteParticipant({tenant: tenant.tenant, participantId: sp.id})
        .unwrap()
        .catch((e) => failedToast(deleteParticipantErrTxt(e))))

  const archive = (sp: EegParticipant) => {
    participantAlert({
      subHeader: "Mitglied archivieren",
      message: "Das Mitglied ist nach dem Archivierungsprozess in deiner Übersicht nicht mehr vorhanden.",
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
        },
        {
          text: 'OK',
          role: 'confirm',
        },
      ],
      onDidDismiss: (e: CustomEvent) => {
        if (e.detail.role === 'confirm') {
          dispatcher(archiveParticipant({participant: sp, tenant: tenant!.tenant}))
            .unwrap()
            .catch(() => {
              toaster({
                message: 'Mitglied konnte nicht gelöscht werden. Bitte kontaktieren Sie Ihren Administrator.',
                duration: 4500,
                color: "danger"
              })
            })
        }
      },
    })
  }

  const hasStatusCode = (meter: Metering) => {
    return !!(meter && (meter.processState === 'INVALID' || meter.processState === 'REJECTED') && meter.statusCode && meterInvalidCodes.includes(meter.statusCode))
  }

  const renderMeterStatus = (selectedMeter: Metering) => {
    switch (selectedMeter.processState) {
      case 'INACTIVE':
        return (
          <IonCard color="secondary-light">
            <IonItem lines="none" color="secondary-light">
              <IonIcon icon={eegExclamation} slot="start"/>
              <IonLabel>{meterInvalidStatusText(selectedMeter)}</IonLabel>
            </IonItem>
          </IonCard>
        )
      default:
        return (
          <IonCard color="warning-light">
            <IonItem lines="none" color="warning-light">
              <IonIcon icon={eegSandClass} slot="start"/>
              <IonLabel>{meterStatusText(selectedMeter)}</IonLabel>
            </IonItem>
            {(selectedMeter.processState === "INVALID" && selectedMeter.status === "INIT") &&
                <IonItem>
                    <IonButton color="warning" slot="end" size="small" fill="outline"
                               onClick={() => onRemoveMeteringPoint()}>Löschen</IonButton>
                </IonItem>
            }
          </IonCard>
        )
    }

  }

  if (!selectedParticipant) {
    return <></>
  } else {
    return (
      <div className={"details-body"} style={{display: "flex", flexDirection: "column", height: "100%"}}>
        <div className={"details-header"}>
          <div><h4>{selectedParticipant.firstname} {selectedParticipant.lastname}</h4></div>
          {!isValidEmailList(selectedParticipant.contact?.email) &&
            <IonChip color="danger">E-Mail ungültig</IonChip>
          }
          {/*<div style={{minWidth: "240px"}}>*/}
          {/*  <IonItem button lines="none" style={{fontSize: "12px", marginRight: "60px"}}*/}
          {/*           className={"participant-header"}*/}
          {/*           onClick={() => archive(selectedParticipant)}>*/}
          {/*    <IonIcon icon={trashBin} slot="start"*/}
          {/*             style={{marginRight: "10px", fontSize: "16px"}}></IonIcon>*/}
          {/*    <IonLabel>Benutzer archivieren</IonLabel>*/}
          {/*  </IonItem>*/}
          {/*</div>*/}
        </div>
        <div style={{display: "flex", flexDirection: "row", height: "100%"}}>
          <div style={{display: "flex", flexDirection: "column", width: "50%"}}>
            <div className={"details-box"}>
              {(selectedParticipant.status === 'NEW' || selectedParticipant.status === 'PENDING') ? (
                <div style={{color: "black"}}>
                  <AllowParticipantDialog trigger="open-participant-allow-dialog"
                                          participant={selectedParticipant}
                                          meters = {selectedParticipant.meters}
                                          onDismiss={onWillDismiss}/>
                  <IonCard color="warning-light">
                    <IonItem lines="none" color="warning-light">
                      <IonIcon icon={eegStar} slot="start"/>
                      <IonLabel>Möchtest du {selectedParticipant.lastname} in deine EEG aufnehmen?</IonLabel>
                    </IonItem>
                    <IonItem lines="none" color="warning-light" className="ion-align-items-baseline">
                      <IonButton slot="end" color="warning-light" onClick={() => onDeleteParticipant(selectedParticipant)}
                                 size="small">Nein, Löschen</IonButton>
                      <IonButton id="open-participant-allow-dialog" slot="end" color="warning"
                                 size="default">Ja, Zulassen</IonButton>
                    </IonItem>
                  </IonCard>
                </div>) : (<></>)}
              <div>
                <IonItem button lines="full"
                         className={cn("eeg-item-box", {"selected": activeMenu === "memberForm"})}
                         onClick={() => setActiveMenu("memberForm")}>
                  <IonIcon icon={person} slot="start"></IonIcon>
                  <IonLabel>
                    <div className={"detail-header"}>Details</div>
                    <div className={"detail-subheader"}>Kontakt, Adresse, Bankdaten, ...</div>
                  </IonLabel>
                </IonItem>
              </div>
              <div>
                <IonItem button lines="full"
                         className={cn("eeg-item-box", {"selected": activeMenu === "documentForm"})}
                         onClick={() => setActiveMenu("documentForm")}>
                  <IonIcon icon={documentTextOutline} slot="start"></IonIcon>
                  <div>
                    <div className={"detail-header"}>Dokumente</div>
                    <div className={"detail-subheader"}>z.B. Verträge</div>
                  </div>
                </IonItem>
              </div>
              <div>
                <IonItem button lines="full"
                         className={cn("eeg-item-box", {"selected": activeMenu === "invoiceForm"})}
                         onClick={() => setActiveMenu("invoiceForm")}>
                  <IonIcon icon={logoEuro} slot="start"></IonIcon>
                  <IonLabel>
                    <div className={"detail-header"}>Meine Rechnungen</div>
                  </IonLabel>
                </IonItem>
              </div>
              <div>
                <IonItem lines="full" className={"eeg-item-box"}>
                  <IonIcon icon={eegShieldCrown} slot="start"></IonIcon>
                  <div>
                    <div
                      className={"detail-header"}>{`Mitglied ist ${selectedParticipant.role === 'EEG_USER' ? 'kein' : ''} Administrator`}</div>
                  </div>
                  <IonToggle slot="end" checked={selectedParticipant.role !== 'EEG_USER'}
                             disabled={true}></IonToggle>
                </IonItem>
              </div>
            </div>
            <div className={"details-box"}>
              {selectedMeter ? (
                  // key erzwingt Remount beim ZP-Wechsel — sonst behält die disabled
                  // ion-toggle den Zustand des vorher gewählten ZP (Issue #101, Safari)
                  <div className="ion-padding" slot="content" key={selectedMeter.meteringPoint}>
                    <IonToolbar color="primary">
                      <IonTitle>{formatMeteringPointString(selectedMeter.meteringPoint)}</IonTitle>
                      {isAdmin() && <IonButtons slot="end">
                        <IonButton fill="clear" onClick={() => showMoveMeteringModal()}>
                          <IonIcon icon={moveOutline} size="small"/>
                        </IonButton>
                      </IonButtons>}
                    </IonToolbar>
                    {isMeterInactive() && renderMeterStatus(selectedMeter) }

                    <IonItem button lines="full"
                             className={cn("eeg-item-box", {"selected": activeMenu === "meterForm"})}
                             onClick={() => setActiveMenu("meterForm")}>
                      <IonIcon icon={isGenerator() ? eegSolar : eegPlug} slot="start"></IonIcon>
                      <div>
                        <div className={"detail-header"}>Details und Adresse</div>
                      </div>
                    </IonItem>
                    <IonItem lines="full" className={"eeg-item-box"} disabled={isMeterNew()}>
                      <IonIcon icon={caretForwardOutline} slot="start"></IonIcon>
                      <div>
                        <div
                          className={"detail-header"}>{meterActiveText(selectedMeter)}</div>
                      </div>
                      <IonToggle slot="end" checked={selectedMeter.processState === "ACTIVE"}
                                 disabled={true}></IonToggle>
                    </IonItem>
                    {isMeterActive() && report && activePeriod &&
                        // one chart per participation: with an owner change two participants share the metering
                        // point, and the chart must not keep the other one's periods or requests (platform#288)
                        <MeterChartComponent key={selectedParticipant.id} report={report} tenant={tenant!}
                                             activePeriod={activePeriod}
                                             selectedMeter={selectedMeter}
                                             selectedParticipant={selectedParticipant}/>}
                  </div>) :
                <></>
              }
            </div>
          </div>
          <div className="pane-content-details">
            <div className="pane-content-details-content">
              {dynamicComponent(activeMenu)}
            </div>
          </div>
        </div>
      </div>
    )
  }
}

export default ParticipantDetailsPaneComponent;