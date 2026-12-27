import {beforeEach, describe, expect, it, vi} from "vitest";
import {act, fireEvent, waitFor} from "@testing-library/react";
import {renderWithProviders, stubApi} from "../../test-utils";

const toaster = vi.fn()
const alert = vi.fn()
vi.mock("@ionic/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ionic/react")>()),
  useIonToast: () => [toaster],
  useIonAlert: () => [alert],
  // ion-img loads its image in a timer (IntersectionObserver fallback) that fired after jsdom's teardown:
  // „requestAnimationFrame is not defined“ ended the run with an error now and then. A plain img instead.
  IonImg: ({src, alt}: {src?: string, alt?: string}) => <img src={src} alt={alt}/>,
}))

import EegBillingConfigCardComponent from "../../../components/EegBillingConfigCard.component";
import {Api} from "../../../service";
import {EegContext} from "../../../store/hook/Eeg.provider";

const config = {id: "bc1", tenantId: "TE100200", footerText: "alt", headerImageFileDataId: "img1"}

const changeFooter = async (container: HTMLElement) => {
  const input = container.querySelector('ion-input[name="footerText"]') as HTMLIonInputElement
  await act(async () => {
    input.value = "neu"
    input.dispatchEvent(new CustomEvent("ionInput", {detail: {value: "neu"}}))
  })
  await act(async () => { fireEvent.blur(container.querySelector("form")!) })
}

const toasts = () => toaster.mock.calls.map(c => c[0])

describe("EegBillingConfigCard (261024-ca15)", () => {
  beforeEach(() => {
    toaster.mockReset()
    alert.mockReset()
    vi.stubGlobal("URL", Object.assign(URL, {createObjectURL: () => "blob:logo"}))
    stubApi({eegService: {
      fetchBillingConfigByTenantId: vi.fn().mockResolvedValue(config),
      getImageBillingConfig: vi.fn().mockResolvedValue(new Blob()),
      updateBillingConfig: vi.fn().mockRejectedValue(new Error("Bad Gateway")),
      deleteImageBillingConfig: vi.fn().mockResolvedValue({...config, headerImageFileDataId: undefined}),
    } as unknown as typeof Api.eegService})
  })

  const render = async () => {
    const eeg = {tenant: "TE100200", isAdmin: true, getTenants: () => []} as any
    const r = renderWithProviders(<EegContext.Provider value={eeg}><EegBillingConfigCardComponent/></EegContext.Provider>)
    await waitFor(() => expect(r.container.querySelector("form")).toBeTruthy())
    return r
  }

  it("a failed save shows only the error, not \"Änderung gespeichert\"", async () => {
    const {container} = await render()
    await changeFooter(container)

    await waitFor(() => expect(Api.eegService.updateBillingConfig).toHaveBeenCalled())
    await waitFor(() => expect(toasts().map(t => t.message)).toContain("Fehler beim Ändern der Abrechnungseinstellungen."))
    expect(toasts().map(t => t.message)).not.toContain("Änderung gespeichert")
  })

  it("a successful save still shows \"Änderung gespeichert\"", async () => {
    vi.mocked(Api.eegService.updateBillingConfig).mockResolvedValue({...config, footerText: "neu"} as any)
    const {container} = await render()
    await changeFooter(container)
    await waitFor(() => expect(toasts().map(t => t.message)).toContain("Änderung gespeichert"))
  })

  it("long texts are multi-line fields that keep one paragraph, and are saved like before (platform#283)", async () => {
    vi.mocked(Api.eegService.updateBillingConfig).mockImplementation(async (_t: string, c: any) => c)
    const {container} = await render()
    expect(Array.from(container.querySelectorAll("ion-textarea")).map(t => t.getAttribute("name"))).toEqual(
      ["Invoice", "CreditNote", "Info"].flatMap(d => [`beforeItemsText${d}`, `afterItemsText${d}`, `termsText${d}`]))

    const text = container.querySelector('ion-textarea[name="termsTextInvoice"]') as HTMLIonTextareaElement
    expect(fireEvent.keyDown(text, {key: "Enter"})).toBe(false)  // no line break
    await act(async () => {
      text.value = "Zeile 1\r\nZeile 2"  // pasted
      text.dispatchEvent(new CustomEvent("ionInput", {detail: {value: text.value}}))
    })
    expect(text.value).toBe("Zeile 1 Zeile 2")
    await act(async () => { fireEvent.blur(container.querySelector("form")!) })
    await waitFor(() => expect(Api.eegService.updateBillingConfig)
      .toHaveBeenCalledWith("TE100200", {...config, termsTextInvoice: "Zeile 1 Zeile 2"}))
  })

  it("keeps the caret behind lines pasted into the middle of a long text (platform#283)", async () => {
    const {container} = await render()
    const text = container.querySelector('ion-textarea[name="termsTextInvoice"]') as HTMLIonTextareaElement
    const native = document.createElement("textarea")
    native.value = "Anfang A\nB Ende"
    native.setSelectionRange(10, 10)  // behind "B"
    // as ion-textarea does: its value is written into the native field, the caret jumps to the end
    Object.defineProperty(text, "value", {configurable: true, get: () => native.value, set: v => { native.value = v }})
    await act(async () => {
      text.dispatchEvent(new CustomEvent("ionInput", {detail: {value: native.value, event: {target: native}}}))
    })
    expect(native.value).toBe("Anfang A B Ende")
    expect(native.selectionStart).toBe(10)
  })

  it("asks before deleting the logo and deletes only on confirm", async () => {
    const {container} = await render()
    const remove = container.querySelector("ion-chip ion-icon:last-of-type")!
    fireEvent.click(remove)

    expect(alert).toHaveBeenCalledTimes(1)
    expect(alert.mock.lastCall![0].message).toBe("Soll das Bild für das Logo gelöscht werden?")
    expect(Api.eegService.deleteImageBillingConfig).not.toHaveBeenCalled()
    await act(async () => alert.mock.lastCall![0].onDidDismiss({detail: {role: "confirm"}}))
    expect(Api.eegService.deleteImageBillingConfig).toHaveBeenCalledTimes(1)
  })

  it("shows the switches with the defaults of an older billing and saves a click at once (platform#252, #305)", async () => {
    vi.mocked(Api.eegService.updateBillingConfig).mockImplementation(async (_t: string, c: any) => c)
    const {container} = await render()
    const cc = container.querySelector('ion-toggle[data-testid="ccToEeg"]') as HTMLIonToggleElement
    const phone = container.querySelector('ion-toggle[data-testid="printIssuerPhone"]') as HTMLIonToggleElement
    expect(cc.checked).toBe(false)
    expect(phone.checked).toBe(true)
    expect(container.textContent).toContain("Kopie jeder Rechnungs-/Gutschrift-Mail an die EEG senden")
    expect(container.textContent).toContain("Telefonnummer der EEG auf Belegen")

    await act(async () => { cc.dispatchEvent(new CustomEvent("ionChange", {detail: {checked: true}})) })
    await waitFor(() => expect(Api.eegService.updateBillingConfig).toHaveBeenCalledWith("TE100200", {...config, ccToEeg: true}))
    await waitFor(() => expect(toasts().map(t => t.message)).toContain("Änderung gespeichert"))
  })

  it("a switch never sends an invalid, unsaved form value (platform#252 review)", async () => {
    vi.mocked(Api.eegService.updateBillingConfig).mockImplementation(async (_t: string, c: any) => c)
    const {container} = await render()
    const length = container.querySelector('ion-input[name="documentNumberSequenceLength"]') as HTMLIonInputElement
    await act(async () => {
      length.value = "9"
      length.dispatchEvent(new CustomEvent("ionInput", {detail: {value: "9"}}))
    })
    const cc = container.querySelector('ion-toggle[data-testid="ccToEeg"]') as HTMLIonToggleElement
    await act(async () => { cc.dispatchEvent(new CustomEvent("ionChange", {detail: {checked: true}})) })
    await waitFor(() => expect(Api.eegService.updateBillingConfig).toHaveBeenCalledWith("TE100200", {...config, ccToEeg: true}))
  })

  it("a failed save of a switch puts the switch back to the saved value", async () => {
    const {container} = await render()
    const cc = container.querySelector('ion-toggle[data-testid="ccToEeg"]') as HTMLIonToggleElement
    cc.checked = true  // the click
    await act(async () => { cc.dispatchEvent(new CustomEvent("ionChange", {detail: {checked: true}})) })
    await waitFor(() => expect(Api.eegService.updateBillingConfig).toHaveBeenCalled())
    await waitFor(() => expect(toasts().map(t => t.message)).toContain("Fehler beim Ändern der Abrechnungseinstellungen."))
    await waitFor(() => expect(cc.checked).toBe(false))
    expect(toasts().map(t => t.message)).not.toContain("Änderung gespeichert")
  })
})
