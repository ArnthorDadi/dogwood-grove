import { errorResponse, json } from "./respond";
import { postCheckin } from "./routes/checkin";
import { getHabits } from "./routes/habits";
import { getSetup, postSetup } from "./routes/setup";

type Handler = (request: Request, env: Env) => Promise<Response> | Response;

/**
 * The `/api` routes (FRD §8). A path not listed is a 404; a listed path with
 * a method it lacks is a 405, decided before any token is read (FR-104).
 */
const ROUTES: Record<string, Partial<Record<string, Handler>>> = {
  "/api/health": { GET: () => json({ ok: true }) },
  "/api/setup": { GET: (_request, env) => getSetup(env), POST: postSetup },
  "/api/habits": { GET: getHabits },
  "/api/checkin": { POST: postCheckin },
};

/**
 * The one Worker: `/api/*` is handled here; every other path is a static asset
 * (wrangler `run_worker_first: ["/api/*"]`). Plain request/response only.
 */
export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request);

    const route = Object.hasOwn(ROUTES, pathname) ? ROUTES[pathname] : undefined;
    if (route === undefined) return errorResponse("not_found");
    const handler = Object.hasOwn(route, request.method) ? route[request.method] : undefined;
    if (handler === undefined) return errorResponse("method_not_allowed");
    try {
      return await handler(request, env);
    } catch {
      // FR-106: no stack trace, SQL fragment or identifier leaves the Worker.
      return errorResponse("internal_error");
    }
  },
} satisfies ExportedHandler<Env>;
