import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const API_ORIGIN = (import.meta.env.VITE_API_URL || "").replace(
  /\/$/,
  "",
);

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_ORIGIN}/api`,
    credentials: "include",
  }),
  tagTypes: ["Auth", "Friends", "SteamActivity", "Challenge"],
  endpoints: () => ({}),
});
