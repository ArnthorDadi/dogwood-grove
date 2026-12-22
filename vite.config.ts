import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `pnpm dev` builds this and serves it through `wrangler dev` (workerd).
// `pnpm dev:ui` runs Vite's dev server for fast UI work and proxies /api to a
// `wrangler dev` started separately on its default port.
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
