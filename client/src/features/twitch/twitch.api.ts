import { baseApi } from "../../store/api";
import type {
  TwitchGameType,
  TwitchLeaderboardResponse,
  TwitchRoomState,
} from "./twitch.types";

export const twitchApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    connectTwitch: builder.mutation<TwitchRoomState, { channel: string }>({
      query: (body) => ({ url: "/twitch/connect", method: "POST", body }),
    }),
    disconnectTwitch: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: "/twitch/disconnect", method: "POST" }),
    }),
    startTwitchGame: builder.mutation<
      TwitchRoomState,
      { gameType: TwitchGameType }
    >({
      query: (body) => ({ url: "/twitch/game/start", method: "POST", body }),
    }),
    stopTwitchGame: builder.mutation<TwitchRoomState, void>({
      query: () => ({ url: "/twitch/game/stop", method: "POST" }),
    }),
    pickHigherLower: builder.mutation<
      TwitchRoomState,
      { choice: "higher" | "lower" }
    >({
      query: (body) => ({ url: "/twitch/game/pick", method: "POST", body }),
    }),
    nextHigherLowerTurn: builder.mutation<TwitchRoomState, void>({
      query: () => ({ url: "/twitch/game/next", method: "POST" }),
    }),
    toggleTwitchPause: builder.mutation<TwitchRoomState, void>({
      query: () => ({ url: "/twitch/game/pause", method: "POST" }),
    }),
    linkTwitchChannel: builder.mutation<
      { ok: boolean; twitchChannel: string },
      { channel: string }
    >({
      query: (body) => ({ url: "/twitch/link", method: "PUT", body }),
      invalidatesTags: ["Auth"],
    }),
    unlinkTwitchChannel: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: "/twitch/link", method: "DELETE" }),
      invalidatesTags: ["Auth"],
    }),
    getTwitchLeaderboard: builder.query<TwitchLeaderboardResponse, void>({
      query: () => "/twitch/leaderboard",
    }),
  }),
});

export const {
  useConnectTwitchMutation,
  useDisconnectTwitchMutation,
  useStartTwitchGameMutation,
  useStopTwitchGameMutation,
  usePickHigherLowerMutation,
  useNextHigherLowerTurnMutation,
  useToggleTwitchPauseMutation,
  useLinkTwitchChannelMutation,
  useUnlinkTwitchChannelMutation,
  useGetTwitchLeaderboardQuery,
} = twitchApi;
