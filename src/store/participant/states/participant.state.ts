import {createEntityAdapter, EntityState} from "@reduxjs/toolkit";
import {EegParticipant} from "../../../models/members.model";

export const featureKey = 'participant';

export interface ParticipantState extends EntityState<EegParticipant, string> {
  selectedParticipant: EegParticipant | undefined;
  selectedMeter: string | undefined;
}

export const adapter = createEntityAdapter<EegParticipant>({
  // selectId: (participant) => participant.id
});

export const initialState: ParticipantState = adapter.getInitialState({
  selectedParticipant: {} as EegParticipant,
  selectedMeter: undefined,
});