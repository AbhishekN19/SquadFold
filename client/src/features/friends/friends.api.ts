import { baseApi } from "../../store/api";
import type { FriendsResponse } from "./friends.types";

export const friendsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFriends: builder.query<FriendsResponse, void>({
      query: () => "/friends",
      providesTags: ["Friends"],
    }),
    sendFriendRequest: builder.mutation<
      { friendshipId: string; status: string },
      { username: string }
    >({
      query: (body) => ({ url: "/friends/request", method: "POST", body }),
      invalidatesTags: ["Friends", "Challenge"],
    }),
    acceptFriendRequest: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `/friends/accept/${id}`, method: "POST" }),
      invalidatesTags: ["Friends", "Challenge"],
    }),
    removeFriendship: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `/friends/${id}`, method: "DELETE" }),
      invalidatesTags: ["Friends", "Challenge"],
    }),
  }),
});

export const {
  useGetFriendsQuery,
  useSendFriendRequestMutation,
  useAcceptFriendRequestMutation,
  useRemoveFriendshipMutation,
} = friendsApi;
