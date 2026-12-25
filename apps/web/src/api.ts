import { createApiClient } from "@foodistador/api-client";

export const apiClient = createApiClient(
  import.meta.env.VITE_API_URL ?? "/api/v1",
);
