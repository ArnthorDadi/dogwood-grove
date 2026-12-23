# AGENTS.md — Dogwood Grove

Instructions for anyone — human or AI agent — changing this repository. Read this
before you write code or edit a reference document.

The canonical contracts are the generated documents in `research/`. **Where this
file and a canonical document disagree, the canonical document wins** — and this
file should be fixed in the same change.

## What this is

A cozy garden-and-dog habit tracker for two people. She taps a habit; a plant
grows. He sees the garden and never the habits. The MVP is **only the garden** —
no dog, no accounts, no realtime, no spendable reward, no cost. Two avatars are
drawn (her as the player, him on the porch); they carry no data and never react
to habits (FRD R-28, FR-090). No other figures.

## The canonical documents

| Document | What it decides |
|---|---|
| [`research/frd/FRD.html`](research/frd/FRD.html) | **The contract.** 30 product rules, 149 requirements, 4 screens / 27 states, the six-table data model, the API, the NFRs. Every ticket cites an FR-## / NFR-## / R-##. |
| [`research/design/UI-UX-DESIGN.html`](research/design/UI-UX-DESIGN.html) | The interface: tokens, 28 components, motion, copy, layout, accessibility limits, the sprite model. |
| [`research/design/design-tokens.css`](research/design/design-tokens.css) | The 253 design tokens. The single source of colour, type, spacing, radius, motion. |
| [`research/stack-research/STACK-RECOMMENDATION.html`](research/stack-research/STACK-RECOMMENDATION.html) | The stack and the decisions D1–D16, the ten CI gates G1–G10, the free-tier arithmetic, the tradeoffs. |
| [`research/habit-research/HABIT-RESEARCH.html`](research/habit-research/HABIT-RESEARCH.html) | The product thesis and the anti-patterns the product exists to avoid. |
| [`docs/ENGINEERING.md`](docs/ENGINEERING.md) | Toolchain, CI pipeline, testing strategy, deploy and runbook. |
| [`docs/SPRITE-BRIEF.md`](docs/SPRITE-BRIEF.md) | Art brief, the sprite manifest, the prototype exit criteria. |
| [`docs/PILLARS.md`](docs/PILLARS.md) | The four pillars and the experience goals: the short filter for any new feature or layer. |
| [`docs/LOOP-PROTOTYPE.md`](docs/LOOP-PROTOTYPE.md) | The throwaway loop prototype gate (M0): scope, allowed deviations, exit criteria. |
| [`docs/MILESTONES.md`](docs/MILESTONES.md) | Build order M0–M5 and each milestone's exit criteria. |

**The HTML files are generated.** Edit the Markdown source under
`research/*/source/` and run the build — never hand-edit the generated HTML.
The builds are guards, not formatters: they fail when the document lies about
itself. Do not weaken a guard to make a change pass.

## Hard product invariants — do not break these

These are the rules that make the product what it is. Most are also CI gates
(see `docs/ENGINEERING.md`), but the gate is a backstop, not permission.

1. **No realtime, ever.** No `WebSocket`, `EventSource`, `setInterval` polling,
   long-polling, or `navigator.sendBeacon`. One transport in the system: plain
   HTTP request/response. The partner's page fetches on load and never updates
   while open (FR-081, FR-083, FR-128; D2, D13, C6).
2. **The partner sees the garden, never the habits.** A viewer token reads
   exactly one endpoint, `GET /api/garden`. Its only other endpoints are `POST` and
   `DELETE /api/push/subscribe` (invariant 3); every other path returns 403 for it. The projection is built from `plants` alone: no join to `checkins` or
   `habit_family`, no habit id, name, target, window, check-in, completion date
   or per-habit count. The Zod projection schema must have no field that could
   hold a habit identifier (FR-042, FR-076–FR-080; NFR-011; D3, R-19).
3. **The partner writes nothing to the garden.** No decoration endpoint, no viewer
   write path into the garden or the habit log. The one exception is his own phone's
   notification sign-up: one `push_subscriptions` row per viewer token, saved and
   deleted with that token (FR-076, FR-076b; FRD §10 Q14). The `decorations` table is created by the initial migration and
   stays empty (FR-084, FR-091; D12).
4. **Idempotency is the primary key.** `checkins` has `PRIMARY KEY (habit_id,
   day)`. Never implement "check then insert" in application code (FR-023,
   FR-024; R-03, C8).
5. **Online-first, no offline queue.** A tap with no connection fails visibly
   and records nothing. There is no outbox and no pending record. The optimistic
   transition must roll back when the write fails; `recordHabit` is the **only**
   mutation path; the snapshot type is deeply `readonly` (FR-025, FR-126;
   NFR-014; D5).
6. **No accounts, no auth libraries, no sessions.** The owner token is derived
   on her device from her passphrase; only the derived value is ever sent. The
   server stores a SHA-256 hash of each token, never the plaintext. The
   passphrase is never stored, transmitted, logged or exported (FR-043–FR-046,
   FR-050–FR-051, FR-057; D4).
7. **Tokens never leak.** Every request uses `Authorization: Bearer <token>` —
   never a query string. The **only** exception is the viewer token in its
   `/g/<token>` link. The owner token must never appear in any URL (FR-055,
   FR-056). A notification opens `/g/`, which carries no token (FR-073).
8. **Nothing is lost and nothing regresses.** A plant's stage never decreases; a
   plant is never deleted; a missed day never decays, resets or penalises. No
   streak, score, points, currency, lifetime total, rarity tier, drop rate or
   critical chance. No undo. No shame state (FR-003–FR-015, FR-019a; NFR-014).
9. **Variety is deterministic, never random.** Sequential and cyclic per family
   (FR-019). Cross-pollination retains both parents and adds one hybrid
   (FR-019b–FR-019f).
10. **No notifications to the owner** in the MVP. Push is for the partner only,
    sent after the write succeeds, and a push failure never fails the write
    (FR-071, FR-072, FR-076a; D7).
11. **NFR-009 is absolute.** No `#000000`, `#FFFFFF` or `#FF0000` anywhere in
    the rendered output, including sprite PNG palettes. Use the tokens in
    `design-tokens.css`.
12. **NFR-010 copy gate.** No user-visible string may match
    `behind|missed|failed|streak|owe|only N of|sorry|oops|you failed`. The
    approved copy is §7.5 of the design document — use it verbatim. New strings
    must pass the gate and be added to that table.
13. **NFR-011.** No string, accessible name, route bundle or payload reachable
    with a viewer token may name a habit.
14. **No React effect hooks.** `useEffect`, `useLayoutEffect` and
    `useInsertionEffect` are banned in this repository's code (D15). Read
    external state with `useSyncExternalStore`; do DOM work in event handlers or
    ref callbacks; start the initial fetch in the store module, outside React.
    Enforced by ESLint, `pnpm gates` and a Claude Code hook. An exception needs
    a recorded decision first — never an `eslint-disable`.

## Stack and dependency rules

The stack is decided in the stack research (§6, §11); `package.json` pins the
versions. The approved stack:

- **TypeScript (strict)** — `strict`, `exactOptionalPropertyTypes`,
  `noUncheckedIndexedAccess`. Do not use `as` assertions to silence errors.
- **React 19 + Vite 8**, client-rendered SPA.
- **Tailwind CSS v4** for chrome only; the garden canvas is hand-authored CSS.
  v4 is CSS-first: one `@import "tailwindcss";`, no JS config file, no
  `@tailwind base/components/utilities`. Unknown utilities fail **silently** —
  check the built output.
- **Zod 4** for validation — the shared request/response schema module is
  imported by both the client and the Worker (FR-100, FR-101). Use v4 idioms.
- **hash-wasm** for Argon2id only: the owner token is derived on her device
  with the FRD §10 Q1 parameters (m = 64 MiB, t = 3, p = 1). WebCrypto has no
  Argon2id; do not hand-roll one or swap in another KDF without an FRD change.
- **Cloudflare Workers + D1**, one Worker serving static assets and `/api/*`,
  `wrangler`, `workerd`. Web APIs only: no `node:fs`, no Node `http` server.
  `wrangler dev` runs the real runtime.
- **Plain SQL** with parameterised queries and `.bind()`. **No ORM.** Migrations
  are plain `.sql` files. The schema is **exactly six tables** (NFR-027).
  Never write `DROP TABLE` in a migration (G2).
- **State**: hand-written store module + `useSyncExternalStore`. **No** zustand,
  redux, react-query, jotai, mobx or valtio (NFR-015, G5). No effect hooks
  (invariant 14).
- **Push**: standard Web Push (VAPID) via `web-push`; service worker `onpush`.
- **PWA**: `vite-plugin-pwa` for manifest + app-shell service worker only.
  **Never cache `/api/*` or intercept a POST** (FR-125, G9). Cache names are
  versioned and old caches deleted on activate (FR-127).
- **Tooling**: pnpm, ESLint 9 flat config, Prettier 3, husky/lint-staged,
  Vitest + `@cloudflare/vitest-plugin`; browser checks with
  `@playwright/test` + `@axe-core/playwright`, dev dependencies only (D14).
- **No auth library** (`next-auth`, `@clerk/*`, `@supabase/*`, `firebase`,
  Auth.js, …) — FR-057, G4. **No realtime library** — see invariant 1.
- **One vendor only.** No second hosted service, no paid tier, no billing flag
  in Wrangler config (NFR-019, NFR-020, NFR-028).

A new dependency that is not in the stack document is a **stack decision**, not
a detail. Do not add one silently.

## Implementation rules that are easy to get wrong

- **One shared definitions module** holds the twelve habits and twelve plots,
  imported by both the client and the Worker — never declared twice (FR-013).
  The habits sit in a file of their own that the partner's route never imports.
  Plot ids are neutral numbers (`plot.01` to `plot.12`) and never name a habit
  (R-07, FRD §10 Q11).
- **A plant grows with its own completed days, not with the 7-day window**
  (FRD R-05). It blooms on its seventh; the next tap starts a new plant. The
  growth number is never displayed and never in the projection (FR-040, FR-077).
- **The client never sends a plant, family, stage or window.** It sends
  `{habit_id, day}`; the server decides everything else (protocol invariants).
- **The client computes `day` once, at the moment of the tap**, in the owner's
  IANA timezone. The server sets `created_at` (FR-035–FR-037, R-24).
- **CSV is generated by a CSV library**, never by string concatenation (FR-063).
- **The export runs from the cron handler only** — never inside a request
  handler. It is cumulative, writes four files
  (`garden/plants.csv`, `garden/checkins.csv`, `garden/habit-family.csv`,
  `garden/manifest.json`) and the manifest carries the schema version, export
  timestamp, row counts and complete DDL (FR-062–FR-068; NFR-021).
- **The export never contains** the passphrase, owner token, token hashes, KDF
  salt, viewer token or push subscription endpoints (FR-065).
- **The service worker is registered only in production** (`devOptions.enabled:
  false`) and never caches the API.
- **Every error response** has the shape `{ "error": { "code", "message" } }`
  with `code` from the fixed enum and no stack trace, SQL fragment or internal
  identifier. `404` and `401` bodies are identical (FR-103, FR-105, FR-106).
- **`GET /api/garden` is `Cache-Control: no-store`** (FR-080).
- **Every request is validated with Zod before handler logic** (FR-100).
- **Tokens are random from `crypto.getRandomValues()`** — never `Math.random()`
  (FR-050). Viewer token: 128 bits, Crockford Base32, 26 characters.
- **Push subscription** happens inside a direct user gesture. A subscription
  returning 404 or 410 is deleted and not retried (FR-074, FR-076b).
- **Owner preferences** (wind-down hour, audio toggle) live in `localStorage`
  only, never on the server (FR-069). Audio is muted by default (FR-070).
- **`workers.dev` and default User-Agents:** when calling the app from a script
  or HTTP client, send a descriptive `User-Agent` — Cloudflare's workers.dev
  returns error 1010 for default library UAs.
- **No `setInterval`.** If you feel the urge to "keep the garden fresh", stop:
  that is the single highest-risk hallucination in the project.

## Design and UI rules

- **Token discipline.** Use the semantic tokens in `design-tokens.css`; do not
  hard-code hexes in components. No token names change between themes — only
  values behind them. Never re-declare a semantic token locally to "fix" a
  colour.
- **Theme.** The theme follows the clock band, read once on page load: light
  in morning and day (05–17), dark in golden hour and night (17–05), unless the
  stored Lighting preference (follow the clock / always day / always night,
  `localStorage` only) says otherwise. No timer re-reads the clock. The token
  file's bare `:root` holds the light values and `[data-theme="dark"]`
  overrides them, so set the attribute on boot — never rely on the OS media
  query. Both themes are built and contrast-checked; do not fork the token
  file.
- **Garden rendering.** 32 px plant tile; integer scale only, chosen by
  viewport width — 2× below 360 CSS px, 3× from 360 to 767, 4× from 768 —
  with `image-rendering: pixelated`. Colour outlines, never black; one shared
  sprite palette (design §11). DOM elements with sprites, **not** a `<canvas>`
  (design §11.7). No `filter`, `blur`, `backdrop-filter` or sub-pixel transform
  on the sprite layer (NFR-012). Do not use a CSS framework for the sprite
  layer.
- **Shapes and layout** follow design §6–§7: accessible names are exact
  (e.g. `"Read. Foxglove, bud. Today is done."` on the owner's plot;
  `"Foxglove, in flower."` on the partner's); the yard scrolls vertically,
  never horizontally; plots have no box, border or halo; every interactive control is at least 44 × 44 CSS px (NFR-007).
- **Motion.** Every animation has a duration, an easing and a reduced-motion
  fallback from design §8. `prefers-reduced-motion` is honoured. No confetti,
  sparkle, burst, shake, flash or celebratory sting.
- **No web fonts, no pixel font.** All text, including signs and plot name
  planks in the scene, is real DOM text in the system stack, `ui-rounded`
  first. Never draw text into a sprite.
- **No red.** The palette has no red; do not introduce an alarm colour.
- **Assets.** `docs/SPRITE-BRIEF.md` is the art brief. Sheet budget: all sprites
  + audio ≤ 2 MB, each file ≤ 200 KB (NFR-006); app shell JS ≤ 300 KB gzipped
  (NFR-005); no main-thread task over 50 ms while rendering the garden
  (NFR-013).

## Testing and gates

The pipeline and the full gate list live in `docs/ENGINEERING.md`. The short
version:

- **From the first commit:** `tsc --noEmit`, `eslint`, `vitest run` (G10), plus
  the projection-leak and idempotency tests (NFR-017, NFR-018).
- **As soon as the relevant code exists (D10):** G1, G6, G7, G8 first; then G2,
  G3, G4, G5, G9. The full G1–G10 table is in `docs/ENGINEERING.md`.
- **Do not delete, skip or weaken a test to make a build pass.** If a test is
  wrong, the requirement in the FRD decides — cite it.
- **Manual inspection requirements** (WCAG, keyboard traversal, visual states)
  are still requirements. Record how they were checked.
- **Never add a placeholder, `TODO` or lorem ipsum to user-facing copy.**

## Commands

Node is pinned in `.nvmrc` (wrangler needs ≥ 22.19). The scripts:

```bash
pnpm install
pnpm dev            # staging-mode build, then wrangler dev: shell + /api through workerd on :8787
pnpm dev:ui         # Vite dev server with HMR; proxies /api to a wrangler dev on :8787
pnpm typecheck      # wrangler types --check, then tsc --noEmit on app, worker, node configs
pnpm lint           # eslint (effect-hook ban included) + prettier --check
pnpm test           # vitest run: worker project (workerd) + node project
pnpm build          # production bundle
pnpm build:staging  # the same plus the view-only developer menu (D16)
pnpm gates          # content gates (scripts/gates.mjs); also run by husky and the Claude hooks
pnpm sprites        # placeholder sprites into public/sprites/; never overwrites real art
pnpm e2e            # Playwright + axe on the built app in wrangler dev (D14)
pnpm deploy:staging # build:staging, then wrangler deploy --env staging (CI does this on main)
pnpm deploy:production # build, then wrangler deploy --env production (CI: manual run)
scripts/provision.sh   # first-time Cloudflare setup wizard (ENGINEERING §7.1)
```

After changing `wrangler.jsonc`, run `pnpm types` and commit
`worker-configuration.d.ts`. Tailwind's automatic source detection stays on
(the token file holds the plain `@import "tailwindcss";`), so
`src/client/index.css` keeps a deny-list of `@source not` lines for the docs,
the Worker, the tests and the generated types. A new top-level folder that holds
class-like text needs a `@source not` line there, or its stray CSS can carry
banned colours into the build (NFR-009); check the built CSS.

Documentation builds — edit the source, then rebuild:

```bash
cd research/frd && python3 build_report.py
cd research/design && python3 build_report.py
cd research/stack-research && python3 build_report.py
cd research/habit-research && python3 build_report.py
```

## Editing the reference documents

- Edit `research/*/source/*`, never the generated `.html`.
- If you change a decision or number, the build guard must still pass — or be
  updated for the new truth. Do not remove the guard.
- The design palette is generated by `research/design/source/palette_gen.py`.
  If you change a colour in the token file, change the generator, and the build
  will verify both agree.
- `docs/ENGINEERING.md` and `docs/SPRITE-BRIEF.md` are hand-written living
  documents. Update them when the pipeline, the stack specifics or the art
  manifest change.

## Common agent traps in this repository

- Reaching for an auth library, an ORM, a state library, a component library or
  a second host because the pattern is familiar. None of them are allowed.
- Adding polling "to keep the garden fresh" (invariant 1).
- Reaching for `useEffect` to sync, fetch or subscribe (invariant 14).
- Storing or transmitting the passphrase, or logging a token.
- Putting the owner token in a URL. Only the viewer link carries a token.
- Adding a habit field to the projection "just for the partner's tooltip".
- Writing a destructive migration (`DROP TABLE`, table rebuild).
- Hand-rolling CSV escaping instead of using the library.
- Writing Tailwind v3 syntax into a v4 project.
- Adding a colour outside the token file — especially pure black, white or red.
- Writing a user-visible string that matches the NFR-010 regex, or a habit name
  into a viewer-facing surface.
- Making a failed write disappear silently instead of rolling back and showing
  the approved copy.
- Editing the generated HTML or weakening a guard.

If a task seems to require breaking one of these, stop and say so rather than
work around it.
