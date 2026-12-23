/**
 * D16: true in the Vite dev server and a `--mode staging` build, false in the
 * production build. Replaced by a literal at build time (vite.config.ts), so
 * a branch on it is removed from the production bundle.
 */
declare const __DEV_MENU__: boolean;
