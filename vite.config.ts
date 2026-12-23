import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `pnpm dev` builds this and serves it through `wrangler dev` (workerd).
// `pnpm dev:ui` runs Vite's dev server for fast UI work and proxies /api to a
// `wrangler dev` started separately on its default port.
//
// D16: the view-only developer menu is decided at build time. It is compiled
// in for the Vite dev server and for a `--mode staging` build (`pnpm dev`,
// `pnpm build:staging`, the staging deploy) and is dead code everywhere else,
// so the production bundle holds none of it. CI greps the production build to
// prove that (scripts/check-prod-bundle.sh).
export default defineConfig(({ command, mode }) => ({
  plugins: [react(), tailwindcss()],
  define: {
    __DEV_MENU__: JSON.stringify(command === "serve" || mode === "staging"),
  },
  server: {
    proxy: { "/api": "http://localhost:8787" },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
}));
