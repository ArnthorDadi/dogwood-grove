// Test-only bindings on top of the generated Env (worker-configuration.d.ts).
declare namespace Cloudflare {
  interface Env {
    /** The migrations vitest.config.ts read from ./migrations. */
    TEST_MIGRATIONS: import("cloudflare:test").D1Migration[];
  }
}
