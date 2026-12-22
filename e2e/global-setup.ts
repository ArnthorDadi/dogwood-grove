import { randomBytes } from "node:crypto";
import { request, type FullConfig } from "@playwright/test";

/**
 * Sets the garden up once, as her device would after deriving the token: the
 * server only ever sees a 43-character token and the KDF parameters (FR-043).
 * The token is random here because no passphrase is involved; the tests read
 * it from the environment to open the garden.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL;
  if (baseURL === undefined) throw new Error("no baseURL");
  const token = randomBytes(32).toString("base64url");
  const api = await request.newContext({ baseURL });
  const res = await api.post("/api/setup", {
    data: {
      token,
      timezone: "Atlantic/Reykjavik",
      kdf: "argon2id",
      kdf_salt: randomBytes(16).toString("base64"),
      kdf_iterations: 3,
      kdf_memory_cost: 65536,
      kdf_parallelism: 1,
    },
  });
  if (!res.ok()) throw new Error(`setup answered ${res.status()}: ${await res.text()}`);
  await api.dispose();
  process.env.E2E_OWNER_TOKEN = token;
}
