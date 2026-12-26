/**
 * First run and coming back (FRD R-21, §10 Q15). `GET` tells a device with no
 * owner token whether a garden exists and, if so, how to derive its token
 * again; `POST` creates the garden, once.
 */
import { dayIn } from "../../shared/garden";
import { SetupRequest, type SetupState } from "../../shared/schema";
import { hashToken } from "../auth";
import { errorResponse, jsonNoStore, readBody } from "../respond";

/** `GET /api/setup`: the KDF parameters only, never a token, hash or timezone (FR-059). */
export async function getSetup(env: Env): Promise<Response> {
  const row = await env.DB.prepare(
    `SELECT kdf, kdf_salt, kdf_iterations, kdf_memory_cost, kdf_parallelism
       FROM access WHERE role = 'owner' LIMIT 1`,
  ).first<Exclude<SetupState, { kdf: null }>>();
  const body: SetupState = row ?? { kdf: null };
  return jsonNoStore(body);
}

/**
 * `POST /api/setup`: store the hash of the derived token with its KDF
 * parameters and the owner's timezone (FR-045, FR-046). The check for an
 * existing owner and the insert are one statement, so two setups at once
 * leave one owner row; every other attempt is a 409. The empty yard and the
 * purse with its first liter come with it, in the same transaction (R-36).
 */
export async function postSetup(request: Request, env: Env): Promise<Response> {
  const body = await readBody(request, SetupRequest);
  if (!body.ok) return body.response;
  const s = body.value;
  // The garden's first day, which its seasons count from (R-15).
  const today = dayIn(s.timezone, Date.now());
  const [result] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO access
       (token_hash, role, kdf, kdf_salt, kdf_iterations, kdf_memory_cost, kdf_parallelism, timezone)
     SELECT ?, 'owner', ?, ?, ?, ?, ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM access WHERE role = 'owner')`,
    ).bind(
      await hashToken(s.token),
      s.kdf,
      s.kdf_salt,
      s.kdf_iterations,
      s.kdf_memory_cost,
      s.kdf_parallelism,
      s.timezone,
    ),
    // Left alone when they exist: a second setup changes nothing.
    env.DB.prepare("INSERT OR IGNORE INTO yard (id) VALUES (1)"),
    env.DB.prepare("INSERT OR IGNORE INTO purse (id, started_on) VALUES (1, ?)").bind(today),
  ]);
  if (result?.meta.changes !== 1) return errorResponse("conflict");
  return jsonNoStore({ ok: true });
}
