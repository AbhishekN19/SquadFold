import { baseApi } from "../../store/api";

export const steamApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    unlinkSteam: builder.mutation<{ ok: boolean }, void>({
      query: () => ({ url: "/steam/unlink", method: "DELETE" }),
      invalidatesTags: ["Auth"],
    }),
  }),
});

export const { useUnlinkSteamMutation } = steamApi;
