import {BillingConfig} from "../models/eeg.model";

// platform#252 / #305: an older billing does not send the two settings; its behaviour is the default
export const ccToEegOf = (c: Pick<BillingConfig, 'ccToEeg'>): boolean => c.ccToEeg ?? false
export const printIssuerPhoneOf = (c: Pick<BillingConfig, 'printIssuerPhone'>): boolean => c.printIssuerPhone ?? true

// the config to save for a clicked switch
export const billingToggle = (c: BillingConfig, name: 'ccToEeg' | 'printIssuerPhone', checked: boolean): BillingConfig =>
  ({...c, [name]: checked})
