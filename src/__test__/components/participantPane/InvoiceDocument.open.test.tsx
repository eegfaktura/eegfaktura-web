import {beforeEach, describe, expect, it, vi} from "vitest";
import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import {flush, stubApi} from "../../test-utils";

const toaster = vi.fn()
vi.mock("@ionic/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ionic/react")>()),
  useIonToast: () => [toaster],
}))

import InvoiceDocumentComponent from "../../../components/participantPane/InvoiceDocument.component";

const doc = {billingDocumentId: "d1", fileDataId: "f1", name: "Rechnung 1", participantId: "p1"}
const show = async (downloadBillingDocument: () => Promise<Blob>) => {
  stubApi({eegService: {fetchBillingDocumentFiles: vi.fn().mockResolvedValue([doc]), downloadBillingDocument} as any})
  render(<InvoiceDocumentComponent tenant="RC100100" participant={{id: "p1"} as any}/>)
  await flush()
  fireEvent.click(screen.getByText("Rechnung 1"))
  await flush()
}

describe("InvoiceDocument: opening a document", () => {
  beforeEach(() => toaster.mockClear())

  it("opens the document in a new window", async () => {
    const open = vi.fn()
    vi.stubGlobal("open", open)
    vi.stubGlobal("URL", Object.assign(Object.create(URL), {createObjectURL: () => "blob:doc"}))
    await show(() => Promise.resolve(new Blob(["x"])))
    expect(open).toHaveBeenCalledWith("blob:doc", "_blank")
    expect(toaster).not.toHaveBeenCalled()
  })

  it("tells the user when the download fails, with the reason", async () => {
    await show(() => Promise.reject(new Error("Server nicht erreichbar")))
    expect(toaster).toHaveBeenCalledWith(expect.objectContaining({
      message: expect.stringContaining("Rechnung 1"), color: "danger"}))
    expect(toaster.mock.calls[0][0].message).toContain("Server nicht erreichbar")
  })
})
