import {describe, expect, it} from "vitest";
import {render} from "@testing-library/react";
import {buildNotificationText} from "../../util/Notificaton.util";
import {Message} from "../../models/eeg.model";

const mail = (kind: string, code: string, message: string, mp = "zp-active") =>
  ({message: new Message({type: "Mail", messages: [{kind, metering_point: mp, message_code: code, message}]})})
const text = (n: object) => render(<>{buildNotificationText("NOTIFICATION", "EDA_PROCESS", n)}</>).container.textContent

describe("buildNotificationText — Mail", () => {
  it("shows the notice about a changed default as its own text, not as a failed mail", () => {
    const t = text(mail("INFO", "I_MAIL_TEMPLATE_DEFAULT", "Der Standardtext der Mail „Zählpunkt aktiv“ wurde geändert."))
    expect(t).toBe("E-Mail-Texte: Der Standardtext der Mail „Zählpunkt aktiv“ wurde geändert.")
  })

  it("shows the fallback notice of a customised mail as its own text", () => {
    const t = text(mail("ERROR", "E_MAIL_TEMPLATE", "Ihre angepasste Mail „Zählpunkt aktiv“ konnte nicht verwendet werden."))
    expect(t).toBe("E-Mail-Texte: Ihre angepasste Mail „Zählpunkt aktiv“ konnte nicht verwendet werden.")
  })

  it("keeps the failed-mail text for other mail errors", () => {
    expect(text(mail("ERROR", "E_MAIL", "invalid address", "AT001"))).toBe("Mailversand fehlgeschlagen: AT001 — invalid address")
  })

  it("shows template notices and other mail errors of the same notification", () => {
    const n = {message: new Message({type: "Mail", messages: [
      {kind: "INFO", metering_point: "zp-active", message_code: "I_MAIL_TEMPLATE_DEFAULT", message: "Neuer Standard."},
      {kind: "ERROR", metering_point: "AT001", message_code: "E_MAIL", message: "invalid address"},
    ]})}
    expect(text(n)).toBe("E-Mail-Texte: Neuer Standard.Mailversand fehlgeschlagen: AT001 — invalid address")
  })

  it("shows an unconfirmed send as not confirmed, not as failed", () => {
    const t = text(mail("WARNING", "W_MAIL_UNCONFIRMED",
      "Zeitüberschreitung – die Mail wurde vermutlich trotzdem verschickt. Vor einem erneuten Versand bitte beim Empfänger nachfragen.", "AT001"))
    expect(t).toBe("Mailversand nicht bestätigt: AT001 — Zeitüberschreitung – die Mail wurde vermutlich trotzdem verschickt. Vor einem erneuten Versand bitte beim Empfänger nachfragen.")
    expect(t).not.toContain("fehlgeschlagen")
  })

  it("shows an unconfirmed send and a failed mail of the same notification separately", () => {
    const n = {message: new Message({type: "Mail", messages: [
      {kind: "WARNING", metering_point: "AT001", message_code: "W_MAIL_UNCONFIRMED", message: "Zeitüberschreitung."},
      {kind: "ERROR", metering_point: "AT002", message_code: "E_MAIL", message: "invalid address"},
    ]})}
    expect(text(n)).toBe("Mailversand nicht bestätigt: AT001 — Zeitüberschreitung.Mailversand fehlgeschlagen: AT002 — invalid address")
  })
})

describe("buildNotificationText — ABBRUCH_ECON / ABBRUCH_ECOF", () => {
  const abort = (type: string, responseCodes: string[]) =>
    ({message: new Message({type, meteringPoints: ["AT001", "AT002"], responseCodes})})

  it.each([
    ["ABBRUCH_ECON", "Das Mitglied hat die Zustimmung im Netzbetreiber-Portal entzogen"],
    ["ABBRUCH_ECON", "Für den Zählpunkt ist derzeit keine ausreichend stabile Kommunikation möglich"],
    ["ABBRUCH_ECOF", "Das Mitglied hat die Zustimmung im Netzbetreiber-Portal entzogen"],
  ])("shows the metering points and the reason of %s: %s", (type, reason) => {
    expect(text(abort(type, [reason])))
      .toBe(`Die Anmeldung der Zählpunkte AT001, AT002 wurde abgebrochen. (${reason})`)
  })

  it("shows no empty brackets without a reason", () => {
    expect(text(abort("ABBRUCH_ECON", ["-"]))).toBe("Die Anmeldung der Zählpunkte AT001, AT002 wurde abgebrochen.")
  })
})

describe("buildNotificationText — ABLEHNUNG_ECOF", () => {
  it("shows the metering points and the reason of the offline rejection", () => {
    const n = {message: new Message({type: "ABLEHNUNG_ECOF", meteringPoints: ["AT001"], responseCodes: ["Zählpunkt nicht gefunden"]})}
    expect(text(n)).toBe("Für die Zählpunkte AT001 wurde die Anmeldung abgelehnt. (Zählpunkt nicht gefunden)")
  })
})

// The backend stores the reason codes as text (eda/edaHelpers.go convertCodes2Strings), unknown codes as the number.
describe("buildNotificationText — ABLEHNUNG_CCMS", () => {
  const rejection = (properties: Record<string, unknown>) =>
    ({message: new Message({type: "ABLEHNUNG_CCMS", meteringPoints: ["AT001"], ...properties})})
  const base = "Für die Zählpunkte AT001 wurde die Anfrage auf AUFHEBUNG der DATENFREIGABE abgelehnt"

  it.each([
    "Keine Datenfreigabe vorhanden",
    "ConsentID abgelaufen",
    "Prozessdatum falsch",
    "ConsentID und Zählpunkt passen nicht zusammen",
  ])("shows the reason %s", (reason) => {
    expect(text(rejection({responseCodes: [reason]}))).toBe(`${base} (${reason}).`)
  })

  it("shows two reasons", () => {
    expect(text(rejection({responseCodes: ["Keine Datenfreigabe vorhanden", "ConsentID abgelaufen"]})))
      .toBe(`${base} (Keine Datenfreigabe vorhanden, ConsentID abgelaufen).`)
  })

  it("shows the number of an unknown code", () => {
    expect(text(rejection({responseCodes: ["123"]}))).toBe(`${base} (123).`)
  })

  it.each([
    ["no responseCodes", {}],
    ["empty responseCodes", {responseCodes: []}],
  ])("keeps the text without a reason for %s", (_name, properties) => {
    expect(text(rejection(properties))).toBe(`${base}.`)
  })
})

// platform#321: texts that did not match what happened
describe("buildNotificationText — registration and revoke (platform#321)", () => {
  const eda = (type: string, ...responseCodes: string[]) =>
    text({message: new Message({type, meteringPoints: ["AT001"], responseCodes})})

  it("the community's own revoke is only requested, not done", () => {
    expect(eda("AUFHEBUNG_CCMS", "Meldung erhalten"))
      .toBe("Für die Zählpunkte AT001 wurde die AUFHEBUNG der DATENFREIGABE beim Netzbetreiber angefordert.")
    expect(eda("AUFHEBUNG_CCMI", "Meldung erhalten")).toContain("wurde die DATENFREIGABE aufgehoben")
  })

  it.each(["ABLEHNUNG_ECON", "ABLEHNUNG_ECOF"])("%s with code 0 (already assigned) names the metering point active", (type) => {
    expect(eda(type, "0")).toBe("Die Zählpunkte AT001 waren beim Netzbetreiber bereits zugeordnet und sind aktiv.")
    expect(eda(type, "Zählpunkt nicht gefunden")).toContain("abgelehnt. (Zählpunkt nicht gefunden)")
  })

  it.each(["ZUSTIMMUNG_ECON", "ZUSTIMMUNG_ECOF"])("%s is a confirmation only with the data release", (type) => {
    expect(eda(type, "Zustimmung erteilt")).toMatch(/vom Mitglied\s+erfolgreich bestätigt/)
    for (const reason of ["Kunde hat Datenfreigabe abgelehnt", "Kunde hat auf Datenfreigabe nicht reagiert (Timeout)"]) {
      expect(eda(type, reason)).toBe(`Für die Zählpunkte AT001 wurde die Datenfreigabe nicht bestätigt. (${reason})`)
    }
  })

  it("an approval with different answers claims neither", () => {
    expect(eda("ZUSTIMMUNG_ECON", "Kunde hat Datenfreigabe abgelehnt", "Zustimmung erteilt")).toMatch(/unterschiedliche Antworten.*\(Kunde hat Datenfreigabe abgelehnt, Zustimmung erteilt\)/)
  })

  it.each(["ANTWORT_ECON", "ANTWORT_ECOF"])("%s names the grid operator's hint, not the plain receipt", (type) => {
    expect(eda(type, "Meldung erhalten")).toMatch(/gestartet\.$/)
    expect(eda(type, "Noch kein fernauslesbarer Zähler eingebaut")).toMatch(/gestartet\. \(Noch kein fernauslesbarer Zähler eingebaut\)$/)
  })

  it.each(["ANFORDERUNG_ECOF", "ANTWORT_ECOF", "ZUSTIMMUNG_ECOF", "ABSCHLUSS_ECOF"])("%s is not empty", (type) => {
    expect(eda(type, "0")).toContain("AT001")
  })
})
