import React, {FC, useRef, useState} from "react";
import {
  IonButton, IonCheckbox, IonCol,
  IonContent,
  IonGrid, IonItem,
  IonLabel, IonNote,
  IonRow,
} from "@ionic/react";
import DatePicker from "react-datepicker";
import {DATE_PICKER_PROPS} from "../../util/DateFormat.util";

import "./upload.popover.scss"
import "react-datepicker/dist/react-datepicker.css";
import ToggleButtonComponent from "../ToggleButton.component";
import DateTextInput from "../form/DateTextInput.component";
import {people} from "ionicons/icons";
import {eegBusiness} from "../../eegIcons";

const DatepickerPopover: FC<{
  tenant: string,
  onDismiss: (type: number, startDate: Date, endDate: Date, withDetails: boolean) => void
}> = ({tenant, onDismiss}) => {

  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);
  const [startDate, endDate] = dateRange;
  const picker = useRef<DatePicker<never, true>>(null)
  const [selectedExportType, setSelectedExportType] = useState(0)
  // the sheet with the quarter-hour values only when asked for (platform#303)
  const [withDetails, setWithDetails] = useState(false)
  // „Export“ without a complete period says why nothing happens; the hint goes once a period is chosen
  const [exportTried, setExportTried] = useState(false)
  const missingRange = exportTried && !(startDate && endDate)

  const onOk = () => {
    if (selectedExportType === 0) {
      if (startDate && endDate) {
        onDismiss(selectedExportType, startDate, endDate, withDetails)
      } else {
        setExportTried(true)
      }
    } else {
      onDismiss(selectedExportType, new Date(), new Date(), false)
    }
  }

  const showExportTypePane = () => {
    if (selectedExportType === 0) {
      return (
        <IonItem>
          <IonGrid>
            <IonRow>
              <IonCol>
                <div>Zeitspanne auswählen</div>
              </IonCol>
            </IonRow>
            <IonRow>
              <IonCol>

                <DatePicker
                  selectsRange={true}
                  startDate={startDate}
                  endDate={endDate}
                  onChange={(update) => {
                    setDateRange(update);
                  }}
                  // isClearable={true}
                  customInput={<DateTextInput label="Zeitraum" style={{"--padding-start": "16px"}} onRange={setDateRange}/>}
                  placeholderText="Zeitraum wählen"
                  ref={picker}
                  onBlur={() => picker.current?.setOpen(false, true)} // drops typed text that is no range
                  {...DATE_PICKER_PROPS}
                  portalId="root-portal"
                />
                {missingRange && <IonNote color="danger">Bitte zuerst einen Zeitraum wählen.</IonNote>}
              </IonCol>
            </IonRow>
            <IonRow>
              <IonCol>
                <IonCheckbox className="export-details-checkbox" checked={withDetails} labelPlacement="end" justify="start"
                             onIonChange={e => setWithDetails(e.detail.checked)}>
                  Energiedaten (Viertelstundenwerte) mitexportieren
                </IonCheckbox>
              </IonCol>
            </IonRow>
          </IonGrid>
        </IonItem>
      )
    }
    return (
      <></>
    )
  }

  return (
    <IonContent className="ion-padding" color="eeglight">
      <IonGrid>
        <IonRow>
          <IonCol size="auto">
            <IonItem lines="none">
              <IonLabel>Download Daten für <strong>{tenant}</strong></IonLabel>
            </IonItem>
          </IonCol>
        </IonRow>
        <IonRow>
          <IonCol size="auto">
            <ToggleButtonComponent
              buttons={[{label: 'Energiedaten', icon: people}, {label: 'Stammdaten', icon: eegBusiness}]}
              onChange={setSelectedExportType}
              value={selectedExportType}
              changeable={true}
            />
          </IonCol>
        </IonRow>
      </IonGrid>
      {showExportTypePane()}
      <IonButton expand="block" onClick={() => onOk()}>Export</IonButton>
    </IonContent>
  )
}

export default DatepickerPopover;