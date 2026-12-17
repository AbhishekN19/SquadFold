import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { authApi } from "../auth/auth.api";
import type { FriendEntry, FriendsUiState } from "./friends.types";

const initialState: FriendsUiState = {
  friendToRemove: null,
  error: null,
  success: null,
};

const friendsSlice = createSlice({
  name: "friends",
  initialState,
  reducers: {
    setFriendToRemove(state, action: PayloadAction<FriendEntry | null>) {
      state.friendToRemove = action.payload;
    },
    setFriendsFeedback(
      state,
      action: PayloadAction<{ error?: string | null; success?: string | null }>,
    ) {
      state.error = action.payload.error ?? null;
      state.success = action.payload.success ?? null;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      authApi.endpoints.logout.matchFulfilled,
      () => initialState,
    );
  },
});

export const { setFriendToRemove, setFriendsFeedback } = friendsSlice.actions;
export default friendsSlice.reducer;
