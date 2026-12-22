/**
 * FR-058 in two halves, joined by this fixture. workerd cannot compile the
 * Argon2id WebAssembly at run time, so the derivation is proved in the node
 * project (this passphrase and these parameters derive this token) and the
 * Worker half proves `GET /api/setup` hands back exactly these parameters and
 * that this token then opens `/api/habits`.
 */
export const RECOVERY = {
  passphrase: "a quiet morning in the grove",
  params: {
    kdf: "argon2id",
    kdf_salt: "ZG9nd29vZC1ncm92ZS0xNg==",
    kdf_iterations: 3,
    kdf_memory_cost: 65536,
    kdf_parallelism: 1,
  },
  token: "8XTRyW0M4OdhNokIgEiTG_s7sUKAUxuavaWZolxmxWA",
} as const;
