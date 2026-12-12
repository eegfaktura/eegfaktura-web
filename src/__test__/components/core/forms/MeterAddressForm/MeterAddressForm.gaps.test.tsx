import {afterEach, describe, expect, it} from "vitest";
import {cleanup, render, screen} from "@testing-library/react";
import React from "react";
import {FormProvider, useForm} from "react-hook-form";
import "../../../../../util/I18n";
import MeterAddressFormElement from "../../../../../components/core/forms/MeterAddressForm/MeterAddressForm.element";
import {EegContext, EegState} from "../../../../../store/hook/Eeg.provider";
import {Metering} from "../../../../../models/meteringpoint.model";

// platform#310: the stored supply gaps are shown read only below "Aktiv ab"

const ctx = {tenant: "TE100100", eeg: undefined, isAdmin: true, isOwner: false, isUser: false,
  getTenants: () => [], setTenant: () => {}, refresh: async () => 1} as unknown as EegState
const LABEL = "Nicht in der Gemeinschaft (Versorgungslücken)"

const setup = (gaps?: { from: string, to: string }[]) => {
  const Form = () => {
    const methods = useForm<Metering>({defaultValues: {status: "ACTIVE", processState: "ACTIVE",
        participantState: {activeSince: "2026-01-01", gaps}} as unknown as Metering})
    return (
      <EegContext.Provider value={ctx}>
        <FormProvider {...methods}><MeterAddressFormElement/></FormProvider>
      </EegContext.Provider>)
  }
  render(<Form/>)
}

afterEach(cleanup)

describe("supply gaps in the metering point details", () => {
  it("lists each gap with its days", () => {
    setup([{from: "2026-10-12", to: "2026-10-31"}, {from: "2026-11-05", to: "2026-11-05"}])
    expect(screen.getByText(LABEL)).toBeTruthy()
    expect(screen.getByText("12.10.2026 – 31.10.2026")).toBeTruthy()
    expect(screen.getByText("05.11.2026 – 05.11.2026")).toBeTruthy()
  })

  it.each([[undefined], [[]]])("shows nothing without gaps (%j)", gaps => {
    setup(gaps as any)
    expect(screen.queryByText(LABEL)).toBeNull()
  })
})
