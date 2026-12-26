import {describe, expect, it} from "vitest";
import {memberApprovedText} from "../../../components/participantPane/ParticipantPane.functions";

// platform#320: approving a member sends no mail, the message must not say so
describe("memberApprovedText", () => {
  it("online: names the registration and when the member gets the mail", () => {
    const text = memberApprovedText("Max", "max@example.com", true, 1)
    expect(text).toMatch(/^Max ist nun Mitglied deiner EEG\./)
    expect(text).toMatch(/an den Netzbetreiber gesendet/)
    expect(text).toMatch(/Sobald er den Eingang bestätigt, bekommt das Mitglied eine E-Mail/)
  })

  it("online without an e-mail address: announces no mail", () => {
    const text = memberApprovedText("Max", "", true, 1)
    expect(text).toMatch(/an den Netzbetreiber gesendet/)
    expect(text).not.toMatch(/Mail/)
  })

  it.each([["offline", false, 1], ["online, no metering point selected", true, 0]])(
    "%s: neither registration nor mail", (_, online, registered) => {
      expect(memberApprovedText("Max", "max@example.com", online as boolean, registered as number))
        .toBe("Max ist nun Mitglied deiner EEG.")
    })
})
