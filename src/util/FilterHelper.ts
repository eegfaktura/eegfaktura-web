import {Metering, MeteringProcessStateType} from "../models/meteringpoint.model";
import {EegParticipant} from "../models/members.model";
import {JoinStrings} from "./Helper.util";
import {TFunction} from "i18next";


export function FilterByMeterState(meters: Metering[], status: MeteringProcessStateType[]): Metering[] {
  return meters.filter(m => status.includes(m.processState))
}

// The meters an EDA process is sent for: one entry per selected metering point number, taken only from
// the meters the form offered. After an owner change the same number exists twice in a community (the
// old member's INACTIVE entry and the new ACTIVE one); looking it up in all meters sent both and the
// grid operator rejected the request (support ticket 66110076). The ACTIVE entry wins.
export const selectedMeters = (offered: Metering[], ids: string[] | undefined): Metering[] =>
  Array.from(new Set(ids ?? []))
    .map(id => {
      const candidates = offered.filter(m => m.meteringPoint === id)
      return candidates.find(m => m.processState === 'ACTIVE') ?? candidates[0]
    })
    .filter((m): m is Metering => !!m)

// Label of a member in the process selections and their confirmations: member number, last name, first name; a
// missing part shows as "-".
export const memberLabel = (p: EegParticipant): string =>
  JoinStrings(" ", "-", p.participantNumber, p.lastname ? p.lastname : "", p.firstname)

// The member selection of the process forms: by last name (by first name when one of the two has none), labelled
// with memberLabel. A new array: the given list stays as it is.
export const memberOptions = (participants: EegParticipant[]): {value: string, label: string}[] =>
  [...participants]
    .sort((a, b) => a.lastname && b.lastname ? a.lastname.localeCompare(b.lastname) : a.firstname.localeCompare(b.firstname))
    .map(p => ({value: p.id, label: memberLabel(p)}))

// Label of a metering point in the process selections: direction (the terms of the meter form, "Verbraucher" /
// "Erzeuger"), the equipment name when set, and the metering point number.
export const meteringDisplayName = (m: Metering, t: TFunction): string => {
  const direction = t(m.direction === 'GENERATION' ? "producer" : "consumer")
  if (m.equipmentName && m.equipmentName.length > 0) {
    return `${direction} - ${m.equipmentName} - ${m.meteringPoint}`
  }
  return `${direction} - ${m.meteringPoint}`
}
