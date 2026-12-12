import {beforeEach, describe, expect, it, vi} from "vitest";
import {EegService} from "../../service/eeg.service";
import {AuthService} from "../../service/auth.service";

const fetchMock = vi.fn();
const answer = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue({ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body)} as unknown as Response)

// platform#309: the send report of one billing run; 404 = the run has none
describe("EegService.fetchMailReport", () => {
  let service: EegService

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    service = new EegService({} as AuthService);
    vi.spyOn(service as any, "lookupToken").mockResolvedValue("token");
  });

  const report = {billingRunId: "run-1", mailStatus: "SENT", documents: 3, handedOver: 2, notSent: 1, problems: []}

  it("returns the report of the run", async () => {
    answer(200, report)
    expect(await service.fetchMailReport("TE1", "run-1")).toEqual(report)
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/billingRuns\/run-1\/mailReport$/)
  })

  it("404 is no report", async () => {
    answer(404)
    expect(await service.fetchMailReport("TE1", "run-1")).toBeUndefined()
  })

  it("an error answer rejects", async () => {
    answer(500, {error: "boom"})
    await expect(service.fetchMailReport("TE1", "run-1")).rejects.toThrow()
  })

  it.each([
    ["without problems", {...report, problems: undefined}],
    ["with a non-numeric notSent", {...report, notSent: "1"}],
    ["empty", null],
  ])("an incomplete answer (%s) rejects", async (_, body) => {
    answer(200, body)
    await expect(service.fetchMailReport("TE1", "run-1")).rejects.toThrow("unvollständige Antwort von billing")
  })
})
