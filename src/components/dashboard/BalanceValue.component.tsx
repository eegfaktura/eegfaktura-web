import React, {FC, useId} from "react";
import {IonContent, IonIcon, IonPopover} from "@ionic/react";
import {helpCircleOutline} from "ionicons/icons";
import {BALANCE_HELP, BALANCE_WARN_COLOR, balanceText, isBalanced} from "./Balance.functions";
import {useTranslation} from "react-i18next";
import {GapValueMeter} from "./GapMarks.functions";
import {formatDayRanges} from "../participantPane/BillingCheck.functions";

// "Bilanzdifferenz …" (red and bold when not balanced) with a help icon; the help opens on click/tap, so it also
// works on touch devices. With values in a supply gap the help lists the metering points and days.
const BalanceValue: FC<{ difference: number, days: number, unbalanced?: number, marked?: number, gapMeters?: GapValueMeter[] }> =
  ({difference, days, unbalanced = 0, marked, gapMeters = []}) => {
  const {t} = useTranslation()
  const trigger = `balance-help-${useId().replace(/:/g, "")}`
  return (
    <span style={{display: "inline-flex", alignItems: "center", gap: "4px"}}>
      <span style={isBalanced(difference, days) && (marked ?? unbalanced) === 0 ? undefined : {color: BALANCE_WARN_COLOR, fontWeight: "bold"}}>
        {balanceText(difference, days, unbalanced, marked)}
      </span>
      <IonIcon id={trigger} icon={helpCircleOutline} aria-label="Erklärung Bilanzdifferenz" style={{cursor: "pointer"}}/>
      <IonPopover trigger={trigger} triggerAction="click">
        <IonContent class="ion-padding">
          {BALANCE_HELP}
          {gapMeters.length > 0 && (
            <p>{t("supplyGapCheck.help")}{gapMeters.map(m => <span key={m.meteringPoint}><br/>{m.meteringPoint}: {formatDayRanges(m.days)}</span>)}</p>
          )}
        </IonContent>
      </IonPopover>
    </span>
  )
}

export default BalanceValue
