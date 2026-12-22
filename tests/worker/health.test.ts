import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { errorStatus } from "../../src/shared/errors";

describe("GET /api/health", () => {
  it("answers {ok:true} as JSON from the Worker", async () => {
    const res = await SELF.fetch("https://dogwood-grove.test/api/health");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^application\/json/);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("refuses another method with 405 and the error shape (FR-104, FR-105)", async () => {
    const res = await SELF.fetch("https://dogwood-grove.test/api/health", { method: "POST" });
    expect(res.status).toBe(405);
    expect(await res.json()).toEqual({
      error: { code: "method_not_allowed", message: errorStatus.method_not_allowed.message },
    });
  });

  it("answers an unknown /api path with 404 and the 401 body (FR-103, FR-105)", async () => {
    const res = await SELF.fetch("https://dogwood-grove.test/api/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "unauthorized", message: errorStatus.unauthorized.message },
    });
  });
});
