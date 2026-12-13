import React, {FC, useEffect, useMemo, useState} from "react";
import {useTranslation} from "react-i18next";
import {ReportNamedData, SelectedPeriod} from "../../models/energy.model";
import {Bar, ComposedChart, LabelList, Legend, Line, ResponsiveContainer, Text, Tooltip, XAxis, YAxis} from "recharts";
import {periodDisplayString, periodRange} from "../../util/Helper.util";
import {formatKwh} from "../../util/Number.util";
import {IonIcon, IonSpinner, useIonPopover} from "@ionic/react";
import {ActiveTenant} from "../../models/eeg.model";
import {EegParticipant} from "../../models/members.model";
import {Api} from "../../service";
import ChartProperties from "./ChartProperties.component";
import {settings} from "ionicons/icons";

import './LoadCurveReport.component.scss'
import {calcXAxisNameV2} from "./LoadCurveReport.functions";
import {LoadSharingData, transformData} from "./dashboard.functions";
import {BALANCE_WARN_COLOR, balanceTooltip, periodBalance, unbalancedBars} from "./Balance.functions";
import {
  GapValueMeter, gapBars, gapCheckRequest, gapTooltip, gapValueMeters, markedBars
} from "./GapMarks.functions";
import BalanceValue from "./BalanceValue.component";
import {DayBounds, dayToPeriod, periodToDay} from "./DayView.functions";
import {DayLoadCurveChart} from "./DayCharts.component";
import {NameType, ValueType} from "recharts/types/component/DefaultTooltipContent";

interface LoadSharingComponentProps {
  tenant: ActiveTenant;
  report: ReportNamedData[] | undefined;
  activePeriod: SelectedPeriod;
  energyDate: { begin: string, end: string };
  dayRange?: DayBounds
  participants?: EegParticipant[]   // for the check for values in supply gaps (platform#310)
}

const EMPTY_LOAD_CURVE_DATA = {} as LoadSharingData

const LoadSharingComponent: FC<LoadSharingComponentProps> = ({tenant, report, activePeriod, energyDate, dayRange, participants}) => {
  const {t} = useTranslation()
  const gapValuesLabel = t("supplyGapCheck.values_label")

  const [data, setData] = useState<LoadSharingData[]>([EMPTY_LOAD_CURVE_DATA] as LoadSharingData[])
  const [selectedPeriod, setSelectedPeriod] = useState<SelectedPeriod>(activePeriod)
  const [loading, dismissLoading] = useState<boolean>(false);

  useEffect(() => {
    setData(transformData(report, calcXAxisNameV2))
  }, [report]);

  useEffect(() => {
    setSelectedPeriod(activePeriod)
  }, [activePeriod]);

  // Values inside a supply gap (platform#310): only when the period overlaps a gap of a metering point, and only for
  // those metering points. The day view has its own chart and is not checked.
  const [gapStart, gapEnd] = useMemo(() => selectedPeriod ? periodRange(selectedPeriod) : [new Date(), new Date()], [selectedPeriod])
  const gapRequest = useMemo(() =>
    selectedPeriod && selectedPeriod.type !== 'D' && participants ? gapCheckRequest(participants, gapStart, gapEnd) : undefined,
    [participants, selectedPeriod, gapStart, gapEnd])
  const gapRequestKey = JSON.stringify(gapRequest)
  const [gapCheck, setGapCheck] = useState<{ meters: GapValueMeter[], failed: boolean }>({meters: [], failed: false})
  useEffect(() => {
    setGapCheck({meters: [], failed: false})
    if (!gapRequest) return
    let cancelled = false   // an answer for a period that is no longer shown is dropped
    const controller = new AbortController()
    Api.energyService.fetchBillingCheck(tenant, gapRequest, controller.signal)
      .then(res => { if (!cancelled) setGapCheck({meters: gapValueMeters(gapRequest, res), failed: false}) })
      .catch(() => { if (!cancelled) setGapCheck({meters: [], failed: true}) })
    return () => { cancelled = true; controller.abort() }
  }, [gapRequestKey, tenant.ecId]);

  const [properties, dismiss] = useIonPopover(ChartProperties, {
    periods: energyDate, //{begin: "01.01.2023 00:00:0000", end: moment().format("DD.MM.YYYY HH:mm:ss")},
    selectedPeriod: selectedPeriod,
    dayRange: dayRange,
    onDismiss: (data: SelectedPeriod, role: string) => { dismiss(data, role)},
  });

  const onSelectionChanged = async (selectedPeriod: SelectedPeriod) => {
    if (selectedPeriod?.type === 'D') {   // "Tag": only this card switches to the day view
      setSelectedPeriod(selectedPeriod)
      return
    }
    if (selectedPeriod) {
      dismissLoading(true)
      Api.energyService.fetchLoadCurveReportV2(tenant, selectedPeriod).then((d) => {
        dismissLoading(false)
        d !== null && setData(transformData(d, calcXAxisNameV2))
      }).catch(() => {
        dismissLoading(false)
        setData([EMPTY_LOAD_CURVE_DATA] as LoadSharingData[])
      })
      setSelectedPeriod(selectedPeriod)
    }
  }

  const renderLegend = (props: any) => {
    const {payload} = props;
    return (
      <ul>
        {
          payload.map((entry: any, index: any) => (
            <li key={`item-${index}`}>{entry.value}</li>
          ))
        }
      </ul>
    );
  }

  const tooltipFormater = (arg: ValueType, name: NameType, props: any) => {
    switch (name) {
      case 'Abnehmer':
      case 'Einspeiser':
        return Number(arg)
      case 'Bilanzdifferenz':
        return balanceTooltip(Number(arg), props?.payload?.days ?? 1)
      case gapValuesLabel:
        return gapTooltip(props?.payload?.gapPoints)
      default:
        return formatKwh(Number(arg))
    }
  }

  const openProperties = (e: any) => properties({
    event: e,
    onDidDismiss: (e: CustomEvent) => onSelectionChanged(e.detail.data),
    cssClass: "property-popover"
  })

  const balance = periodBalance(data)
  // per bar: its axis label red and bold, and a "!" above its production bar (recharts drops labels that do not fit,
  // e.g. 31 days on a narrow card), when the bar's Bilanzdifferenz is more than rounding
  // or values in a supply gap
  const gaps = useMemo(() => gapBars(data, gapCheck.meters, gapStart, gapEnd), [data, gapCheck, gapStart, gapEnd])
  const marked = markedBars(unbalancedBars(data), gaps)
  const chartData = useMemo(() => data.map(d => gaps.has(d.name) ? {...d, gapCount: 1, gapPoints: gaps.get(d.name)} : d), [data, gaps])
  const renderTick = (props: any) => {
    const isMarked = marked.has(props.payload.value)
    return <Text {...props} fill={isMarked ? BALANCE_WARN_COLOR : props.fill} fontWeight={isMarked ? "bold" : undefined}>
      {props.payload.value}</Text>
  }
  const renderMark = (props: any) => marked.has(props.value)
    ? <text className="balance-mark" x={props.x + props.width / 2} y={props.y - 4} textAnchor="middle" fontSize={12}
            fontWeight="bold" fill={BALANCE_WARN_COLOR}>!</text>
    : null

  if (selectedPeriod?.type === 'D' && dayRange) {
    return <DayLoadCurveChart tenant={tenant} day={periodToDay(selectedPeriod, dayRange)} bounds={dayRange}
                         onDayChange={(d) => setSelectedPeriod(dayToPeriod(d))} onProperties={openProperties}/>
  }

  if (!selectedPeriod || loading) {
    return <div style={{height: "100%", display: "flex"}}><IonSpinner
      style={{margin: "auto", height: "48px", width: "48px"}}></IonSpinner></div>
  }

  return (
    <div style={{position: "relative", height: "100%", width: "100%"}}>
      <div style={{
        position: "absolute",
        top: "4px",
        right: "4px",
        height: "26px",
        width: "26px",
        fontSize: "24px",
        cursor: "pointer"
      }}>
        <IonIcon icon={settings} size="32px" color="primary" onClick={openProperties}></IonIcon>
      </div>
      <div style={{display: "flex", flexFlow: "column", height: "100%"}}>
        <div style={{textAlign: "center", margin: "6px"}}>
          <div style={{fontSize: "24px"}}>Lastverlauf</div>
          <div style={{fontSize: "14px"}}>Zeitraum: {periodDisplayString(selectedPeriod)}</div>
          {balance && (
            <div style={{fontSize: "12px"}}><BalanceValue difference={balance.difference} days={balance.days}
                                                          unbalanced={balance.unbalanced} marked={marked.size}
                                                          gapMeters={gapCheck.meters}/></div>
          )}
          {gapCheck.failed && <div style={{fontSize: "12px"}}>{t("supplyGapCheck.check_failed")}</div>}
        </div>
        <div style={{display: "flex", flexFlow: "column", height: "100%", margin: "16px"}}>
          <div className={"eeg-card-chart eeg-card-border"}
               style={{flex: "1", width: "100%", height: "100%", minHeight: "100px"}}>
            <ResponsiveContainer width="100%" height={"100%"} minHeight={300} minWidth={100}>
              <ComposedChart width={600} height={400} data={chartData} margin={{top: 15, right: 15, bottom: 5, left: 0}}>
                <YAxis yAxisId="left" orientation="left" fontSize={10} unit={" kWh"}/>
                <YAxis yAxisId="right" orientation="right" stroke="#82ca9d" fontSize={10} unit={""}/>
                <XAxis dataKey="name" angle={315} tickMargin={5} fontSize={10} tick={renderTick}/>
                <YAxis yAxisId="balance" hide/>
                <Tooltip formatter={tooltipFormater}/>
                <Legend align={'center'} verticalAlign={'bottom'} height={20} wrapperStyle={{fontSize: "10px"}}/>
                <Bar yAxisId="left" name="EEG" stackId="a" dataKey="distributed" fill="#0AF2D3"/>
                <Bar yAxisId="left" name="EVU" stackId="a" dataKey="consumed" fill="#F20A5E"/>
                <Bar yAxisId="left" name="Erzeugt" dataKey="produced" fill="#2B6860">
                  {(balance || gaps.size > 0) && <LabelList dataKey="name" content={renderMark}/>}
                </Bar>
              <Line yAxisId="right" type="monotone" name="Abnehmer" dataKey="cntCons" stroke="#ff7300" />
              <Line yAxisId="right" type="monotone" name="Einspeiser" dataKey="cntProd" stroke="#456035FF" />
              {/* not drawn (decision 25.10.2026: number only); carries the value of each bar into the tooltip */}
              {balance &&
                <Line yAxisId="balance" name="Bilanzdifferenz" dataKey="balance" stroke="none" dot={false}
                      activeDot={false} legendType="none" isAnimationActive={false}/>}
              {gaps.size > 0 &&
                <Line yAxisId="balance" name={gapValuesLabel} dataKey="gapCount" stroke="none" dot={false}
                      activeDot={false} legendType="none" isAnimationActive={false}/>}
            </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoadSharingComponent