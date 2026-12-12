import React, {FC} from "react";
import {SupplyGap} from "../../models/meteringpoint.model";
import {formatDate} from "../../util/DateFormat.util";
import {useLocale} from "../../store/hook/useLocale";

// days without supply of a metering point as the backend stored them (platform#310), read only; nothing without gaps
const SupplyGapsComponent: FC<{ gaps?: SupplyGap[] }> = ({gaps}) => {
  const {t} = useLocale("common")
  if (!gaps || gaps.length === 0) return <></>
  return (
    <div style={{marginLeft: "20px", marginTop: "8px"}}>
      <h4>{t("meteringPoint-supply-gaps")}</h4>
      <div style={{fontSize: "0.85em"}}>{gaps.map(g => `${formatDate(g.from)} – ${formatDate(g.to)}`).join(" ; ")}</div>
    </div>
  )
}

export default SupplyGapsComponent
