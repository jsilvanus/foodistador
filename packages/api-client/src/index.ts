import { Fetcher, type Middleware } from "openapi-typescript-fetch";
import type { paths } from "@foodistador/api-types";

export type ApiPaths = paths;
export type { Middleware };

export function createApiClient(
  baseUrl = "/api/v1",
  init: RequestInit = {},
  middleware: Middleware[] = [],
) {
  const fetcher = Fetcher.for<paths>();
  fetcher.configure({
    baseUrl,
    init,
    use: middleware,
  });
  return fetcher;
}
