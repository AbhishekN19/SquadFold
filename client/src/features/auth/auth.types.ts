export interface User {
  id: string;
  username: string;
  email: string;
  steamId: string | null;
  twitchChannel: string | null;
  steamAvatar: string | null;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface SignupPayload {
  username: string;
  email: string;
  password: string;
}

export type AuthMode = "login" | "signup";

export interface AuthUiState {
  mode: AuthMode;
  error: string | null;
}
