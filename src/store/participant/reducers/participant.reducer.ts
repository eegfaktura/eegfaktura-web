import {createReducer, isAnyOf} from "@reduxjs/toolkit";
import {
  archiveParticipant,
  confirmParticipant,
  createParticipant,
  fetchParticipantModel, moveMeteringPoint,
  registerMeteringpoint,
  removeMeteringPoint,
  selectMetering,
  selectParticipant,
  updateMeteringPoint, updateMeteringPointPartFact,
  updateParticipant,
  updateParticipantPartial
} from "../actions/participant.action";
import {adapter, initialState} from "../states";
import {EegParticipant} from "../../../models/members.model";
import {participantApi} from "../api";

export const reducer = createReducer(initialState, builder =>
  builder
    .addCase(fetchParticipantModel.fulfilled, (state, action) => {
      const {participants} = action.payload
      return adapter.setAll({...state, selectedParticipant: undefined, selectedMeter: undefined}, participants)
    })
    .addCase(fetchParticipantModel.pending, (state, action) => {
      state.selectedParticipant = undefined
      state.selectedMeter = undefined
    })
    .addCase(createParticipant.fulfilled, (state, action) => {
      return adapter.addOne({...state, selectedParticipant: action.payload}, action.payload);
    })
    .addCase(createParticipant.rejected, (state, action) => {
      return {...state, selectedParticipant: {} as EegParticipant}
    })
    .addCase(selectParticipant, (state, action) => {
      return {...state, selectedParticipant: {...state.entities[action.payload]!}}
    })
    .addCase(selectMetering, (state, action) => {
      return {...state, selectedMeter: action.payload}
    })
    .addCase(registerMeteringpoint.fulfilled, (state, action) => {
      return adapter.updateOne({...state },
        { id: action.payload.participantId,
          changes: {meters: [...(state.entities[action.payload.participantId] ? state.entities[action.payload.participantId]!.meters : []), action.payload.meter] } })
    })
    .addCase(updateMeteringPoint.fulfilled, (state, action) => {
      const {meter, participantId} = action.payload;
      return adapter.updateOne({...state, selectedMeter: meter.meteringPoint,
          selectedParticipant: state.selectedParticipant
            ? {...state.selectedParticipant,
                meters: state.selectedParticipant.meters.map(m => m.meteringPoint === meter.meteringPoint ? meter: m)}
            : undefined
        }, {id: participantId, changes:
            {...state.entities[participantId],
              meters: state.entities[participantId] ?
                state.entities[participantId]!.meters.map(m => m.meteringPoint === meter.meteringPoint ? meter : m) : undefined}
        })
    })
    .addCase(updateMeteringPointPartFact.fulfilled, (state, action) => {
      const {meter, participantId} = action.payload;
      return adapter.updateOne({...state, selectedMeter: meter.meteringPoint,
        selectedParticipant: state.selectedParticipant
          ? {...state.selectedParticipant,
            meters: state.selectedParticipant.meters.map(m => m.meteringPoint === meter.meteringPoint ? meter: m)}
          : undefined
      }, {id: participantId, changes:
          {...state.entities[participantId],
            meters: state.entities[participantId] ?
              state.entities[participantId]!.meters.map(m => m.meteringPoint === meter.meteringPoint ? meter : m) : undefined}
      })
    })
    .addCase(moveMeteringPoint.fulfilled, (state, action) => {
      const {meter, sParticipantId, dParticipantId} = action.payload;
      const newSelectedParticipant = state.entities[dParticipantId]
      const oldSelectedParticipant = state.entities[sParticipantId]
      return adapter.updateMany({...state, selectedMeter: meter.meteringPoint,
        selectedParticipant: newSelectedParticipant
          ? newSelectedParticipant
          : undefined
      }, [
        {id: sParticipantId, changes: {...oldSelectedParticipant, meters: oldSelectedParticipant ?
              oldSelectedParticipant.meters.filter(m => m.meteringPoint !== meter.meteringPoint) : undefined}
        },
        {id: dParticipantId, changes: {...newSelectedParticipant, meters: newSelectedParticipant ?
              [...newSelectedParticipant.meters.filter(m => m.meteringPoint !== meter.meteringPoint), meter] : undefined}
        }])
    })
    .addCase(confirmParticipant.fulfilled, (state, action) => {
      const participant = action.payload
      return adapter.updateOne({...state, selectedParticipant: participant},
        { id: participant.id, changes: participant } )

    })
    .addCase(updateParticipant.fulfilled, (state, action) => {
      return adapter.updateOne({...state}, {id: action.payload.id, changes: action.payload})
    })
    .addCase(removeMeteringPoint.fulfilled, (state, action) => {
      const {meter, participantId} = action.payload;
      return adapter.updateOne({...state, selectedMeter: undefined},
        {id: participantId, changes:
            {...state.entities[participantId],
              meters: state.entities[participantId] ?
                state.entities[participantId]!.meters.filter(m => m.meteringPoint !== meter.meteringPoint) : undefined}
        })
    })
    .addCase(archiveParticipant.fulfilled, (state, action) => {
      return adapter.removeOne({...state, selectedParticipant: undefined, selectedMeter: undefined}, action.payload)
    })
    .addMatcher(isAnyOf(participantApi.endpoints.persistBusinessType.matchFulfilled, updateParticipantPartial.fulfilled), (state, action) => {
      return adapter.updateOne({...state, selectedParticipant: action.payload}, {id: action.payload.id, changes: action.payload})
    })
    .addMatcher(participantApi.endpoints.deleteParticipant.matchFulfilled, (state, action) => {
      state.selectedParticipant = undefined
      return adapter.removeOne(state, action.payload.id)
    })
);
