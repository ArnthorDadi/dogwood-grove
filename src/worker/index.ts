import { errorResponse, json } from "./respond";

/**
 * The one Worker: `/api/*` is handled here; every other path is a static asset
 * (wrangler `run_worker_first: ["/api/*"]`). Plain request/response only.
 */
export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/health") {
      if (request.method !== "GET") return errorResponse("method_not_allowed");
      return json({ ok: true });
    }

    if (pathname.startsWith("/api/")) return errorResponse("not_found");

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
