/**
 * Tokens, no accounts (D4, FR-057). The server stores and compares only the
 * SHA-256 hash of a token (FR-045, FR-051); it never sees a passphrase and
 * never re-derives anything.
 */
import { bytesToHex } from "../shared/encoding";
import { BearerToken } from "../shared/schema";
import { errorResponse } from "./respond";

export type Role = "owner" | "viewer";

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return bytesToHex(new Uint8Array(digest));
}

/** The token from `Authorization: Bearer <token>` (§8.4 rule 5), or null. */
function bearer(request: Request): string | null {
  const match = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "");
  const token = match?.[1];
  return token !== undefined && BearerToken.safeParse(token).success ? token : null;
}

/**
 * The live role a request's token holds: 401 for no token, an unknown one or
 * a revoked one; 403 for a live token of the other role (FR-102).
 */
export async function requireRole(
  request: Request,
  env: Env,
  role: Role,
): Promise<{ ok: true } | { ok: false; response: Response }> {
  const token = bearer(request);
  if (token === null) return { ok: false, response: errorResponse("unauthorized") };
  const row = await env.DB.prepare(
    "SELECT role FROM access WHERE token_hash = ? AND revoked_at IS NULL",
  )
    .bind(await hashToken(token))
    .first<{ role: string }>();
  if (row === null) return { ok: false, response: errorResponse("unauthorized") };
  if (row.role !== role) return { ok: false, response: errorResponse("forbidden") };
  return { ok: true };
}
