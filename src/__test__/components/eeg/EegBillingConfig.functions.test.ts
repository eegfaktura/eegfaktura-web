import {describe, expect, it} from "vitest";
import {BillingConfig} from "../../../models/eeg.model";
import {billingToggle, ccToEegOf, printIssuerPhoneOf} from "../../../components/EegBillingConfig.functions";

describe("billing settings ccToEeg and printIssuerPhone (platform#252, #305)", () => {
  it("treats a missing field of an older billing as the default (off / on)", () => {
    expect(ccToEegOf({})).toBe(false)
    expect(printIssuerPhoneOf({})).toBe(true)
  })

  it("takes the value billing sends", () => {
    expect(ccToEegOf({ccToEeg: true})).toBe(true)
    expect(printIssuerPhoneOf({printIssuerPhone: false})).toBe(false)
  })

  it("changes only the clicked switch", () => {
    const c = {id: "bc1", footerText: "x", ccToEeg: false} as BillingConfig
    expect(billingToggle(c, "printIssuerPhone", false)).toEqual({...c, printIssuerPhone: false})
    expect(billingToggle(c, "ccToEeg", true)).toEqual({...c, ccToEeg: true})
  })
})
