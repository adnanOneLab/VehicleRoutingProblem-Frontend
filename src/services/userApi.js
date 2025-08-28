import { api } from "./api";

export const userApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getUserProfile: builder.query({
      query: () => "users/me/",
      providesTags: ["UserProfile"],
    }),
  }),
});

export const { useGetUserProfileQuery } = userApi;


