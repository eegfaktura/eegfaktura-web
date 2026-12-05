import {EegParticipant} from "../../models/members.model";
import {Metering} from "../../models/meteringpoint.model";

// Sort criteria of the member list (platform#214, energy platform#259; debit type and city dropped 02.12.2026; last and
// first name merged into name, platform#302). The first one is the default.
export type MemberSort = 'participantNumber' | 'name' | 'since' | 'activeSince' | 'energy'

export const MEMBER_SORT_OPTIONS: MemberSort[] =
  ['participantNumber', 'name', 'since', 'activeSince', 'energy']

/**
 * A criterion and its direction: not reversed is the usual one of the criterion (numbers and names ascending, dates
 * newest and energy largest first), reversed the other one. Empty values stay at the end in both directions; for the
 * energy a metering point without values counts as 0 kWh (platform#259), so it comes first when smallest first.
 */
export interface MemberSortChoice {
  sort: MemberSort
  reversed: boolean
}

export const DEFAULT_MEMBER_SORT: MemberSortChoice = {sort: 'participantNumber', reversed: false}

export const isEnergySort = (sort: MemberSort) => sort === 'energy'

/** The text key naming a direction the way the list shows it, e.g. „A → Z“ or „neueste zuerst“. */
export const sortDirectionKey = (sort: MemberSort, reversed: boolean) =>
  'meterlist.sort_dir_' + sort + (reversed ? '_reversed' : '')

// The energy sorts (decided 14.11.2026 with Harald): not offered in „Nur Mitglieder“ (no metering points shown), and
// greyed out until „Nur Erzeuger“ or „Nur Verbraucher“ says which energy counts.
export type EnergySortState = 'available' | 'disabled' | 'hidden'

export const energySortState = (hideMeter: boolean, hideProducers: boolean, hideConsumers: boolean): EnergySortState =>
  hideMeter ? 'hidden' : hideProducers || hideConsumers ? 'available' : 'disabled'

/** The sort the list uses: a chosen energy sort counts only while it is available, else the default. */
export const effectiveMemberSort = (choice: MemberSortChoice, state: EnergySortState): MemberSortChoice =>
  isEnergySort(choice.sort) && state !== 'available' ? DEFAULT_MEMBER_SORT : choice

/**
 * The sort to keep when the menu is applied: while a chosen energy sort waits, the menu shows the sort in use;
 * applied unchanged (e.g. only the action toggle changed), the energy sort stays chosen.
 */
export const appliedMemberSort = (chosen: MemberSortChoice, applied: MemberSortChoice,
                                  state: EnergySortState): MemberSortChoice => {
  const shown = effectiveMemberSort(chosen, state)
  return applied.sort === shown.sort && applied.reversed === shown.reversed ? chosen : applied
}

// German collation, case-insensitive, umlauts right after their base letter, digits compared as numbers ("2" < "10")
const collator = new Intl.Collator('de', {sensitivity: 'accent', numeric: true})

type Compare = (a: EegParticipant, b: EegParticipant) => number

// Empty values always go to the end, in both directions.
const byText = (value: (p: EegParticipant) => string | undefined, reversed = false): Compare => (a, b) => {
  const va = value(a)?.trim() ?? ""
  const vb = value(b)?.trim() ?? ""
  if (!va || !vb) return (va ? 0 : 1) - (vb ? 0 : 1)
  return reversed ? collator.compare(vb, va) : collator.compare(va, vb)
}

const time = (d: unknown) => {
  const t = d ? new Date(d as string).getTime() : NaN
  return isNaN(t) ? undefined : t
}

// Missing times always go to the end, in both directions.
const byTime = (value: (p: EegParticipant) => number | undefined, newestFirst: boolean): Compare => (a, b) => {
  const ta = value(a)
  const tb = value(b)
  if (ta === undefined || tb === undefined) return (ta === undefined ? 1 : 0) - (tb === undefined ? 1 : 0)
  return newestFirst ? tb - ta : ta - tb
}

// The earliest "Aktiv ab" of the member's metering points, undefined when none has one.
const firstActiveSince = (p: EegParticipant) => (p.meters ?? [])
  .map(m => time(m.participantState?.activeSince))
  .reduce<number | undefined>((min, t) => t === undefined || (min !== undefined && min <= t) ? min : t, undefined)

// The name a member is sorted by (platform#302), as the list shows it (MemberName): a company by its name (kept in
// firstname), a private member by the last name, equal last names by the first name. A private member without a last
// name (e.g. just switched from company, the backend empties it) by the first name the list shows.
const isCompany = (p: EegParticipant) => p.businessRole !== 'EEG_PRIVATE'
const sortName = (p: EegParticipant) => isCompany(p) ? p.firstname : (p.lastname?.trim() || p.firstname)
const givenName = (p: EegParticipant) => isCompany(p) || !p.lastname?.trim() ? undefined : p.firstname

// The compare of a criterion in its direction.
const compareBy: Record<MemberSort, (reversed: boolean) => Compare> = {
  participantNumber: reversed => byText(p => p.participantNumber, reversed),
  name: reversed => {
    const name = byText(sortName, reversed)
    const given = byText(givenName, reversed)
    return (a, b) => name(a, b) || given(a, b)
  },
  since: reversed => byTime(p => time(p.participantSince), !reversed),
  activeSince: reversed => byTime(firstActiveSince, !reversed),
  // the energy order is applied on the shown list (sortByEnergy); here the member number, its tie-break
  energy: () => byText(p => p.participantNumber),
}

// The groups of the former list order: members that are not active first, then members with a metering point that is
// not active (open problem, registration in progress), then the rest.
const actionRank = (p: EegParticipant) =>
  (p.status === "ACTIVE" ? 2 : 0) + ((p.meters ?? []).every(m => m.processState === "ACTIVE") ? 1 : 0)

const directionRank = (m: Metering) => m.direction === "GENERATION" ? 1 : 0

/** Consumers before producers, the order within each direction unchanged. The same member when nothing moves. */
export const consumersFirst = (p: EegParticipant): EegParticipant => {
  const meters = [...(p.meters ?? [])].sort((a, b) => directionRank(a) - directionRank(b))
  return p.meters && meters.every((m, i) => m === p.meters[i]) ? p : {...p, meters}
}

/**
 * Sorts the members, stable, returns a new array. With actionFirst, members needing an action stay on top and the sort
 * applies within the groups; without, it is the pure sort over all members. Metering points: consumers first.
 */
export const sortMembers = (participants: EegParticipant[], sort: MemberSort, actionFirst: boolean = true,
                            reversed: boolean = false) => {
  const compare = (compareBy[sort] ?? compareBy[DEFAULT_MEMBER_SORT.sort])(reversed)
  return participants
    .map(consumersFirst)
    .sort((a, b) => (actionFirst ? actionRank(a) - actionRank(b) : 0) || compare(a, b))
}

// kWh of the period per member and metering point, as the metering point card shows them (meteringEnergyGroup11).
export type MeterEnergy = Record<string, Record<string, number>>

/**
 * The energy sort of the shown list (platform#259), stable: equal values keep their order. A metering point without
 * energy in the period counts as 0 kWh. perMeter („Nur Zählpunkte“ outside the billing view): one entry per metering
 * point, sorted across all members; else members by the sum of their shown metering points, these sorted within the
 * member. With actionFirst the entries needing an action stay on top, judged by the shown metering points.
 */
export const sortByEnergy = (participants: EegParticipant[], energy: MeterEnergy,
                             {perMeter, actionFirst, reversed}: {perMeter: boolean, actionFirst: boolean, reversed: boolean}): EegParticipant[] => {
  const kWh = (p: EegParticipant, m: Metering) => {
    const v = energy[p.id]?.[m.meteringPoint]
    return v === undefined || isNaN(v) ? 0 : v
  }
  // largest first, reversed smallest first
  const order = reversed ? 1 : -1
  const entries = perMeter
    ? participants.flatMap(p => (p.meters ?? []).map(m => ({p: {...p, meters: [m]}, value: kWh(p, m)})))
    : participants.map(p => {
      const meters = [...(p.meters ?? [])].sort((a, b) => order * (kWh(p, a) - kWh(p, b)))
      return {p: {...p, meters}, value: meters.reduce((s, m) => s + kWh(p, m), 0)}
    })
  return entries
    .sort((a, b) => (actionFirst ? actionRank(a.p) - actionRank(b.p) : 0) || order * (a.value - b.value))
    .map(e => e.p)
}

// Each viewer's choice is kept in the browser. Storage can be missing or blocked: then it is the default. A value that
// is no longer an option ("standard" of 1.9.0, "debitType" and "city" up to 1.35.0) also falls back to the default;
// "lastname" and "firstname" become "name" with their direction.
export const MEMBER_SORT_KEY = "eegfaktura.memberSort"
export const MEMBER_SORT_REVERSED_KEY = "eegfaktura.memberSortReversed"
export const MEMBER_ACTION_FIRST_KEY = "eegfaktura.memberSortActionFirst"

// Up to 1.34.0 the direction was part of the stored sort.
const FORMER_SORTS = new Map<string, MemberSortChoice>([
  ["sinceNewest", {sort: 'since', reversed: false}],
  ["sinceOldest", {sort: 'since', reversed: true}],
  ["energyHighest", {sort: 'energy', reversed: false}],
  ["energyLowest", {sort: 'energy', reversed: true}],
])

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // not kept, still works for this page
  }
}

export const readMemberSort = (): MemberSortChoice => {
  const value = read(MEMBER_SORT_KEY)
  const former = value === null ? undefined : FORMER_SORTS.get(value)
  if (former) return former
  const sort = value === "lastname" || value === "firstname" ? 'name' : MEMBER_SORT_OPTIONS.find(o => o === value)
  return sort ? {sort, reversed: read(MEMBER_SORT_REVERSED_KEY) === "true"} : DEFAULT_MEMBER_SORT
}

export const writeMemberSort = (choice: MemberSortChoice) => {
  write(MEMBER_SORT_KEY, choice.sort)
  write(MEMBER_SORT_REVERSED_KEY, String(choice.reversed))
}

// default on: only a stored "false" turns it off
export const readActionFirst = (): boolean => read(MEMBER_ACTION_FIRST_KEY) !== "false"

export const writeActionFirst = (actionFirst: boolean) => write(MEMBER_ACTION_FIRST_KEY, String(actionFirst))
