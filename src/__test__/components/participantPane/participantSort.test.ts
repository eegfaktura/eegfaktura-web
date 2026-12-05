import {describe, it, expect, beforeEach} from "vitest";
import {EegParticipant} from "../../../models/members.model";
import {Metering} from "../../../models/meteringpoint.model";
import {
  MEMBER_ACTION_FIRST_KEY,
  MEMBER_SORT_KEY,
  MEMBER_SORT_REVERSED_KEY,
  MemberSort,
  readActionFirst,
  readMemberSort,
  sortMembers,
  writeActionFirst,
  writeMemberSort
} from "../../../components/participantPane/participantSort";

const meter = (processState: string, fields: Partial<Metering> = {}) =>
  ({meteringPoint: "AT" + processState, processState, ...fields} as Metering)

const member = (id: string, fields: Partial<EegParticipant> = {}) => ({
  id,
  firstname: "",
  lastname: "",
  businessRole: "EEG_PRIVATE",
  participantNumber: "",
  status: "ACTIVE",
  meters: [meter("ACTIVE")],
  ...fields,
} as EegParticipant)

const ids = (list: EegParticipant[]) => list.map(p => p.id)

describe("sortMembers", () => {
  it("groups inactive members first, then open metering points, then the rest", () => {
    const list = [
      member("ok1"),
      member("activeOpen", {meters: [meter("ACTIVE"), meter("REJECTED")]}),
      member("newOk", {status: "NEW"}),
      member("ok2"),
      member("newOpen", {status: "NEW", meters: [meter("PENDING")]}),
    ]
    expect(ids(sortMembers(list, {sort: "participantNumber", reversed: false}))).toEqual(["newOpen", "newOk", "activeOpen", "ok1", "ok2"])
  })

  it("sorts members without metering points (meters null from the backend) without crashing", () => {
    const none = member("none", {meters: null as unknown as EegParticipant["meters"], participantNumber: "1"})
    const sorted = sortMembers([member("a", {participantNumber: "2"}), none], {sort: "participantNumber", reversed: false})
    expect(ids(sorted)).toContain("none")
    expect(sorted.find(p => p.id === "none")!.meters).toEqual([])
  })

  it("does not change the given array", () => {
    const list = [member("b", {lastname: "B"}), member("a", {lastname: "A"})]
    sortMembers(list, {sort: "name", reversed: false})
    expect(ids(list)).toEqual(["b", "a"])
  })

  it("sorts by last name in German collation, umlauts next to their base letter", () => {
    const list = [
      member("zeller", {lastname: "Zeller"}),
      member("oberer", {lastname: "Oberer"}),
      member("oesterle", {lastname: "Österle"}),
      member("mueller", {lastname: "Müller"}),
      member("muster", {lastname: "Muster"}),
      member("aaa", {lastname: "aaa"}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}))).toEqual(["aaa", "mueller", "muster", "oberer", "oesterle", "zeller"])
  })

  it("sorts equal last names by first name, without last name by the first name, no name at the end", () => {
    const list = [
      member("empty"),
      member("noLast", {firstname: "Ida"}),
      member("maxHuber", {firstname: "Max", lastname: "Huber"}),
      member("undefinedLast", {firstname: "Bert", lastname: undefined}),
      member("annaHuber", {firstname: "Anna", lastname: "Huber"}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}))).toEqual(["undefinedLast", "annaHuber", "maxHuber", "noLast", "empty"])
  })

  // the list shows a member without a known private role as a company (MemberName), so it is sorted as one
  it("sorts a member without a private role like a company", () => {
    const list = [
      member("noRole", {firstname: "Zach Energie", lastname: "Aigner", businessRole: undefined}),
      member("berger", {firstname: "Eva", lastname: "Berger"}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}))).toEqual(["berger", "noRole"])
  })

  // platform#302: a company by its name (kept in firstname), between the private members, not at the end
  it("sorts companies by their name among the private members by last name", () => {
    const list = [
      member("zachGmbH", {firstname: "Zach GmbH", businessRole: "EEG_BUSINESS"}),
      member("huber", {firstname: "Anna", lastname: "Huber", businessRole: "EEG_PRIVATE"}),
      member("bauerKG", {firstname: "Bauer KG", lastname: "Old Contact", businessRole: "EEG_BUSINESS"}),
      member("aigner", {firstname: "Eva", lastname: "Aigner", businessRole: "EEG_PRIVATE"}),
      member("noName", {firstname: "", businessRole: "EEG_BUSINESS"}),
      member("mayrAG", {firstname: "Mayr AG", businessRole: "EEG_BUSINESS"}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}))).toEqual(["aigner", "bauerKG", "huber", "mayrAG", "zachGmbH", "noName"])
  })

  it("puts a private member before a company of the same name", () => {
    const list = [
      member("company", {firstname: "Huber", businessRole: "EEG_BUSINESS"}),
      member("private", {firstname: "Anna", lastname: "Huber", businessRole: "EEG_PRIVATE"}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}))).toEqual(["private", "company"])
  })

  it("sorts member numbers as numbers, empty numbers at the end", () => {
    const list = [
      member("n10", {participantNumber: "10"}),
      member("none", {participantNumber: ""}),
      member("n2", {participantNumber: "2"}),
      member("n007", {participantNumber: "007"}),
      member("m9", {participantNumber: "M-9"}),
      member("m10", {participantNumber: "M-10"}),
    ]
    expect(ids(sortMembers(list, {sort: "participantNumber", reversed: false}))).toEqual(["n2", "n007", "n10", "m9", "m10", "none"])
  })

  it("sorts alphanumeric member numbers by their number part", () => {
    const list = [
      member("a10", {participantNumber: "A10"}),
      member("b1", {participantNumber: "B1"}),
      member("a006", {participantNumber: "A006"}),
      member("a7", {participantNumber: "a7"}),
    ]
    expect(ids(sortMembers(list, {sort: "participantNumber", reversed: false}))).toEqual(["a006", "a7", "a10", "b1"])
  })

  it("sorts by join date newest or oldest first, missing or invalid dates at the end", () => {
    const list = [
      member("2023", {participantSince: "2023-05-01T00:00:00Z" as unknown as Date}),
      member("none", {participantSince: undefined}),
      member("2021", {participantSince: new Date(2021, 0, 1)}),
      member("bad", {participantSince: "kein Datum" as unknown as Date}),
      member("2024", {participantSince: "2024-01-15" as unknown as Date}),
    ]
    expect(ids(sortMembers(list, {sort: "since", reversed: false}))).toEqual(["2024", "2023", "2021", "none", "bad"])
    expect(ids(sortMembers(list, {sort: "since", reversed: true}, true))).toEqual(["2021", "2023", "2024", "none", "bad"])
  })

  it("keeps members needing an action on top and sorts within both groups", () => {
    const list = [
      member("okB", {lastname: "Berger"}),
      member("openZ", {lastname: "Zach", meters: [meter("INVALID")]}),
      member("okA", {lastname: "Auer"}),
      member("pendingM", {lastname: "Mayr", status: "PENDING"}),
      member("openC", {lastname: "Clement", meters: [meter("NEW")]}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}))).toEqual(["pendingM", "openC", "openZ", "okA", "okB"])
  })

  it("sorts over all members without the action grouping", () => {
    const list = [
      member("okB", {lastname: "Berger"}),
      member("openZ", {lastname: "Zach", meters: [meter("INVALID")]}),
      member("okA", {lastname: "Auer"}),
      member("pendingM", {lastname: "Mayr", status: "PENDING"}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}, false))).toEqual(["okA", "okB", "pendingM", "openZ"])
  })

  it("keeps the input order for equal keys (stable)", () => {
    const list = [
      member("first", {lastname: "Gruber", firstname: "Hans"}),
      member("second", {lastname: "gruber", firstname: "hans"}),
      member("third", {lastname: "Gruber", firstname: "Hans"}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: false}))).toEqual(["first", "second", "third"])
  })
})

describe("member sort storage", () => {
  beforeEach(() => localStorage.clear())

  it("is the member number when nothing, the former 'standard' or an unknown value is stored", () => {
    expect(readMemberSort()).toEqual({sort: "participantNumber", reversed: false})
    localStorage.setItem(MEMBER_SORT_KEY, "standard")
    expect(readMemberSort()).toEqual({sort: "participantNumber", reversed: false})
    localStorage.setItem(MEMBER_SORT_KEY, "shoeSize")
    expect(readMemberSort()).toEqual({sort: "participantNumber", reversed: false})
    localStorage.setItem(MEMBER_SORT_KEY, "toString")
    expect(readMemberSort()).toEqual({sort: "participantNumber", reversed: false})
  })

  it("reads a stored last or first name sort as the name sort with its direction (platform#302)", () => {
    for (const stored of ["lastname", "firstname"]) {
      localStorage.setItem(MEMBER_SORT_KEY, stored)
      localStorage.setItem(MEMBER_SORT_REVERSED_KEY, "false")
      expect(readMemberSort()).toEqual({sort: "name", reversed: false})
      localStorage.setItem(MEMBER_SORT_REVERSED_KEY, "true")
      expect(readMemberSort()).toEqual({sort: "name", reversed: true})
    }
  })

  it("reads a sort stored up to 1.34.0 with the direction in its name", () => {
    for (const [stored, sort, reversed] of [["sinceNewest", "since", false], ["sinceOldest", "since", true],
      ["energyHighest", "energy", false], ["energyLowest", "energy", true]] as const) {
      localStorage.setItem(MEMBER_SORT_KEY, stored)
      expect(readMemberSort()).toEqual({sort, reversed})
    }
  })

  it("keeps the direction; anything but 'true' is the usual one", () => {
    writeMemberSort({sort: "name", reversed: true})
    expect(readMemberSort()).toEqual({sort: "name", reversed: true})
    localStorage.setItem(MEMBER_SORT_REVERSED_KEY, "garbage")
    expect(readMemberSort()).toEqual({sort: "name", reversed: false})
  })

  it("falls back to the member number for the dropped sorts debit type and city", () => {
    for (const stored of ["debitType", "city"]) {
      localStorage.setItem(MEMBER_SORT_KEY, stored)
      localStorage.setItem(MEMBER_SORT_REVERSED_KEY, "true")
      expect(readMemberSort()).toEqual({sort: "participantNumber", reversed: false})
    }
  })

  it("keeps members needing an action on top unless it was switched off", () => {
    expect(readActionFirst()).toBe(true)
    localStorage.setItem(MEMBER_ACTION_FIRST_KEY, "garbage")
    expect(readActionFirst()).toBe(true)
    writeActionFirst(false)
    expect(readActionFirst()).toBe(false)
    writeActionFirst(true)
    expect(readActionFirst()).toBe(true)
  })

  it("reads back the stored choice", () => {
    writeMemberSort({sort: "since", reversed: true})
    expect(readMemberSort()).toEqual({sort: "since", reversed: true})
    writeMemberSort({sort: "since", reversed: false})
    expect(readMemberSort()).toEqual({sort: "since", reversed: false})
  })
})

describe("sortMembers: the other direction", () => {
  const sorted = (list: EegParticipant[], sort: MemberSort) => ids(sortMembers(list, {sort, reversed: true}, false))

  it("member numbers 9 → 1 as numbers, empty numbers still at the end", () => {
    const list = [
      member("n10", {participantNumber: "10"}),
      member("none", {participantNumber: ""}),
      member("n2", {participantNumber: "2"}),
      member("n007", {participantNumber: "007"}),
    ]
    expect(sorted(list, "participantNumber")).toEqual(["n10", "n007", "n2", "none"])
  })

  it("energy: the member number ascending in both directions, the energy order comes later (sortByEnergy)", () => {
    const list = [member("n10", {participantNumber: "10"}), member("n2", {participantNumber: "2"})]
    expect(sorted(list, "energy")).toEqual(["n2", "n10"])
  })

  it("last names Z → A, equal last names by first name Z → A, no name still at the end", () => {
    const list = [
      member("empty"),
      member("noLast", {firstname: "Anna"}),
      member("maxHuber", {firstname: "Max", lastname: "Huber"}),
      member("annaHuber", {firstname: "Anna", lastname: "Huber"}),
      member("oesterle", {lastname: "Österle"}),
      member("huberNoFirst", {lastname: "Huber"}),
    ]
    expect(sorted(list, "name")).toEqual(["oesterle", "maxHuber", "annaHuber", "huberNoFirst", "noLast", "empty"])
  })

  it("companies and private members Z → A by name, a company without a name still at the end", () => {
    const list = [
      member("noName", {firstname: "", businessRole: "EEG_BUSINESS"}),
      member("huber", {firstname: "Anna", lastname: "Huber", businessRole: "EEG_PRIVATE"}),
      member("mayrAG", {firstname: "Mayr AG", businessRole: "EEG_BUSINESS"}),
      member("auer", {firstname: "Eva", lastname: "Auer", businessRole: "EEG_PRIVATE"}),
    ]
    expect(sorted(list, "name")).toEqual(["mayrAG", "huber", "auer", "noName"])
  })

  it("'Aktiv ab' oldest first, none still at the end", () => {
    const since = (activeSince: string | undefined) =>
      meter("ACTIVE", {participantState: {activeSince} as unknown as Metering["participantState"]} as Partial<Metering>)
    const list = [
      member("none", {meters: [since(undefined)]}),
      member("2025", {meters: [since("2025-01-01")]}),
      member("2022", {meters: [since("2022-06-01")]}),
    ]
    expect(sorted(list, "activeSince")).toEqual(["2022", "2025", "none"])
  })

  it("keeps members needing an action on top, the other direction within the groups", () => {
    const list = [
      member("okA", {lastname: "Auer"}),
      member("openB", {lastname: "Berger", meters: [meter("INVALID")]}),
      member("okZ", {lastname: "Zach"}),
      member("openY", {lastname: "Yilmaz", meters: [meter("NEW")]}),
    ]
    expect(ids(sortMembers(list, {sort: "name", reversed: true}, true))).toEqual(["openY", "openB", "okZ", "okA"])
  })
})

describe("sortMembers: new sorts (platform#214)", () => {
  const since = (activeSince: string | undefined, direction = "CONSUMPTION") =>
    meter("ACTIVE", {direction, status: "ACTIVE", participantState: {activeSince} as unknown as Metering["participantState"]} as Partial<Metering>)

  it("'Aktiv ab': earliest active date of the metering points, newest first, none at the end", () => {
    const list = [
      member("2022", {meters: [since("2024-03-01"), since("2022-06-01", "GENERATION")]}),
      member("none", {meters: [since(undefined)]}),
      member("2025", {meters: [since("2025-01-01")]}),
      member("bad", {meters: [since("kein Datum")]}),
      member("2023", {meters: [since("2023-02-01"), since(undefined)]}),
    ]
    expect(ids(sortMembers(list, {sort: "activeSince", reversed: false}))).toEqual(["2025", "2023", "2022", "none", "bad"])
  })
})

describe("sortMembers: metering points of a member", () => {
  const m = (id: string, direction: string) => ({meteringPoint: id, direction, processState: "ACTIVE"} as Metering)

  it("lists consumers before producers, the order within each direction unchanged", () => {
    const list = [member("x", {meters: [m("P1", "GENERATION"), m("C1", "CONSUMPTION"), m("P2", "GENERATION"), m("C2", "CONSUMPTION")]})]
    const [sorted] = sortMembers(list, {sort: "participantNumber", reversed: false})
    expect(sorted.meters.map(x => x.meteringPoint)).toEqual(["C1", "C2", "P1", "P2"])
    expect(list[0].meters.map(x => x.meteringPoint)).toEqual(["P1", "C1", "P2", "C2"])
  })

  it("keeps the member object when the order is already right", () => {
    const list = [member("x", {meters: [m("C1", "CONSUMPTION"), m("P1", "GENERATION")]})]
    expect(sortMembers(list, {sort: "participantNumber", reversed: false})[0]).toBe(list[0])
  })
})
