/**
 * The fixed error-code enum (FRD §8.3, FR-105). The 401 and 404 bodies are
 * identical (FR-103), so they share one message.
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
