import {createAsyncThunk} from "@reduxjs/toolkit";
import {featureKey} from "../states";
import {Api} from "../../../service";

export const fetchBillingRun = createAsyncThunk(
    `${featureKey}/fetchBillingRun`,
    async (arg: {tenant: string, clearingPeriodType: string, clearingPeriodIdentifier: string}) => {
        const { tenant, clearingPeriodType, clearingPeriodIdentifier} = arg;
        const result = await Api.eegService.fetchBillingRun(tenant, clearingPeriodType, clearingPeriodIdentifier);
        return {billingRunList : result};
    }
);

export const fetchBillingRunById = createAsyncThunk(
    `${featureKey}/fetchBillingRunById`,
    async (arg: {tenant: string, billingRunId: string}) => {
        const { tenant, billingRunId} = arg;
        const result = await Api.eegService.fetchBillingRunById(tenant, billingRunId);
        return {billingRun : result};
    }
);

export const billingRunSendmail = createAsyncThunk(
    `${featureKey}/sendBilling`,
    async (arg: {tenant: string, billingRunId: string}) => {
        const { tenant, billingRunId} = arg;
        const result = await Api.eegService.billingRunSendmail(tenant, billingRunId);
        return {billingRun : result};
    }
);
