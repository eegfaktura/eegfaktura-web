import {createEntityAdapter, EntityState} from "@reduxjs/toolkit";
import {EnergyMeta, ParticipantReport, SelectedPeriod} from "../../../models/energy.model";

export const featureKey = 'energy';

export interface EnergyEntitieState {
  meta: EntityState<EnergyMeta, string>
  participantReports: EntityState<ParticipantReport, string>
  selectedPeriod: SelectedPeriod | undefined
  totalProduction: number
  totalConsumption: number
  // requestId of the latest fetchEnergyReportV2: an older response that arrives later is ignored (platform#174)
  reportRequestId?: string
  // reason of the failed latest report load; undefined while it loads or after it worked (261024-ca6)
  reportError?: string
  // the latest report load is still running (platform#189: no billing run before the period's report is loaded)
  reportLoading?: boolean
}

export const metaAdapter = createEntityAdapter<EnergyMeta, string>({
  selectId: (meta) => meta.name
});

export const participantReportAdapter = createEntityAdapter<ParticipantReport, string>({
  selectId: (report) => report.participantId
})

export const initialState: EnergyEntitieState = {
  meta: metaAdapter.getInitialState({isFetching: false}),
  participantReports: participantReportAdapter.getInitialState(),
  selectedPeriod: undefined,
  totalConsumption: 0,
  totalProduction: 0,
};
