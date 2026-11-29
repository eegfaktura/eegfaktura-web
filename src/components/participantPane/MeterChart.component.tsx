import React, {FC, useEffect, useRef, useState} from "react";
import {IonSpinner} from "@ionic/react";
import MeterChartNavbarComponent from "./MeterChartNavbar.component";
import {Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis} from "recharts";
import {
  EnergySeries,
  MeterEnergySeries,
  MeterReport,
  ParticipantReport,
  RawDataResult,
  SelectedPeriod
} from "../../models/energy.model";
import {calcXAxisName, dayOfYearToDate} from "../../util/Helper.util";
import {formatKwh} from "../../util/Number.util";
import {Metering} from "../../models/meteringpoint.model";
import {EegParticipant} from "../../models/members.model";
import {transformMeterReportToEnergySeries} from "../../util/ReportHelper";
import {Api} from "../../service";
import {ActiveTenant} from "../../models/eeg.model";
import {useAppSelector} from "../../store";
import {energyReportLoadingSelector} from "../../store/energy";

interface MeterChartComponentProps {
  tenant: ActiveTenant
  report: MeterEnergySeries
  activePeriod: SelectedPeriod
  selectedMeter: Metering
  selectedParticipant: EegParticipant
}

const periodKey = (p: SelectedPeriod) => `${p.type}/${p.year}/${p.segment}`

const MeterChartComponent: FC<MeterChartComponentProps> = ({tenant, report, activePeriod, selectedMeter, selectedParticipant}) => {

  const [activeEnergySeries, setActiveEnergySeries] = useState<MeterEnergySeries>(report)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  // the community report is loading: until it is there, "report" still holds the values of the former period
  const communityLoading = useAppSelector(energyReportLoadingSelector)
  // the period chosen last (platform#288): the chart shows it, an answer for an earlier one is dropped
  const [chosenKey, setChosenKey] = useState(periodKey(activePeriod))
  const pending = useRef<AbortController>()
  // periods loaded while this metering point is shown: switching back does not ask the server again
  const loaded = useRef(new Map<string, MeterEnergySeries>())
  // the navbar keeps the selection callback of an earlier render (useCallback): it reads the current values here
  const latest = useRef({report, communityLoading})
  latest.current = {report, communityLoading}

  const cancel = () => {
    pending.current?.abort()
    pending.current = undefined
    setLoading(false)
    setFailed(false)
  }

  // the community period changed elsewhere: the navbar goes back to it, and so does the chart
  useEffect(() => {
    cancel()
    setChosenKey(periodKey(activePeriod))
  }, [activePeriod]);

  // a new community report: periods loaded before may have changed
  useEffect(() => {
    loaded.current = new Map()
  }, [report]);

  // the community report is shown while its period is chosen, once it is there
  useEffect(() => {
    if (!communityLoading && chosenKey === periodKey(report.period)) setActiveEnergySeries(report)
  }, [report, communityLoading, chosenKey]);

  useEffect(() => () => pending.current?.abort(), [])

  // useIonViewWillEnter( () => {
  //   return false
  // })

  const transformRawToEnergySeries = (raw: RawDataResult): EnergySeries[] => {
    // 96 × 15-min slots, indexed 0..95 by minutes-of-day. Missing slots stay 0.
    const slots: EnergySeries[] = Array.from({length: 96}, (_, i) => ({
      segmentIdx: i, allocated: 0, consumed: 0
    }))
    raw.data.forEach(d => {
      const date = new Date(d.ts)
      const slot = date.getHours() * 4 + Math.floor(date.getMinutes() / 15)
      if (slot < 0 || slot > 95) return
      if (raw.direction === 'CONSUMPTION') {
        // value = [Consumed, Allocated, Distributed] → allocated=Distributed (EEG), consumed=Consumed-Distributed (EVU)
        const consumed = d.value[0] ?? 0
        const distributed = d.value[2] ?? 0
        slots[slot].allocated = distributed
        slots[slot].consumed = Math.max(0, consumed - distributed)
      } else {
        // value = [Produced, Allocation] → allocated=Produced-Allocation (eigen/extern), consumed=Allocation (an EEG)
        const produced = d.value[0] ?? 0
        const allocation = d.value[1] ?? 0
        slots[slot].allocated = Math.max(0, produced - allocation)
        slots[slot].consumed = allocation
      }
    })
    return slots
  }

  const fetchDaySeries = async (selectedPeriod: SelectedPeriod, signal: AbortSignal): Promise<MeterEnergySeries> => {
    const dayStart = dayOfYearToDate(selectedPeriod.year, selectedPeriod.segment)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1)
    const raw = await Api.energyService.fetchRawV2(tenant, dayStart.getTime(), dayEnd.getTime(),
      [selectedMeter.meteringPoint], signal)
    const meterRaw = raw[selectedMeter.meteringPoint]
    const series = meterRaw ? transformRawToEnergySeries(meterRaw) :
      Array.from({length: 96}, (_, i) => ({segmentIdx: i, allocated: 0, consumed: 0} as EnergySeries))
    return {series, period: selectedPeriod}
  }

  const updateSeries = async (selectedPeriod: SelectedPeriod, signal: AbortSignal): Promise<MeterEnergySeries> => {
    if (!selectedParticipant || !selectedMeter) return activeEnergySeries
    if (selectedPeriod.type === 'D') {
      return fetchDaySeries(selectedPeriod, signal)
    }
    return Api.energyService.fetchReportV2(tenant, selectedPeriod.year, selectedPeriod.segment, selectedPeriod.type,
      [{
        participantId: selectedParticipant.id,
        meters: [
          {
            meterId: selectedMeter.meteringPoint,
            meterDir: selectedMeter.direction,
            from: selectedMeter.participantState
              ? new Date(selectedMeter.participantState.activeSince).getTime()
              : new Date().getTime(),
            until: selectedMeter.participantState
              ? new Date(selectedMeter.participantState.inactiveSince).getTime()
              : new Date().getTime(),
          } as MeterReport]
      } as ParticipantReport], signal)
      .then(res => {
        if (res.participantReports.length !== 1) {
          throw new Error("Keine Daten gefunden")
        }
        return res.participantReports[0]
      })
      .then(rep => transformMeterReportToEnergySeries(rep.meters[0]))
      .then(s => ({series: s, period: selectedPeriod} as MeterEnergySeries))
  }


  const onMeterPeriodSelectionChanged = (selectedPeriod: SelectedPeriod) => {
    const key = periodKey(selectedPeriod)
    const {report, communityLoading} = latest.current
    cancel()
    setChosenKey(key)
    if (key === periodKey(report.period)) {
      // the community report: shown by the effect above, now or once it is there
      if (!communityLoading) setActiveEnergySeries(report)
      return
    }
    const known = loaded.current.get(key)
    if (known) {
      setActiveEnergySeries(known)
      return
    }
    const request = new AbortController()
    pending.current = request
    setLoading(true)
    updateSeries(selectedPeriod, request.signal)
      .then(r => {
        if (request.signal.aborted) return
        loaded.current.set(key, r)
        setActiveEnergySeries(r)
      })
      .catch(() => {
        if (!request.signal.aborted) setFailed(true)
      })
      .finally(() => {
        if (pending.current === request) {
          pending.current = undefined
          setLoading(false)
        }
      })
  }

  // the community period is chosen, its report is still loading
  const waitsForCommunity = communityLoading && chosenKey === periodKey(report.period)

  return (
    // activePeriod && activeEnergySeries && activeEnergySeries.series && activeEnergySeries.series.length > 0 &&
    <div>
      <div style={{marginLeft: "20px"}}>
        <h4>Energiedaten</h4>
        <MeterChartNavbarComponent
          activePeriod={activePeriod}
          selectedMeterId={selectedMeter.meteringPoint}
          onSelectionChanged={onMeterPeriodSelectionChanged}/>
      </div>
      {/* one line of fixed height, so the chart does not move while loading */}
      <div style={{display: "flex", alignItems: "center", gap: "8px", marginLeft: "20px", minHeight: "24px"}}>
        {(loading || waitsForCommunity) && <>
          <IonSpinner name="crescent" style={{width: "16px", height: "16px"}}/>
          <span>Energiedaten werden geladen …</span>
        </>}
        {failed && <span style={{color: "var(--ion-color-danger)"}}>Energiedaten konnten nicht geladen werden.</span>}
      </div>
      <div style={{height: "200px", width: "100%", opacity: loading || waitsForCommunity || failed ? 0.4 : 1}}>
        <ResponsiveContainer width="90%" height={200}>
          {activeEnergySeries.period.type === 'D' ? (
            <LineChart
              data={activeEnergySeries.series.map((e) => ({
                name: calcXAxisName(e.segmentIdx, activeEnergySeries.period),
                distributed: e.allocated,
                consumed: e.consumed
              }))}
              margin={{top: 5, right: 30, left: 20, bottom: 5}}
            >
              <CartesianGrid strokeDasharray="3 3"/>
              {/* Responsive tick density: a fixed interval crowds the labels on
                  narrow screens (overlap on mobile) while fitting on wide ones.
                  preserveStart + minTickGap keeps evenly-spaced labels that fit
                  the width. (preserveStartEnd would force the last label (23:45)
                  and leave an uneven gap before it.) */}
              <XAxis dataKey="name" interval="preserveStart" minTickGap={20} fontSize={10}/>
              <YAxis fontSize={10} unit={" kWh"}/>
              <Tooltip formatter={(value) => formatKwh(Number(value))}/>
              <Legend/>
              <Line name="EEG" type="monotone" dataKey="distributed" stroke="#82ca9d" dot={false} strokeWidth={2}/>
              <Line name="EVU" type="monotone" dataKey="consumed" stroke="#8884d8" dot={false} strokeWidth={2}/>
            </LineChart>
          ) : (
            <BarChart
              width={500}
              height={300}
              data={activeEnergySeries.series.map((e) => ({
                name: calcXAxisName(e.segmentIdx, activeEnergySeries.period),
                distributed: e.allocated,
                consumed: e.consumed
              }))}
              margin={{top: 5, right: 30, left: 20, bottom: 5}}
              barCategoryGap={0}
              barGap={1}
            >
              <CartesianGrid strokeDasharray="3 3"/>
              <XAxis dataKey="name"/>
              <YAxis fontSize={10} unit={" kWh"}/>
              <Tooltip formatter={(value) => formatKwh(Number(value))}/>
              <Legend/>
              <Bar name="EEG" dataKey="distributed" fill="#82ca9d"/>
              <Bar name="EVU" dataKey="consumed" fill="#8884d8"/>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default MeterChartComponent