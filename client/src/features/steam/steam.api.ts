import { baseApi } from "../../store/api";
import type {
  GameAchievementsResponse,
  SteamActivityResponse,
} from "./steam.types";

export const steamApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSteamActivity: builder.query<SteamActivityResponse, void>({
      query: () => "/steam/activity",
      providesTags: ["SteamActivity"],
    }),
    syncSteam: builder.mutation<{ ok: boolean; gameCount: number }, void>({
      query: () => ({ url: "/steam/sync", method: "POST" }),
      invalidatesTags: ["SteamActivity"],
    }),
    unlinkSteam: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: "/steam/unlink", method: "DELETE" }),
      invalidatesTags: ["Auth", "SteamActivity"],
    }),
    getGameAchievements: builder.query<GameAchievementsResponse, number>({
      query: (appId) => `/steam/achievements/${appId}`,
    }),
  }),
});

export const {
  useGetSteamActivityQuery,
  useSyncSteamMutation,
  useUnlinkSteamMutation,
  useGetGameAchievementsQuery,
} = steamApi;
