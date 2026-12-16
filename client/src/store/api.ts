import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export interface User {
  id: string;
  username: string;
  email: string;
}

export interface FriendEntry {
  friendshipId: string;
  user: { id: string; username: string };
}

export interface FriendsResponse {
  friends: FriendEntry[];
  incomingRequests: FriendEntry[];
  outgoingRequests: FriendEntry[];
}

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: "/api",
    credentials: "include",
  }),
  tagTypes: ["Auth", "Friends"],
  endpoints: (builder) => ({
    getMe: builder.query<{ user: User }, void>({
      query: () => "/auth/me",
      providesTags: ["Auth"],
    }),
    login: builder.mutation<
      { user: User },
      { email: string; password: string }
    >({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      invalidatesTags: ["Auth", "Friends"],
    }),
    signup: builder.mutation<
      { user: User },
      { username: string; email: string; password: string }
    >({
      query: (body) => ({ url: "/auth/signup", method: "POST", body }),
      invalidatesTags: ["Auth", "Friends"],
    }),
    logout: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        await queryFulfilled;
        dispatch(api.util.resetApiState());
      },
    }),

    getFriends: builder.query<FriendsResponse, void>({
      query: () => "/friends",
      providesTags: ["Friends"],
    }),
    sendFriendRequest: builder.mutation<
      { friendshipId: string; status: string },
      { username: string }
    >({
      query: (body) => ({ url: "/friends/request", method: "POST", body }),
      invalidatesTags: ["Friends"],
    }),
    acceptFriendRequest: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `/friends/accept/${id}`, method: "POST" }),
      invalidatesTags: ["Friends"],
    }),
    removeFriendship: builder.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `/friends/${id}`, method: "DELETE" }),
      invalidatesTags: ["Friends"],
    }),
  }),
});

export const {
  useGetMeQuery,
  useLoginMutation,
  useSignupMutation,
  useLogoutMutation,
  useGetFriendsQuery,
  useSendFriendRequestMutation,
  useAcceptFriendRequestMutation,
  useRemoveFriendshipMutation,
} = api;
