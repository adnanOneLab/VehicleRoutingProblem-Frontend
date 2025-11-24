import { api } from "./api";

export const mapORApi = api.injectEndpoints({
  endpoints: (builder) => ({
    // Solve VRP routing problem
    solveVRP: builder.mutation({
      query: (vrpData) => ({
        url: "/vehicle_routing/solve",
        method: "POST",
        body: vrpData,
      }),
      transformResponse: (response) => {
        // Transform the response if needed
        return response;
      },
      transformErrorResponse: (error) => {
        return {
          status: error.status,
          message: error.data?.message || "Failed to solve VRP",
          details: error.data?.details || null,
        };
      },
    }),

    // Get VRP solution by ID (if you want to save and retrieve solutions)
    getVRPSolution: builder.query({
      query: (solutionId) => `/vehicle_routing/solution/${solutionId}`,
    }),

    // Save VRP configuration
    saveVRPConfig: builder.mutation({
      query: (configData) => ({
        url: "/vehicle_routing/config",
        method: "POST",
        body: configData,
      }),
    }),

    // Get saved VRP configurations
    getVRPConfigs: builder.query({
      query: () => "/vehicle_routing/configs",
      providesTags: ["VRPConfigs"],
    }),

    // Delete VRP configuration
    deleteVRPConfig: builder.mutation({
      query: (configId) => ({
        url: `/vehicle_routing/config/${configId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["VRPConfigs"],
    }),

    // Validate VRP data before solving
    validateVRP: builder.mutation({
      query: (vrpData) => ({
        url: "/vehicle_routing/validate",
        method: "POST",
        body: vrpData,
      }),
    }),

    // Get distance matrix from Google Maps (via backend to avoid CORS)
    getGoogleMapsDistanceMatrix: builder.mutation({
      query: (locations) => ({
        url: "/vehicle_routing/google-maps-distance-matrix",
        method: "POST",
        body: { locations },
      }),
    }),

    // Solve Pickup and Delivery Problem (PDP) with transfer requests
    solvePDP: builder.mutation({
      query: (pdpData) => ({
        url: "/vehicle_routing/solve-pdp",
        method: "POST",
        body: pdpData,
      }),
      transformResponse: (response) => {
        return response;
      },
      transformErrorResponse: (error) => {
        return {
          status: error.status,
          message: error.data?.error || "Failed to solve PDP problem",
          details: error.data?.details || null,
        };
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useSolveVRPMutation,
  useGetVRPSolutionQuery,
  useSaveVRPConfigMutation,
  useGetVRPConfigsQuery,
  useDeleteVRPConfigMutation,
  useValidateVRPMutation,
  useGetGoogleMapsDistanceMatrixMutation,
  useSolvePDPMutation,
} = mapORApi;