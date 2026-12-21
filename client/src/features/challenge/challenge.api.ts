import { baseApi } from "../../store/api";
import type {
  SubmitChallengePayload,
  TodayChallengeResponse,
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
  }),
});

export const { useGetTodayChallengeQuery, useSubmitChallengeMutation } =
  challengeApi;
