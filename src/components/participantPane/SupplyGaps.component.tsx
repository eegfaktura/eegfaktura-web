import React, {FC, useId} from "react";
import {IonContent, IonIcon, IonPopover} from "@ionic/react";
import {informationCircleOutline} from "ionicons/icons";
import {SupplyGap} from "../../models/meteringpoint.model";
import {formatDate} from "../../util/DateFormat.util";
import {useLocale} from "../../store/hook/useLocale";

// days without supply of a metering point as the backend stored them (platform#310), read only; nothing without gaps.
// The info icon opens on click/tap like the balance help on the dashboard, so it also works on touch devices.
const SupplyGapsComponent: FC<{ gaps?: SupplyGap[] }> = ({gaps}) => {
  const {t} = useLocale("common")
  const trigger = `supply-gaps-help-${useId().replace(/:/g, "")}`
  if (!gaps || gaps.length === 0) return <></>
  return (
    <div style={{marginLeft: "20px", marginTop: "8px"}}>
      <h4 style={{display: "flex", alignItems: "center", gap: "8px"}}>
        {t("meteringPoint-supply-gaps")}
        <IonIcon id={trigger} icon={informationCircleOutline} aria-label={t("meteringPoint-supply-gaps_hint")}
                 style={{cursor: "pointer"}}/>
        <IonPopover trigger={trigger} triggerAction="click">
          <IonContent class="ion-padding">{t("meteringPoint-supply-gaps_hint")}</IonContent>
        </IonPopover>
      </h4>
      <div style={{fontSize: "0.85em"}}>{gaps.map(g => `${formatDate(g.from)} – ${formatDate(g.to)}`).join(" ; ")}</div>
    </div>
  )
}

export default SupplyGapsComponent
