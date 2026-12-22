/**
 * The owner token, derived on her device from her passphrase (FR-043, D4).
 * The passphrase goes into the derivation and nowhere else (FR-044): not into
 * a request, not into storage, not into a log.
 */
import { argon2id } from "hash-wasm";
import { base64ToBytes, bytesToBase64, bytesToBase64Url } from "../../shared/encoding";
import type { KdfParams } from "../../shared/schema";

/** FRD §10 Q1: Argon2id, m = 64 MiB, t = 3, p = 1 (memory in KiB). */
export const ARGON2_PRIMARY = {
  kdf: "argon2id",
  kdf_iterations: 3,
  kdf_memory_cost: 64 * 1024,
  kdf_parallelism: 1,
} as const;

/** Q1's fallback for a device that cannot allocate 64 MiB: m = 19 MiB, t = 2. */
export const ARGON2_FALLBACK = {
  kdf: "argon2id",
  kdf_iterations: 2,
  kdf_memory_cost: 19 * 1024,
  kdf_parallelism: 1,
} as const;

const TOKEN_BYTES = 32;
const PBKDF2_HASH = "SHA-256";

/**
 * The same phrase typed on another keyboard must give the same token, so the
 * text is normalised (NFC) before it is derived.
 */
function passphraseBytes(passphrase: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new TextEncoder().encode(passphrase.normalize("NFC")));
}

/** Derive the owner token for these parameters: 32 bytes, base64url. */
export async function deriveToken(passphrase: string, params: KdfParams): Promise<string> {
  const salt = base64ToBytes(params.kdf_salt);
  if (params.kdf === "argon2id") {
    const bytes = await argon2id({
      password: passphraseBytes(passphrase),
      salt,
      iterations: params.kdf_iterations,
      memorySize: params.kdf_memory_cost ?? ARGON2_PRIMARY.kdf_memory_cost,
      parallelism: params.kdf_parallelism ?? ARGON2_PRIMARY.kdf_parallelism,
      hashLength: TOKEN_BYTES,
      outputType: "binary",
    });
    return bytesToBase64Url(bytes);
  }
  const key = await crypto.subtle.importKey("raw", passphraseBytes(passphrase), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: PBKDF2_HASH, salt, iterations: params.kdf_iterations },
    key,
    TOKEN_BYTES * 8,
  );
  return bytesToBase64Url(new Uint8Array(bits));
}

/** A fresh 16-byte salt from `crypto.getRandomValues()` (FR-046). */
export function newSalt(): string {
  return bytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
}

export type Derive = (passphrase: string, params: KdfParams) => Promise<string>;

/** Q1: fall back when 64 MiB cannot be done within this long. */
export const FALLBACK_AFTER_MS = 1500;

/**
 * Derive a new garden's token with Q1's parameters, falling back to 19 MiB on
 * a device that cannot allocate 64 MiB within 1.5 s: the derivation throws,
 * or takes longer than that. The salt is the same either way.
 */
export async function deriveForSetup(
  passphrase: string,
  derive: Derive = deriveToken,
  now: () => number = () => performance.now(),
): Promise<{ token: string; params: KdfParams }> {
  const kdf_salt = newSalt();
  const primary: KdfParams = { ...ARGON2_PRIMARY, kdf_salt };
  const started = now();
  let slow: string | null = null;
  try {
    const token = await derive(passphrase, primary);
    if (now() - started <= FALLBACK_AFTER_MS) return { token, params: primary };
    slow = token;
  } catch {
    // Could not allocate 64 MiB: fall through to Q1's fallback.
  }
  const fallback: KdfParams = { ...ARGON2_FALLBACK, kdf_salt };
  try {
    return { token: await derive(passphrase, fallback), params: fallback };
  } catch (cause) {
    // A slow 64 MiB token is still a good one.
    if (slow !== null) return { token: slow, params: primary };
    throw cause;
  }
}
