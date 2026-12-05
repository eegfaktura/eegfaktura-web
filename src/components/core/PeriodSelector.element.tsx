import React, {FC, useMemo} from "react";
import {IonSelect, IonSelectOption, SelectCustomEvent} from "@ionic/react";
import {SelectedPeriod} from "../../models/energy.model";
import {calcCurrentPeriod, periodDisplayString, yearMonth} from "../../util/Helper.util";

import "./PeriodSelector.element.scss"
import {generatePeriodOptions} from "../../util/PeriodHelper.functions";

interface PeriodSelectorElementProps {
  periods: {begin: string, end: string};
  activePeriod: SelectedPeriod | undefined;
  onUpdatePeriod: (selectedPeriod: SelectedPeriod) => void;
}

const PeriodSelectorElement: FC<PeriodSelectorElementProps> = ({periods, activePeriod, onUpdatePeriod}) => {


  const periodOptions = useMemo(() => {
    if (!(periods && activePeriod)) return [] as SelectedPeriod[]
    const [beginMonth, beginYear] = yearMonth(periods.begin)
    let [endMonth, endYear] = yearMonth(periods.end)

    // months are 1-based here (DD.MM.YYYY), Date#getMonth() is 0-based
    endYear = endYear || new Date().getFullYear()
    endMonth = endMonth || new Date().getMonth() + 1

    const options = generatePeriodOptions(activePeriod.type, endMonth, endYear, beginMonth, beginYear)

    const c = calcCurrentPeriod(activePeriod)
    if (options.filter(o => o.segment === c.segment && o.year === c.year).length === 0) {
      options.unshift(c)
    }
    return options
  }, [activePeriod, periods])

  const usedPeriod = activePeriod
    ? periodOptions.findIndex((p) => p.year === activePeriod.year && p.segment === activePeriod.segment) + 1
    : 0

  const onChange = (e: SelectCustomEvent<number>) => {
    const idx = e.detail.value;
    if (idx && idx > 0) {
      onUpdatePeriod(periodOptions[idx - 1]);
    }
  }

  return (
      <IonSelect interface="popover" justify="space-between" className="select-box" value={usedPeriod} defaultValue={0} onIonChange={onChange} style={{minHeight: "0"}}>
        {periodOptions.map((o, idx) => (
          <IonSelectOption key={idx} value={idx + 1}>{periodDisplayString(o)}</IonSelectOption>
        ))}
      </IonSelect>
  )
}

export default PeriodSelectorElement;