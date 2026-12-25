import { baseApi } from "../../store/api";
import type {
  GameAchievementsResponse,
  RecommendMode,
  SteamActivityResponse,
  SteamFriendsResponse,
  SteamRecommendResponse,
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
    getSteamFriends: builder.query<
      SteamFriendsResponse,
      { page?: number; limit?: number }
    >({
      query: ({ page = 1, limit = 8 }) =>
        `/steam/friends?page=${page}&limit=${limit}`,
      providesTags: ["SteamActivity"],
    }),
    recommendSteamGame: builder.query<
      SteamRecommendResponse,
      {
        mode: RecommendMode;
        maxHours?: number;
        minHours?: number;
        excludeAppIds?: number[];
      }
    >({
      query: ({ mode, maxHours = 0, minHours = 5, excludeAppIds = [] }) => {
        const params = new URLSearchParams({
          mode,
          maxHours: String(maxHours),
          minHours: String(minHours),
        });
        if (excludeAppIds.length > 0) {
          params.set("excludeAppIds", excludeAppIds.join(","));
        }
        return `/steam/recommend?${params.toString()}`;
      },
    }),
  }),
});

export const {
  useGetSteamActivityQuery,
  useSyncSteamMutation,
  useUnlinkSteamMutation,
  useGetGameAchievementsQuery,
  useGetSteamFriendsQuery,
  useLazyRecommendSteamGameQuery,
} = steamApi;
