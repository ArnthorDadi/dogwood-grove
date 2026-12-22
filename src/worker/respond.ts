import { type ErrorCode, errorStatus } from "../shared/errors";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" } as const;

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

/** FR-105: `{ error: { code, message } }`, no stack trace or internal detail (FR-106). */
export function errorResponse(code: ErrorCode): Response {
  const { status, message } = errorStatus[code];
  return json({ error: { code, message } }, status);
}
