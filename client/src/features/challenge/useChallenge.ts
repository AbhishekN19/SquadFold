import { useState } from "react";
import { useAuth } from "../auth";
import {
  useGetTodayChallengeQuery,
  useGetTodaySquadChallengeQuery,
  useSubmitChallengeMutation,
  useSubmitSquadChallengeMutation,
} from "./challenge.api";

export function useChallenge() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useGetTodayChallengeQuery(undefined, {
    skip: !user,
  });
  const { data: squadData, isLoading: isLoadingSquad } =
    useGetTodaySquadChallengeQuery(undefined, { skip: !user });

  const [submitMutation, { isLoading: isSubmitting }] =
    useSubmitChallengeMutation();
  const [submitSquadMutation, { isLoading: isSubmittingSquad }] =
    useSubmitSquadChallengeMutation();

  const [error, setError] = useState<string | null>(null);
  const [squadError, setSquadError] = useState<string | null>(null);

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

  async function submitSquadAnswers(answers: number[], durationMs: number) {
    setSquadError(null);
    try {
      await submitSquadMutation({ answers, durationMs }).unwrap();
      return true;
    } catch (err) {
      const msg =
        (err as { data?: { error?: string } })?.data?.error ??
        "Failed to submit squad quiz";
      setSquadError(msg);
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
    squadChallenge: squadData ?? null,
    isLoadingSquad,
    isSubmittingSquad,
    squadError,
    submitSquadAnswers,
  };
}
