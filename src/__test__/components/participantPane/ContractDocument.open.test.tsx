import {beforeEach, describe, expect, it, vi} from "vitest";
import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import {flush, stubApi} from "../../test-utils";

const toaster = vi.fn()
vi.mock("@ionic/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ionic/react")>()),
  useIonToast: () => [toaster],
}))

import ContractDocumentComponent from "../../../components/participantPane/ContractDocument.component";

const doc = {id: "c1", name: "Vertrag 1", createdAt: "2026-10-01T10:00:00Z"}
const show = async (downloadDocument: () => Promise<Blob>) => {
  stubApi({fileService: {loadContractDocumentInfos: vi.fn().mockResolvedValue([doc]), downloadDocument} as any})
  render(<ContractDocumentComponent tenant="RC100100" participant={{id: "p1", firstname: "Anna", lastname: "Linz"} as any}/>)
  await flush()
  fireEvent.click(screen.getByText("Vertrag 1"))
  await flush()
}

describe("ContractDocument: opening a document", () => {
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
      message: expect.stringContaining("Vertrag 1"), color: "danger"}))
    expect(toaster.mock.calls[0][0].message).toContain("Server nicht erreichbar")
  })
})
