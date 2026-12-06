import React, {FC, Suspense, useContext} from "react";
import {IonContent, IonPage} from "@ionic/react";
import ParticipantPaneComponent from "../components/participantPane/ParticipantPane.component";

import "./Participants.css"
import {useAppSelector} from "../store";
import {
  selectedParticipantSelector
} from "../store/participant";
import {ParticipantContext} from "../store/hook/ParticipantProvider";
import {MemberViewContext} from "../store/hook/MemberViewProvider";
import {EegContext} from "../store/hook/Eeg.provider";
import ParticipantDetailsPaneComponent from "../components/participantPane/ParticipantDetailsPane.component";
import EegLoadStateComponent from "../components/EegLoadState.component";

// declared once at module level: React.lazy inside render creates a new component type on every render,
// which remounts the pane (flicker, lost local state) — 261024-ca25
const ParticipantInvoiceDetailsComponent =
  React.lazy(() => import("../components/participantPane/ParticipantInvoiceDetails.component"))
const AddMeterPaneComponent =
  React.lazy(() => import("../components/participantPane/AddMeterPane.component"))

const Participants: FC = () => {

  const selectedParticipant = useAppSelector(selectedParticipantSelector);

  const {
    billingEnabled,
    showAddMeterPane,
  } = useContext(ParticipantContext);

  const {
    showAmount
  } = useContext(MemberViewContext)

  const {
    eeg,
    tenant
  } = useContext(EegContext)

  function showParticipantDetails() {
    if (selectedParticipant) {
      if (showAmount) {
        return (
          <Suspense fallback = { <div> Abrechnung wird geladen … </div> }>
            <ParticipantInvoiceDetailsComponent />
          </Suspense>
        )
      } else if (showAddMeterPane) {
        return (
          <Suspense fallback = { <div></div> }>
            <AddMeterPaneComponent />
          </Suspense>
        )
      } else {
        return (
            <ParticipantDetailsPaneComponent />
        )
      }
    } else {
      return (
        <></>
      )
    }
  }
  if (!eeg || !tenant) {
    // the same IonPage as below (platform#237, see EegLoadState)
    return <IonPage><EegLoadStateComponent/></IonPage>
  }

  return (
    <IonPage>
      <IonContent fullscreen color="eeg">
        <div style={{display:"flex", flexDirection:"row"}}>
          <div style={{height: "100%", overflow: "hidden"}}>
            <ParticipantPaneComponent
            />
          </div>
          <div style={{flexGrow:"1", background: "#EAE7D9", height: "100vh", overflow: "hidden"}}>
            {showParticipantDetails()}
          </div>
        </div>
      </IonContent>
    </IonPage>
  )
};

export default Participants;