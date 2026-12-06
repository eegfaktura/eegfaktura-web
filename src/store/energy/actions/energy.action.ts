import {createAction, createAsyncThunk} from "@reduxjs/toolkit";
import {featureKey} from "../states/energy.state";
import {MeteringEnergyGroupType} from "../../../models/meteringpoint.model";
import {ParticipantReport, SelectedPeriod} from "../../../models/energy.model";
import {Api} from "../../../service";
import {ActiveTenant} from "../../../models/eeg.model";


export const fetchEnergyReportV2 = createAsyncThunk(
  `${featureKey}/fetch/v2`,
  async (arg: { tenant: ActiveTenant, year: number, segment: number, type: string, participants: ParticipantReport[]}) => {
    const { participants, tenant, year, segment, type } = arg;
    const result = await Api.energyService.fetchReportV2(tenant, year, segment, type, participants);
    return { report: result };
  }
)

export const setSelectedPeriod = createAction<SelectedPeriod>(`${featureKey}/selectPeriod`);

export const clearEnergyState = createAction(`${featureKey}/clearState`)