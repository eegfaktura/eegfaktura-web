import {createAsyncThunk} from "@reduxjs/toolkit";
import {featureKey} from "../states";
import {BillingConfig} from "../../../models/eeg.model";
import {Api} from "../../../service";

export const fetchBillingConfig = createAsyncThunk(
    `${featureKey}/fetch`,
    async (arg: {tenant: string}) => {
        const { tenant} = arg;
        const result = await Api.eegService.fetchBillingConfigByTenantId(tenant);
        return {billingConfig : result};
    }
);

export const createBillingConfig = createAsyncThunk(
    `${featureKey}/create`,
    async (arg: {tenant: string}) => {
        const { tenant} = arg;
        const result = await Api.eegService.createBillingConfig(tenant);
        return {billingConfig : result};
    }
);

export const updateBillingConfig = createAsyncThunk(
    `${featureKey}/update`,
    async (arg: {tenant: string, billingConfig: BillingConfig}) => {
        const { tenant, billingConfig} = arg;
        const result = await Api.eegService.updateBillingConfig(tenant, billingConfig);
        return {billingConfig : result};
    }
);

export const uploadImageBillingConfig = createAsyncThunk(
    `${featureKey}/uploadImage`,
    async (arg: {tenant: string, billingConfig : BillingConfig, imageType: 'logo' | 'footer', file: File}) => {
        const { tenant, billingConfig, imageType, file} = arg;
        const result = await Api.eegService.uploadImageBillingConfig(tenant, billingConfig, imageType, file);
        return {billingConfig : result};
    }
);

export const deleteImageBillingConfig = createAsyncThunk(
    `${featureKey}/deleteImage`,
    async (arg: {tenant: string, billingConfig : BillingConfig, imageType: 'logo' | 'footer'}) => {
        const { tenant, billingConfig, imageType} = arg;
        const result = await Api.eegService.deleteImageBillingConfig(tenant, billingConfig, imageType);
        return {billingConfig : result};
    }
);
