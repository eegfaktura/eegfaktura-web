import {UserData} from "../../models/user.model";
import {createSlice, PayloadAction} from "@reduxjs/toolkit";

export interface UserState {
  token: string | null;
}

const user = createSlice({
  name: "user",
  initialState: {
    token: null,
  } as UserState,
  reducers: {
    signIn: (state: UserState, action: PayloadAction<UserData>) => {
      state.token = action.payload.id
    },
  },
});

export default user.reducer;

export const { signIn } = user.actions;
