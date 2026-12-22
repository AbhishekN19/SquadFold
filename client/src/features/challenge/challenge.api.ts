import { baseApi } from "../../store/api";
import type {
  SubmitChallengePayload,
  TodayChallengeResponse,
  TodaySquadChallengeResponse,
} from "./challenge.types";

export const challengeApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTodayChallenge: builder.query<TodayChallengeResponse, void>({
      query: () => "/challenge/today",
      providesTags: ["Challenge"],
    }),
    submitChallenge: builder.mutation<unknown, SubmitChallengePayload>({
      query: (body) => ({ url: "/challenge/submit", method: "POST", body }),
      invalidatesTags: ["Challenge"],
    }),
    getTodaySquadChallenge: builder.query<TodaySquadChallengeResponse, void>({
      query: () => "/challenge/squad/today",
      providesTags: ["Challenge"],
    }),
    submitSquadChallenge: builder.mutation<unknown, SubmitChallengePayload>({
      query: (body) => ({
        url: "/challenge/squad/submit",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Challenge"],
    }),
  }),
});

export const {
  useGetTodayChallengeQuery,
  useSubmitChallengeMutation,
  useGetTodaySquadChallengeQuery,
  useSubmitSquadChallengeMutation,
} = challengeApi;
