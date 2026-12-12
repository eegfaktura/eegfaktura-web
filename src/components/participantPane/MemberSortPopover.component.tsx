import React, {FC, useId, useState} from "react";
import {
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonPopover,
  IonRadio,
  IonRadioGroup,
  IonSegment,
  IonSegmentButton
} from "@ionic/react";
import {informationCircleOutline} from "ionicons/icons";
import {useLocale} from "../../store/hook/useLocale";
import {
  EnergySortState,
  isEnergySort,
  MEMBER_SORT_OPTIONS,
  MemberSort,
  MemberSortChoice,
  sortDirectionKey
} from "./participantSort";

import "./MemberSortPopover.component.scss"

// The sort choice of the member list (platform#214). Not an alert: an Ionic alert cannot mix radio buttons with a
// checkbox. Each criterion once, its direction below, named the way the list shows it. The choice is applied with
// "Übernehmen" only.
interface MemberSortPopoverProps {
  memberSort: MemberSortChoice
  actionFirst: boolean
  energySort: EnergySortState
  onApply: (memberSort: MemberSortChoice, actionFirst: boolean) => void
  onDismiss: () => void
}

const MemberSortPopover: FC<MemberSortPopoverProps> = ({memberSort, actionFirst, energySort, onApply, onDismiss}) => {
  const {t} = useLocale("common")
  const [choice, setChoice] = useState<MemberSortChoice>(memberSort)
  const [first, setFirst] = useState<boolean>(actionFirst)
  const hintTrigger = `sort-energy-hint-${useId().replace(/:/g, "")}`

  return (
    <IonList lines="none" className="member-sort-popover">
      <IonListHeader>{t('meterlist.sort_header')}</IonListHeader>
      {/* another criterion starts in its usual direction */}
      <IonRadioGroup value={choice.sort}
                     onIonChange={e => setChoice({sort: e.detail.value as MemberSort, reversed: false})}>
        {MEMBER_SORT_OPTIONS.filter(o => !(isEnergySort(o) && energySort === 'hidden')).map(o => {
          const greyed = isEnergySort(o) && energySort === 'disabled'
          return (
            <IonItem key={o}>
              <IonRadio value={o} labelPlacement="end" justify="start" disabled={greyed}>{t('meterlist.sort_' + o)}</IonRadio>
              {/* why it is greyed out: a bubble on click/tap like the balance help, so it works on phones too. A button,
                  not a bare icon: Ionic blocks clicks on a row with a disabled radio unless it holds a button, and the
                  button can be focused with the keyboard */}
              {greyed && <>
                <IonButton slot="end" fill="clear" size="small" className="sort-hint-button" id={hintTrigger}
                           aria-label={t('meterlist.sort_energy_hint')}>
                  <IonIcon slot="icon-only" icon={informationCircleOutline}/>
                </IonButton>
                <IonPopover trigger={hintTrigger} triggerAction="click">
                  <IonContent class="ion-padding">{t('meterlist.sort_energy_hint')}</IonContent>
                </IonPopover>
              </>}
            </IonItem>
          )
        })}
      </IonRadioGroup>
      <IonListHeader>{t('meterlist.sort_direction')}</IonListHeader>
      <IonItem>
        <IonSegment value={choice.reversed ? 'reversed' : 'usual'}
                    aria-label={t('meterlist.sort_direction')}
                    onIonChange={e => e.detail.value && setChoice({...choice, reversed: e.detail.value === 'reversed'})}>
          <IonSegmentButton value="usual">
            <IonLabel>{t(sortDirectionKey(choice.sort, false))}</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="reversed">
            <IonLabel>{t(sortDirectionKey(choice.sort, true))}</IonLabel>
          </IonSegmentButton>
        </IonSegment>
      </IonItem>
      <IonItem>
        <IonCheckbox checked={first} labelPlacement="end" justify="start"
                     onIonChange={e => setFirst(e.detail.checked)}>{t('meterlist.sort_action_first')}</IonCheckbox>
      </IonItem>
      <IonButtons style={{justifyContent: "flex-end"}}>
        <IonButton onClick={onDismiss}>{t('meterlist.cancel')}</IonButton>
        <IonButton onClick={() => onApply(choice, first)}>{t('meterlist.apply')}</IonButton>
      </IonButtons>
    </IonList>
  )
}

export default MemberSortPopover
