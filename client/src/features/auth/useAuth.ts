import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  useGetMeQuery,
  useLoginMutation,
  useLogoutMutation,
  useSignupMutation,
} from "./auth.api";
import { setAuthError, setAuthMode } from "./auth.slice";
import type { AuthMode, LoginPayload, SignupPayload } from "./auth.types";

function getErrorMessage(err: unknown): string {
  return (
    (err as { data?: { error?: string } })?.data?.error ??
    "Something went wrong"
  );
}

export function useAuth() {
  const dispatch = useAppDispatch();
  const { mode, error } = useAppSelector((state) => state.auth);

  const { data, isLoading, isError } = useGetMeQuery();
  const [loginMutation, { isLoading: isLoggingIn }] = useLoginMutation();
  const [signupMutation, { isLoading: isSigningUp }] = useSignupMutation();
  const [logoutMutation] = useLogoutMutation();

  const user = isError ? null : (data?.user ?? null);

  async function login(payload: LoginPayload): Promise<boolean> {
    dispatch(setAuthError(null));
    try {
      await loginMutation(payload).unwrap();
      return true;
    } catch (err) {
      dispatch(setAuthError(getErrorMessage(err)));
      return false;
    }
  }

  async function signup(payload: SignupPayload): Promise<boolean> {
    dispatch(setAuthError(null));
    try {
      await signupMutation(payload).unwrap();
      return true;
    } catch (err) {
      dispatch(setAuthError(getErrorMessage(err)));
      return false;
    }
  }

  async function logout() {
    await logoutMutation();
  }

  function setMode(nextMode: AuthMode) {
    dispatch(setAuthMode(nextMode));
  }

  return {
    user,
    isLoading,
    isSubmitting: isLoggingIn || isSigningUp,
    mode,
    error,
    setMode,
    login,
    signup,
    logout,
  };
}
