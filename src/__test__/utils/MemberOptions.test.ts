// @vitest-environment node
import {describe, expect, it} from "vitest"
import {memberLabel, memberOptions} from "../../util/FilterHelper"
import {EegParticipant} from "../../models/members.model"

// 261205-mm2-11: one member selection for the process forms, one placeholder for a missing part
const member = (id: string, participantNumber: string, firstname: string, lastname?: string) =>
  ({id, participantNumber, firstname, lastname} as unknown as EegParticipant)

describe("member selection of the process forms", () => {
  it("labels number, last name and first name; a missing part as „-“", () => {
    expect(memberLabel(member("a", "7", "Anna", "Muster"))).toBe("7 Muster Anna")
    expect(memberLabel(member("b", "8", "Bauer KG"))).toBe("8 - Bauer KG")
  })

  it("sorts by last name and leaves the given list alone", () => {
    const list = [member("z", "1", "Anna", "Zeller"), member("m", "2", "Max", "Huber")]
    expect(memberOptions(list)).toEqual([{value: "m", label: "2 Huber Max"}, {value: "z", label: "1 Zeller Anna"}])
    expect(list.map(p => p.id)).toEqual(["z", "m"])
  })

  it("sorts by first name when a last name is missing", () => {
    const list = [member("m", "2", "Max", "Huber"), member("c", "3", "Bauer KG")]
    expect(memberOptions(list).map(o => o.value)).toEqual(["c", "m"])
  })
})
