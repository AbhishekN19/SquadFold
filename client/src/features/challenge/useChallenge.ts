import { useState } from "react";
import { useAuth } from "../auth";
import {
  useGetTodayChallengeQuery,
  useSubmitChallengeMutation,
} from "./challenge.api";

export function useChallenge() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useGetTodayChallengeQuery(undefined, {
    skip: !user,
  });
  const [submitMutation, { isLoading: isSubmitting }] =
    useSubmitChallengeMutation();
  const [error, setError] = useState<string | null>(null);

  async function submitAnswers(answers: number[], durationMs: number) {
    setError(null);
    try {
      await submitMutation({ answers, durationMs }).unwrap();
      return true;
    } catch (err) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ??
        "Failed to submit";
      setError(msg);
      return false;
    }
  }

  return {
    challenge: data ?? null,
    isLoading,
    isError,
    isSubmitting,
    error,
    submitAnswers,
  };
}
