/**
 * The fixed error-code enum (FRD §8.3, FR-105). Messages are for the API body
 * only; the client shows the design §7.5 copy, never these strings. 401 and 404
 * share a message; whether their bodies must be fully identical (FR-103 vs the
 * two codes in §8.3) is settled by the auth ticket.
 */
const UNKNOWN = "That link doesn't work.";

export const errorStatus = {
  invalid_request: { status: 400, message: "That request wasn't understood." },
  unauthorized: { status: 401, message: UNKNOWN },
  forbidden: { status: 403, message: "That isn't available here." },
  not_found: { status: 404, message: UNKNOWN },
  method_not_allowed: { status: 405, message: "That isn't available here." },
  conflict: { status: 409, message: "That can't be done right now." },
  rate_limited: { status: 429, message: "The garden is busy. Try again later." },
  internal_error: { status: 500, message: "Something went wrong." },
} as const satisfies Record<string, { status: number; message: string }>;

export type ErrorCode = keyof typeof errorStatus;
