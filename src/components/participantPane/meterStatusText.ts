import {TFunction} from "i18next";
import moment from "moment";
import {Metering} from "../../models/meteringpoint.model";

// Text for a metering point's process state in the meter detail pane. A state without a text in
// locales/<lng>/common.json ("meter.status_text_<STATE>") shows a readable fallback instead of the raw key.
// Code 203 (consent withdrawn by the member) is no rejection by the grid operator and has its own text.
export const processStateText = (t: TFunction, processState: string, statusCode?: number): string =>
  t(processState === "REJECTED" && statusCode === 203 ? "meter.status_text_REJECTED_203" : `meter.status_text_${processState}`,
    {defaultValue: `Zählpunkt-Status ${processState}.`})

// Hints of the grid operator while the registration goes on (182 no smart meter yet, 183 sum of the allocation keys above
// 100 %): shown next to "Zustimmung des Mitglieds noch ausstehend" (platform#276).
export const isPendingHint = (meter: Pick<Metering, "processState" | "statusCode">): boolean =>
  meter.processState === "PENDING" && [182, 183].includes(meter.statusCode)

// Header of the active toggle in the meter detail pane. The grid operator can report the activation before its date
// (EEG Perg, 28.11.2026: ABSCHLUSS_ECON on 28.11. for 01.12.): the metering point is active at the grid operator, but
// counts only from activeSince, so the text names that day (platform#272). Only the text; the state stays ACTIVE.
export const meterActiveText = (meter: Pick<Metering, "processState" | "participantState">): string => {
  if (meter.processState !== "ACTIVE") return "Zählpunkt inaktiv"
  const since = meter.participantState?.activeSince
  return since && moment(since).isAfter(moment(), "day")
    ? `Zählpunkt aktiv ab ${moment(since).format("DD.MM.YYYY")}` : "Zählpunkt aktiv"
}
