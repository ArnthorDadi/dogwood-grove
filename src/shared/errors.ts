/**
 * The fixed error-code enum (FRD §8.3, FR-105). Messages are for the API body
 * only; the client shows the design §7.5 copy, never these strings.
 *
 * A 404 carries the 401 body, code and message alike (§8.3: "The body is
 * identical to the 401 body", FR-103), so an unknown path and an unknown token
 * cannot be told apart by their bodies.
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

/** The code written into the body: a 404 says what a 401 says. */
export function bodyCode(code: ErrorCode): ErrorCode {
  return code === "not_found" ? "unauthorized" : code;
}
