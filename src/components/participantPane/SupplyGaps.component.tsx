import React, {FC, useState} from "react";
import {IonButton, IonIcon, IonNote} from "@ionic/react";
import {informationCircleOutline} from "ionicons/icons";
import {SupplyGap} from "../../models/meteringpoint.model";
import {formatDate} from "../../util/DateFormat.util";
import {useLocale} from "../../store/hook/useLocale";

// days without supply of a metering point as the backend stored them (platform#310), read only; nothing without gaps
const SupplyGapsComponent: FC<{ gaps?: SupplyGap[] }> = ({gaps}) => {
  const {t} = useLocale("common")
  const [hint, setHint] = useState(false)
  if (!gaps || gaps.length === 0) return <></>
  return (
    <div style={{marginLeft: "20px", marginTop: "8px"}}>
      <h4 style={{display: "flex", alignItems: "center"}}>
        {t("meteringPoint-supply-gaps")}
        {/* since when gaps are recorded: on demand, a tap works on phones too (a tooltip alone would not) */}
        <IonButton fill="clear" size="small" title={t("meteringPoint-supply-gaps_hint")}
                   aria-label={t("meteringPoint-supply-gaps_hint")} onClick={() => setHint(shown => !shown)}>
          <IonIcon slot="icon-only" icon={informationCircleOutline}/>
        </IonButton>
      </h4>
      {hint && <IonNote className="ion-text-wrap" style={{display: "block", marginBottom: "4px"}}>{t("meteringPoint-supply-gaps_hint")}</IonNote>}
      <div style={{fontSize: "0.85em"}}>{gaps.map(g => `${formatDate(g.from)} – ${formatDate(g.to)}`).join(" ; ")}</div>
    </div>
  )
}

export default SupplyGapsComponent
