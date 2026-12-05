import {useMemo} from "react";
import {EegParticipant} from "../../models/members.model";
import {filterMeters} from "./ParticipantPane.functions";
import {MemberSortChoice, sortMembers} from "./participantSort";
import {filterMembers, toMemberFilter} from "./memberFilter.functions";

interface SortParticipantProps {
  participants: EegParticipant[],
  memberSort: MemberSortChoice,
  actionFirst: boolean,
}
export const sortParticipants = (options: SortParticipantProps) => {
  const {participants, memberSort: {sort, reversed}, actionFirst} = options
  return useMemo(() => sortMembers(participants, {sort, reversed}, actionFirst), [participants, sort, reversed, actionFirst])
}

interface FilterParticipantProps {
  selectedFilter: string,
  sortedParticipants: EegParticipant[],
  participants: EegParticipant[],
  hideProducers: boolean,
  hideConsumers: boolean,
  hideMeter: boolean,
  memberSort: MemberSortChoice,
  actionFirst: boolean,
}
export const filterParticipant = (options: FilterParticipantProps) => {
  const {selectedFilter, sortedParticipants, participants, hideConsumers, hideProducers, hideMeter, memberSort: {sort, reversed}, actionFirst} = options
  return useMemo(() => {
    if (selectedFilter === 'period') {
      return filterMeters(sortedParticipants, hideProducers, hideConsumers, hideMeter /*!(hideProducers || hideConsumers)*/)
    }
    // sorted with all metering points of a member, then filtered: the order does not depend on the filter
    return filterMembers(sortMembers(participants, {sort, reversed}, actionFirst), toMemberFilter(selectedFilter),
      hideProducers, hideConsumers)
  }, [selectedFilter, participants, sortedParticipants, hideConsumers, hideProducers, hideMeter, sort, reversed, actionFirst])
}
