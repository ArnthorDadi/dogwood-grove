import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `pnpm dev` builds this and serves it through `wrangler dev` (workerd).
// `pnpm dev:ui` runs Vite's dev server for fast UI work and proxies /api to a
// `wrangler dev` started separately on its default port.
//
// D16: VITE_IS_DEV in the committed .env.<mode> files decides whether the
// view-only developer menu is compiled in: true for this dev server and for a
// `--mode staging` build (`pnpm dev`, `pnpm build:staging`, the staging
// deploy), false for production, whose bundle holds none of it. CI greps the
// production build to prove that (scripts/check-prod-bundle.sh).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { "/api": "http://localhost:8787" },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
