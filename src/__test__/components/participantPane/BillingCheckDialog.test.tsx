import {describe, expect, it, vi} from "vitest";
import {fireEvent, render, screen, waitFor} from "@testing-library/react";
import {BillingCheckDialog, gapValueText} from "../../../components/participantPane/BillingCheck.dialog";
import {Api} from "../../../service";
import {ActiveTenant} from "../../../models/eeg.model";
import {SelectedPeriod} from "../../../models/energy.model";
import {stubApi} from "../../test-utils";
import i18n from "../../../util/I18n";

const tenant = {tenant: "RC100100", ecId: "AT00800000000RC100100000000000001", rcNr: "RC100100"} as ActiveTenant
const period = {type: "YM", year: 2026, segment: 9} as SelectedPeriod

describe("BillingCheckDialog buttons (pilot feedback 20.10.2026)", () => {
  it("keeps the run disabled while the check runs, then enables it; „Abbrechen“ cancels", async () => {
    let resolve: (v: unknown) => void = () => {}
    stubApi({energyService: {fetchBillingCheck: vi.fn(() => new Promise(r => { resolve = r }))} as unknown as typeof Api.energyService})
    const onDismiss = vi.fn()
    render(<BillingCheckDialog mode="billing" tenant={tenant} period={period} participants={[]} rates={{}} onDismiss={onDismiss}/>)

    const running = screen.getByText("Prüfung läuft …").closest("ion-button")!
    expect(running.getAttribute("disabled")).toBe("true")

    resolve({periodStart: 0, periodEnd: 0, meters: [], totals: {produced: 0, consumed: 0, allocated: 0, selfCovered: 0, surplus: 0}})
    await waitFor(() => expect(screen.getByText("Abrechnung durchführen")).toBeTruthy())
    expect(screen.getByText("Abrechnung durchführen").closest("ion-button")!.getAttribute("disabled")).toBe("false")

    fireEvent.click(screen.getByText("Abbrechen"))
    expect(onDismiss).toHaveBeenCalledWith(null, 'cancel')
  })

  it("enables the run also when the check fails (result „nicht geprüft“)", async () => {
    stubApi({energyService: {fetchBillingCheck: vi.fn(() => Promise.reject(new Error("down")))} as unknown as typeof Api.energyService})
    render(<BillingCheckDialog mode="preview" tenant={tenant} period={period} participants={[]} rates={{}} onDismiss={vi.fn()}/>)
    await waitFor(() => expect(screen.getByText(/Vorschau erstellen/)).toBeTruthy())
    expect(screen.getByText(/Vorschau erstellen/).closest("ion-button")!.getAttribute("disabled")).toBe("false")
  })
})

describe("gap value warning", () => {
  it("names the metering point and the days as ranges", () => {
    const meter = {participantName: "Max Muster", meteringPoint: "AT001", equipmentName: "Haus", direction: 'CONSUMPTION',
      activeSince: 0, inactiveSince: 0} as any
    const finding = {meter, days: ["2026-10-12", "2026-10-13", "2026-10-14", "2026-10-20"]}
    expect(gapValueText(i18n.getFixedT("de", "common"), finding))
      .toBe("Max Muster – Haus – AT001: Werte in einer Versorgungslücke (12.10.–14.10., 20.10.) – vor der Abrechnung klären")
    expect(gapValueText(i18n.getFixedT("en", "common"), finding))
      .toBe("Max Muster – Haus – AT001: values in a supply gap (12.10.–14.10., 20.10.) – clarify before billing")
  })

  it("has the same supplyGapCheck keys in de and en", () => {
    const keys = ["values_label", "check_failed", "help", "not_checked", "row_title", "row_findings", "row_none", "finding"]
    for (const lng of ["de", "en"]) keys.forEach(k => expect(i18n.exists(`supplyGapCheck.${k}`, {lng, ns: "common"})).toBe(true))
  })
})
