/**
 * The one way the client talks to the Worker. A token travels only in
 * `Authorization: Bearer`, only to the app's own origin (FR-055, FR-056):
 * paths are fixed `/api/...` strings, never built from a token.
 */
import type { ActionName, ACTIONS } from "../shared/schema";

export type ApiPath = "/api/setup" | "/api/habits" | (typeof ACTIONS)[ActionName]["path"];

export type Fetch = (input: string, init: RequestInit) => Promise<Response>;

export interface ApiRequest {
  method: "GET" | "POST" | "DELETE";
  token?: string;
  body?: unknown;
}

export function apiFetch(fetchFn: Fetch, path: ApiPath, req: ApiRequest): Promise<Response> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (req.token !== undefined) headers["authorization"] = `Bearer ${req.token}`;
  const init: RequestInit = { method: req.method, headers, credentials: "omit", cache: "no-store" };
  if (req.body !== undefined) {
    headers["content-type"] = "application/json";
    init.body = JSON.stringify(req.body);
  }
  return fetchFn(path, init);
}
