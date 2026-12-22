import type { z } from "zod";
import { bodyCode, type ErrorCode, errorStatus } from "../shared/errors";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" } as const;

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...headers } });
}

/** A response no cache may keep (§8.2, FR-080). */
export function jsonNoStore(body: unknown, status = 200): Response {
  return json(body, status, { "cache-control": "no-store" });
}

/** FR-105: `{ error: { code, message } }`, no stack trace or internal detail (FR-106). */
export function errorResponse(code: ErrorCode): Response {
  const { status } = errorStatus[code];
  const shown = bodyCode(code);
  return json({ error: { code: shown, message: errorStatus[shown].message } }, status);
}

/**
 * Parse a JSON body with its shared schema before any handler logic runs
 * (FR-100). Anything unreadable or off-schema is a 400 and changes nothing.
 */
export async function readBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<{ ok: true; value: z.infer<T> } | { ok: false; response: Response }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: errorResponse("invalid_request") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, response: errorResponse("invalid_request") };
  return { ok: true, value: parsed.data };
}
