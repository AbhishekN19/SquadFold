import { createSlice, isAnyOf, type PayloadAction } from "@reduxjs/toolkit";
import { authApi } from "./auth.api";
import type { AuthMode, AuthUiState } from "./auth.types";

const initialState: AuthUiState = {
  mode: "login",
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setAuthMode(state, action: PayloadAction<AuthMode>) {
      state.mode = action.payload;
      state.error = null;
    },
    setAuthError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      isAnyOf(
        authApi.endpoints.login.matchFulfilled,
        authApi.endpoints.signup.matchFulfilled,
        authApi.endpoints.logout.matchFulfilled,
      ),
      () => initialState,
    );
  },
});

export const { setAuthMode, setAuthError } = authSlice.actions;
export default authSlice.reducer;
