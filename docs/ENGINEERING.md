# Engineering guide — Dogwood Grove

> **Behind the FRD since 2026-12-24.** The economy loop replaced the garden-only loop
> (FRD §10 Q17). This page still describes the earlier loop where it names six tables,
> `recordHabit`, the 7-day window, varieties, crosses or four export files. The FRD
> wins; revising this page is an M4 exit criterion (`MILESTONES.md`).

How the project is built, tested, gated, deployed and run.

**Authority.** The FRD ([`research/frd/FRD.html`](../research/frd/FRD.html)) is the
contract; the stack research
([`research/stack-research/STACK-RECOMMENDATION.html`](../research/stack-research/STACK-RECOMMENDATION.html))
fixes the toolchain and the ten gates; the design document
([`research/design/UI-UX-DESIGN.html`](../research/design/UI-UX-DESIGN.html))
fixes tokens and interface behaviour. This document turns those decisions into a
pipeline and a runbook — where it disagrees with a contract document, the
contract wins. [`AGENTS.md`](../AGENTS.md) is the short list of rules an agent
must not break.

## 1. Target toolchain

From the stack research §6:

| Layer | Choice |
|---|---|
| Language | TypeScript 5.9+, `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`; Zod 4 |
| Frontend | React 19, client-rendered SPA |
| Build | Vite 8 + `@vitejs/plugin-react` |
| Styling | Tailwind CSS v4 (CSS-first) for chrome; hand-authored CSS for the sprite layer; no component library |
| Client state | hand-written store module + `useSyncExternalStore`; deeply `readonly` snapshot; one mutation path — `recordHabit` |
| Transport | plain HTTP request/response — no websocket, SSE, long-polling or polling |
| Backend | Cloudflare Workers (`workerd`), one Worker serving static assets + `/api/*`; `wrangler` 4 |
| Database | Cloudflare D1, plain SQL, parameterised `.bind()`, six tables, `.sql` migrations |
| Identity | none — passphrase-derived owner token (Argon2id, derived on device) + random 128-bit viewer token; SHA-256 hashes stored |
| Push | standard Web Push (VAPID) via `web-push`; service worker `onpush` |
| PWA | `vite-plugin-pwa`; manifest + app-shell service worker only; `/api/*` never cached |
| Export | daily Cloudflare Cron Trigger → four files → a Git repository via the GitHub Contents API |
| Hosting | one Worker on the free `workers.dev` subdomain (no custom domain) |
| CI/CD | GitHub Actions, `ubuntu-latest` only → `wrangler deploy` |
| Testing | Vitest + `@cloudflare/vitest-plugin` |
| Lint/format | ESLint 9 flat config + Prettier 3 + husky/lint-staged; pnpm |

Versions are pinned in `package.json`; Node in `.nvmrc` (24; wrangler needs ≥ 22.19).
Tailwind builds through its official `@tailwindcss/vite` plugin.
`@cloudflare/vitest-plugin` is the renamed `@cloudflare/vitest-pool-workers`
(deprecated under the old name), which also moves Vitest to 5. A new dependency
outside this table is a stack decision — update the stack document first.

## 2. Repository shape (baseline)

The scaffold ticket creates the application tree. The baseline shape:

```
src/
  client/        React SPA source
  worker/        Worker entry, route handlers, cron handler, auth, export, push
  shared/        the modules BOTH sides import:
                   - Zod request/response schemas (one module, FR-101)
                   - the twelve plots, and in a separate file the twelve habits and
                     the plot-to-habit table, which the partner's route never
                     imports (FR-013)
                   - the pure domain rules (window, stage, variety, cross, season)
migrations/      plain .sql files; never DROP TABLE
public/
  sprites/       32 × 32 sprite sheets — see docs/SPRITE-BRIEF.md
  audio/         three small sounds
tests/           unit + integration tests
wrangler.jsonc   bindings, assets, cron trigger, vars (never secret values)
```

The `shared/` module boundary is load-bearing: the client never decides a
variety, family, stage or window (protocol invariants, FRD §8.4). If the client
needs a rule, the rule lives in `shared/` and the Worker calls the same code.

## 3. Configuration and secrets

The exact binding names are fixed by the scaffold ticket and recorded in
`wrangler.jsonc`. The intended configuration:

| Name | Kind | Purpose |
|---|---|---|
| `DB` | D1 binding | the only database |
| `ASSETS` | static assets binding | the built SPA and `/sprites`, `/audio` |
| `VAPID_PUBLIC_KEY` | var | Web Push application server key — also served to the partner's client |
| `VAPID_PRIVATE_KEY` | **secret** | signs push messages |
| `EXPORT_GITHUB_TOKEN` | **secret** | fine-grained token, contents write on the export repo only |
| `EXPORT_REPO` | var | `owner/repo` of the private export repository |
| `EXPORT_BRANCH` | var | branch to commit to (default `main`) |
| `VITE_IS_DEV` | page build setting | `true` shows the developer menu (D16); in the committed `.env.staging`, `.env.development` and `.env.production` |
| commit identity | var | a generic, non-personal author/committer (no PII — NFR-022) |

- **Production secrets** are set with `wrangler secret put <NAME>`; they never
  appear in `wrangler.jsonc`, the repository, or a build log (G3).
- **Page build settings** are `VITE_*` lines in the committed `.env.<mode>`
  files. They end up in the public bundle, so they are never secrets. Keep a
  personal `.env` free of active lines: wrangler loads them into the Worker and
  `pnpm typecheck` then fails.
- **Local development secrets** go in `.dev.vars`, which is gitignored. Never
  commit `.dev.vars`.
- **No billing flag, no paid tier, no card path** in the Wrangler config
  (NFR-019, NFR-020, NFR-028).
- **Owner decisions (confirmed 20 December 2026 — recorded in FRD §10, design
  §13, design §12):**
  - KDF: Argon2id m = 64 MiB, t = 3, p = 1, with a fallback to m = 19 MiB on a
    device that cannot allocate 64 MiB within 1.5 s.
  - Passphrase: ≥ 12 chars with 3 character classes, or ≥ 20 chars.
  - Export: repository **private**; the **KDF salt is withheld** (FR-065
    governs — omit the salt), so a restore re-runs setup with a fresh salt.
  - Wind-down hour: 21:00, adjustable 18:00–23:00.
  - Hybrid colour table: design §3.8 / §11.5 (OKLCH midpoint, +0.045 chroma
    bump bounded by `C_MAX`, fixed neutral fallback).
  - Owner-token rotation: yes in principle, not in the MVP.
  - Design §12 conflict resolutions accepted. The yard is a 120 art px column at
    2× below 360 px, 3× to 767 px and 4× from 768 px, with six rows of two plots
    either side of a path, scrolling vertically (design §6.1 / §11.1).

## 4. CI pipeline

GitHub Actions on `ubuntu-latest` only (a macOS runner would burn the quota).
The scaffold ticket writes `.github/workflows/ci.yml`; the order is fixed:

```
install → typecheck → lint → test → build → gates → (main only) deploy
```

| Stage | What runs |
|---|---|
| Install | `pnpm install --frozen-lockfile` |
| Typecheck | `tsc --noEmit` (strict flags; NFR-016) |
| Lint | `eslint` (zero errors; NFR-016; includes the D15 effect-hook ban) + Prettier check |
| Test | `vitest run` — unit + `@cloudflare/vitest-plugin` integration |
| Build | production bundle, then `scripts/check-prod-bundle.sh` proves it holds none of the developer menu (D16); measures the app-shell JS size (NFR-005) and asset budget (NFR-006) |
| Gates | the ten CI gates plus the FRD deterministic checks below |
| Deploy | staging on every push to `main` that is still its newest commit, only after every earlier stage (and the e2e job) is green; production by a manual run of the "Deploy production" workflow; migrations are additive and reviewed (see §7) |

### 4.1 The ten gates (G1–G10)

From the stack research §3.12. **D10 governs when they land:** the content gates
G1–G9 are written once there is code to gate; G10 is in the pipeline from the
first commit. The two FRD-required tests (NFR-017 projection leak, NFR-018
idempotency) are G6 and G7 and must be in the pipeline as soon as their route
exists — do not merge the first projection route without G6.

| Gate | Check | Rejects | Lands |
|---|---|---|---|
| G1 | grep source for `setInterval`, `EventSource`, `new WebSocket`, `navigator.sendBeacon` | realtime reintroduction | first client/Worker code |
| G2 | grep migration files for `DROP TABLE` | destructive migrations | first migration |
| G3 | grep tracked files for `GITHUB_TOKEN`, VAPID private-key patterns, token literals | committed secrets | first commit |
| G4 | forbid `auth`, `@clerk/*`, `next-auth`, `firebase`, `@supabase/*` in `package.json` | auth/vendor dependencies | scaffold |
| G5 | forbid `zustand`, `redux`, `@tanstack/react-query`, `jotai`, `mobx`, `valtio` | state libraries | scaffold |
| G6 | test: `GET /api/garden` with a viewer token returns no habit id, name or check-in data | projection leak | with the projection route (NFR-017) |
| G7 | test: duplicate `POST /api/checkin` for `(habit_id, day)` grows no second plant or check-in | broken idempotency | with the check-in route (NFR-018) |
| G8 | test: a failed check-in write rolls the optimistic state back | silent loss | with the client write path |
| G9 | test: the service worker never caches `/api/` and never intercepts a `POST` | offline queue by accident | with the service worker |
| G10 | `tsc --noEmit`, `eslint`, `vitest run` | type/lint/regression | **first commit** |

**The writing order when gates land (D10):** G1, G6, G7 and G8 first — they are
the four requirements an agent is most likely to break, and each is one grep or
one test.

### 4.2 Deterministic checks beyond G1–G10

The FRD's `deterministic check` verification rows are CI scripts, not manual
reviews. Group them into one `gates` script (or a few jobs) as their subjects
appear:

| Check | Requirement | Asserts |
|---|---|---|
| Bundle size | NFR-005 | app shell ≤ 300 KB gzipped, excluding lazily loaded sprites/audio |
| Asset budget | NFR-006 | sprites + audio ≤ 2 MB total, ≤ 200 KB each |
| Forbidden hexes | NFR-009 | no `#000000`, `#FFFFFF`, `#FF0000` in CSS/tokens **or sprite PNG palettes** |
| Copy regex | NFR-010 | no shipped user-visible string matches the forbidden regex |
| Viewer-surface habit regex | NFR-011 | no habit name or id in the viewer route bundle or projection |
| Sprite rendering | NFR-012 | `image-rendering: pixelated`; no `filter`, `blur`, `backdrop-filter` matching `.garden-sprite` |
| Snapshot/mutation shape | NFR-014 | snapshot deeply `readonly`; one mutation path `recordHabit` |
| No state libs | NFR-015 | (same list as G5) |
| No billing / one vendor | NFR-019, NFR-020, NFR-028 | no billing flag; no paid/metered SDK; one cron only |
| No PII columns | NFR-022 | migration DDL contains no email/name/phone/profile/address/birthday column |
| Six tables | NFR-027 | migrations parse to exactly six tables; the manifest DDL parses to the same set |
| Token/CSS parity | design build | the palette generator and `design-tokens.css` agree on every hex (run `python3 build_report.py` in `research/design`) |

The FRD's `deterministic check` column is the authoritative list — when a
requirement names one, it belongs in the pipeline.

### 4.2.1 `pnpm gates` today, and the Claude Code hooks

`scripts/gates.mjs` holds the content gates; the rules themselves live in
`scripts/gate-rules.mjs` so every caller shares one definition. It reads the
files git tracks or would track (so ignored local files such as `.dev.vars`
and `private/` stay out), plus `dist/` when a build exists, and prints one
`file:line` entry per violation, naming the rule and the requirement.

| Check | Scope | Notes |
|---|---|---|
| G1 realtime | `src/`, `public/`, `index.html` | `setInterval`, `EventSource`, `WebSocket*` (incl. `WebSocketPair`), `sendBeacon`; comments count |
| D15 effect hooks | same | second line of defence behind ESLint |
| G2 `DROP TABLE` | `migrations/*.sql` | also when a comment splits the two words (read from the SQL scanner in `scripts/schema-gate.mjs`) |
| NFR-027 six tables | all migrations, applied in order to an in-memory SQLite (`node:sqlite`, `scripts/schema-gate.mjs`), one statement at a time | exactly `access`, `checkins`, `decorations`, `habit_family`, `plants`, `push_subscriptions`, read back from `sqlite_master`. A migration fails if SQLite refuses it, if `ATTACH`, `DETACH`, `VACUUM` or `load_extension` appears as an unquoted word (D1 refuses these, and they reach outside the checked database; a column named `vacuum` must be quoted), or if a parameter marker `$ @ : ?` appears outside a string (one tokenising pass reads strings, quoted names and comments as SQLite does) |
| NFR-022 personal data | the same SQLite, read after every statement, generated columns included | no column containing mail, phone, birth, bday, surname, nickname, address, name, profile or mobile, nor the word tel or dob (`userdob` too). Deliberately wide, with no allow-list: an exception is a code change with its reason. A column added then dropped still fails, in the same migration or a later one: applied migrations are never edited |
| G3 secrets | every file git tracks or would track, except `pnpm-lock.yaml` | GitHub tokens, private keys, `*_TOKEN` / `VAPID_PRIVATE_KEY` literals in env, YAML or JSON form |
| G4 / G5 | `package.json` | auth (`auth`, `next-auth`, `@clerk/*`, …) and state libraries |
| NFR-009 | `src/`, `public/` (incl. the web manifest), `dist/`, `index.html`, `vite.config.ts`, `design-tokens.css`; PNGs in `src/`, `public/`, `dist/` | the three exact colours as opaque hex or `rgb()`, as `black`/`white`/`red` keywords in hand-written CSS, and in PNG palettes and opaque pixels. CSS comments are skipped. Alpha forms (`#0009`) and transparent (`#0000`) are other colours and pass. PNGs must be non-interlaced 8-bit indexed, RGB or RGBA |
| NFR-010 | strings, template literals (holes read as a digit) and JSX text in `src/`; `index.html` text and attribute values | word-bounded, so "flower" passes |
| NFR-006 budget | every file under `public/sprites/` and `public/audio/` | each ≤ 200 000 bytes and all together ≤ 2 000 000 bytes, measured gzipped (the FRD's "total transferred size") |

Still to add as their subjects appear: the NFR-005 bundle budget, NFR-011 viewer
bundle, NFR-012 sprite CSS, and the NFR-027 manifest-DDL half (with the export).

`pnpm gates` runs in CI after the build, and in the husky pre-commit hook after
lint-staged. Claude Code runs the per-file rules through the project hooks in
`.claude/settings.json` (scripts in `scripts/hooks/`); the whole-schema checks
(NFR-027, NFR-022) run in `pnpm gates`, so in the Stop hook, not per edit:

- **PreToolUse `Edit|Write|MultiEdit`:** blocks an edit whose new text breaks
  a gate in its file's scope (a G4/G5 name added to `package.json` too), and
  any edit to a generated `research/*/*.html`. Paths inside an agent
  worktree are gated as their own repo paths.
- **PreToolUse `Bash`:** blocks installing a G4/G5 package.
- **PostToolUse `Edit|Write|MultiEdit`:** Prettier on the edited file.
- **Stop:** refuses any `.skip` / `.only` / `.skipIf` / `.todo` / `xit(`
  the branch adds to `tests/` or `src/` since it left `main` (committed or
  not); when code changed in the working tree, runs `tsc` on the three
  configs, `eslint` and the gates. Vitest is left to pre-commit and CI.
  Guarded by `stop_hook_active`.

The hook scripts run on the system Node, so they never call `wrangler`.

### 4.3 Guard discipline

A gate is never deleted, skipped or weakened to make a change pass. If a gate
is wrong, fix the requirement or the gate with the FRD/design cited in the PR.
The documentation builds are guards too: `python3 build_report.py` in each
`research/*` directory must pass.

## 5. Local development

The scripts (see `package.json`; `AGENTS.md` § Commands has one line each):

```bash
pnpm install
pnpm dev          # staging-mode build, then wrangler dev (workerd) on :8787
pnpm dev:ui       # Vite dev server + HMR, proxying /api to a wrangler dev on :8787
pnpm typecheck    # wrangler types --check, then tsc --noEmit per tsconfig
pnpm lint         # eslint (effect-hook ban included) + prettier --check
pnpm test         # vitest run: worker project (workerd) + node project
pnpm build        # production bundle
pnpm build:staging  # the same plus the developer menu (D16)
pnpm gates        # content gates G1–G5, NFR-006, NFR-009, NFR-010, NFR-022, NFR-027, effect ban (§4.2.1)
pnpm sprites      # (re)write the placeholder sprites in public/sprites/ (SPRITE-BRIEF §6.0)
pnpm e2e          # Playwright + axe-core on the built app in wrangler dev (D14)
pnpm deploy:staging     # build:staging, wrangler deploy --env staging
pnpm deploy:production  # build, check the bundle, wrangler deploy --env production
```

- **Local D1**: `wrangler d1 migrations apply <db> --local` uses the local
  SQLite-backed D1. Tests with `@cloudflare/vitest-plugin` run in the real
  Workers runtime with real D1 bindings.
- **Testing the scheduled handler locally**: `wrangler dev --test-scheduled`
  exposes the cron handler at `/__scheduled`. The export may be invoked this way
  in development only; it must still be unreachable from any route handler
  (FR-066).
- **Service worker**: `vite-plugin-pwa` with `devOptions.enabled: false` — do not
  register it in development.
- **Seed data**: the reference garden is 12 habits, 400 check-ins, 120 plants and
  30 hybrids (FRD §6 "Reference garden"); the test helper builds it.
- **Timezone tests**: use a fixed IANA zone across a DST transition (FR-036).

## 6. Testing strategy

Every FRD requirement names one verification method. The mapping:

| Method | How it is satisfied |
|---|---|
| `unit test` | Vitest, pure functions in `shared/` and small client units |
| `integration test` | Vitest + `@cloudflare/vitest-plugin`: the real Worker and real D1 |
| `deterministic check` | CI script/gate (§4.2) or build-time assertion |
| `manual inspection` | The human/agent checklist in §6.4, with the result recorded on the ticket |

### 6.1 Unit tests to write first

- The seven-day rolling window over a fixture spanning ten days (FR-003, FR-035–FR-037).
- Growth 1–7: one day per completed day, a new plant after the seventh, never decreasing;
  stage thresholds and the winter hold (FR-004, FR-005, FR-018).
- Maturity at growth 7; `matured_on` never cleared (FR-007, FR-008).
- Variety cycling per family; no randomness, no rarity (FR-019, FR-019a).
- Cross validation and creation; parents retained; sorted parent refs (FR-019b–FR-019f).
- In-flower conjunction per family × season × stage (FR-016, FR-017).
- Timezone day computation across DST (FR-036); a page left open past midnight (FR-037, FR-128).
- Passphrase strength corpus (FR-047); token generation format and entropy source (FR-050).
- Error-code enum and response shape (FR-105).
- The projection Zod schema admits no habit field (FR-079) — also a type-level assertion.
- Hybrid colour formula and fixed fallback (design §3.8, §11.5; FRD R-10).

### 6.2 Integration tests (workers pool)

- `GET /api/garden` with a viewer token leaks nothing — the projection leak test (NFR-017, G6); no join to `checkins` or `habit_family` (FR-078); response has `Cache-Control: no-store` (FR-080).
- Duplicate check-in is idempotent (NFR-018, G7); primary-key constraint present (FR-024).
- Failed check-in write rolls back the optimistic client state (G8, FR-025), and no pending record remains (FR-126).
- `GET /api/habits` returns 403 for a viewer token (FR-042); a viewer token reaches exactly three routes (FR-076).
- Push sign-up: one row per viewer token, replaced by a new one, deleted by "Turn off", rotation and revocation; owner token → 403 (FR-053, FR-054, FR-076b).
- Viewer token rotation and revocation; old token 401; row retained with `revoked_at` (FR-052–FR-054).
- Setup works once: a second or simultaneous setup → 409, one owner row (FR-046).
- Passphrase recovery: fetch the parameters from `GET /api/setup`, derive the token in a fresh context and authenticate (FR-058); that response holds no token, hash or timezone (FR-059); wrong passphrase gives the generic error (FR-059).
- Pollen/export: the scheduled handler writes exactly four files, cumulative, with a manifest that includes the DDL; no secrets in the export (FR-062–FR-067).
- Push ordering: a push failure never fails the check-in write (FR-072); payload carries no habit (FR-073); 404/410 subscriptions are deleted (FR-074); no owner notification path (FR-076a).
- Setup, check-in, cross validation (six invalid cross cases → 409, no row; two identical crosses at once → one hybrid; a cross and a check-in at once → no seedling covered) (FR-019d).
- Malformed request → 400, no state change (FR-100); 404/401 bodies identical (FR-103); 405 (FR-104).
- Test the service worker behaviour in a browser context where the pool cannot (G9, FR-125, FR-127).

### 6.3 Performance tests

- **Tap latency**: stub the network to never resolve; 50 taps; tap-to-first-`requestAnimationFrame` ≤ 2,000 ms (NFR-001).
- **Write latency**: 50 real writes at the reference garden size; p95 ≤ 1,500 ms (NFR-004).
- **Render**: `PerformanceObserver` longtasks during a full render of 120 plants + 30 hybrids; none over 50 ms (NFR-013).
- **Lighthouse**: Slow 4G, warm shell; LCP ≤ 2,500 ms for `/` and `/g/:token` (NFR-002, NFR-003).
- **Export**: scheduled handler at reference size ≤ 10 ms CPU (NFR-021).
- **Request budget**: a simulated owner day (1 load + 12 check-ins) ≤ 20 API requests (NFR-026).

### 6.4 Manual inspection matrix

The FRD `manual inspection` requirements are not optional. Run this matrix
before calling the MVP done and record the result on the ticket:

| Check | How | Requirements |
|---|---|---|
| Viewports | 320, 390, 768, 1024 px; no horizontal scroll at 320; the yard scrolls vertically only; sprite scale is 2× below 360 px, 3× to 767 px, 4× from 768 px | NFR-025, FR-025, design §11.1 |
| Tap targets | every `[role="button"]`, `<button>`, `<a>` ≥ 44 × 44 at 390 px; at 320 px the plank's `.plot__info` button extends the plank to 44 px | NFR-007, design §9.3 |
| Themes and light bands | light (morning, day) and dark (golden hour, night), chosen once on load from the clock or the Lighting setting; all four bands via the dev-mode band picker; all tokens resolve; contrast computed by the token build, including scene text over the tint in every band | NFR-008, design §3.6 / §3.10 |
| Night and stacking | in the night band, planks, season sign and collection note are not darkened by the tint; a tap anywhere on a plank, its ends included and with the plot focused, opens the habit's sheet and never records; the focus ring shows on lawn, soil and snow | NFR-007, NFR-008, design §6.9 / §6.27 / §9.1 |
| Keyboard-only | every screen and state reachable; visible focus; Escape closes sheets; focus returns | NFR-024, design §9.4 |
| Screen reader | plot accessible names exact ("Read. Foxglove, bud. Today is done." on SC-01; "Foxglove, in flower." on SC-04); mark row announces once | NFR-024, design §6.2, §6.5 |
| Automated a11y | axe-core zero AA violations on the four screens | NFR-023 |
| Reduced motion | `prefers-reduced-motion`: the §8.2 fallbacks apply; audio is unaffected | design §8.5, §9.6 |
| Error states | force 500/stub failures for SC-01/error, SC-01/write-failed, SC-02/error, SC-03/setup-error, SC-04/error; copy matches §7.5; last known content retained | FR-026, FR-107, FR-109, FR-112, FR-114, FR-115 |
| Offline | shell loads from cache; offline banner; taps disabled; no queue | FR-123–FR-126 |
| Empty/loading | skeletons, no partial data; partner empty matches owner empty | FR-110, FR-111 |
| Push (iOS) | install to Home Screen over HTTPS (workers.dev), subscribe inside the gesture, trigger a bloom/hybrid → notification arrives; denied state shows the single line, never asks again; no owner notifications | FR-071–FR-076b |
| Audio | muted on first load; toggle persists; first sound is the first tap; AudioContext resumed in gesture | FR-028, FR-070 |
| Setup/recovery copy | states the passphrase is the only way back in; no email/reset | FR-048 |
| Export info | settings sheet shows last-run date and row counts; restore procedure named | FR-061, FR-068 |

### 6.5 Definition of Done for a ticket

- The ticket cites the requirement IDs it implements (`FR-###`, `NFR-###`, `R-##`, design section).
- The code matches the verification method the FRD names (at smallest: a unit test; where named: integration/deterministic/manual).
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` and the gate script are green; no gate was weakened.
- Copy is the approved copy from design §7.5; new strings were added there and pass NFR-010/NFR-011.
- Colours, spacing, radii, motion come from `design-tokens.css`; no raw hexes.
- Manual-inspection evidence is recorded (screenshot, note, or test output).
- No new dependency without a stack-document update; no placeholder or `TODO` in user-facing copy.
- `docs/ENGINEERING.md` updated if the pipeline, bindings, secrets or runbook changed.

## 7. Provisioning, deploy and rollback

### 7.1 First-time provisioning

Two deployed environments, each a Worker with its own D1 database (ticket #10):

| Environment | Worker | D1 database | Deploys |
|---|---|---|---|
| staging | `dogwood-grove-staging` | `dogwood-grove-staging` | every push to `main`, after CI is green, unless a newer one has arrived |
| production | `dogwood-grove` | `dogwood-grove` | by hand: Actions → "Deploy production" → Run workflow |

Never rehearse on production. The top level of `wrangler.jsonc` is local dev
only; its Worker name is never deployed.

**Run `scripts/provision.sh`** from the repository root. It walks steps 1–6
below, opens each page, writes the database ids into `wrangler.jsonc`, and sets
the GitHub secrets and variables CI reads. Commit `wrangler.jsonc` afterwards;
database ids are not secrets. Provision **before** the PR that adds the
environments merges: until the secrets exist and the ids are committed, the
staging deploy on `main` fails. The wizard's first deploys run from the local
checkout; this is the one exception to "production only from the workflow".

1. **Cloudflare account** on the free plan — no payment method is required and
   none should be added.
2. **Wrangler sign-in**: `wrangler login`; note the Account ID from
   `wrangler whoami`.
3. **workers.dev subdomain**: the URLs are
   `https://dogwood-grove-staging.<subdomain>.workers.dev` and
   `https://dogwood-grove.<subdomain>.workers.dev`, stored as the GitHub
   variables `STAGING_URL` and `PRODUCTION_URL`.
4. **D1 databases**: `wrangler d1 create dogwood-grove-staging` and
   `wrangler d1 create dogwood-grove`; each id goes in its environment's `DB`
   binding. Apply migrations: `wrangler d1 migrations apply DB --remote --env
   staging` (and `--env production`).
5. **CI token**: an API token from the "Edit Cloudflare Workers" template plus
   Account · D1 · Edit, scoped to the one account. Stored as the GitHub secrets
   `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; never written to a file.
6. **Deploy**: `pnpm deploy:staging`, then `pnpm deploy:production`; verify
   with `scripts/health-check.sh <url>` that `GET /api/health` returns
   `{"ok":true}`.
6a. **Phone check on staging**: open the staging URL on the iPhone from the
   Home Screen icon, set a throwaway passphrase, tap Read once (the plant
   appears), tap again (nothing new is sent). Confirm one row with
   `pnpm exec wrangler d1 execute DB --remote --env staging --command "SELECT * FROM checkins"`.

Later tickets add their own provisioning (stack §9.1, §3.10, D8), each to both
environments:

- **Export repository**: a **private** GitHub repository (FRD §10 Q4 default),
  separate from the code repository. A fine-grained token scoped to it with
  **Contents: read and write** and nothing else, stored with
  `wrangler secret put EXPORT_GITHUB_TOKEN --env <env>`.
- **VAPID keys**: `npx web-push generate-vapid-keys`; the public key in the
  `VAPID_PUBLIC_KEY` var, the private key via `wrangler secret put
  VAPID_PRIVATE_KEY --env <env>`. Never commit either.
- **Cron trigger**: exactly **one** daily schedule per environment; record the
  chosen UTC time. Five cron triggers are allowed per account (D8).

7. **First run**: on an iPhone, add the app to the Home Screen and open it from the
   icon first, because it does not share storage with Safari. Set the passphrase (strength rule FR-047) and
   the owner's timezone. The passphrase is derived on the device; only the
   derived token and the KDF parameters are sent. Confirm the `access` row carries
   them. Until this is done, anyone with the address can create the garden.
8. **Partner setup**: make the link in Settings and copy it. Open `/g/<token>` on the
   partner's phone, add to Home Screen (required for iOS push), open it from the
   icon, subscribe inside a gesture, and verify a push
   arrives. The app must be fully usable if he declines.
9. **Verify the export**: trigger the scheduled handler in a test environment
   (`wrangler dev --test-scheduled` locally, or a manual deployment test) and
   confirm four files land in the export repo with the manifest carrying the
   DDL and row counts; check `GET /api/export/status`.

### 7.2 Routine deploy

- Merge to `main` → CI green (checks and e2e) → the `newest` job skips the deploy
  if `main` has already moved on, so two quick merges deploy once → otherwise the `deploy-staging` job applies
  migrations to the staging D1, deploys a `pnpm build:staging` build with
  `--env staging`, and runs
  `scripts/health-check.sh` against `STAGING_URL`.
- Production: once staging has been looked at, Actions → "Deploy production" →
  Run workflow on `main`. It refuses a commit without a successful CI run on
  `main` (checks, e2e, staging deploy), then runs the same steps against the
  production D1 and `PRODUCTION_URL`, with a plain `pnpm build`.
- **The developer menu (D16, design §6.28)** is the one difference between the
  two builds. `VITE_IS_DEV=true` in `.env.staging` compiles it in;
  `.env.production` sets it to `false`, which leaves it out, and
  `scripts/check-prod-bundle.sh` fails CI and the production deploy if any of it
  is there. It never touches the saved garden: a light-band and season override,
  every family and variety at every stage, and a pretend garden in page memory
  whose days can be moved. `pnpm dev` leaves a staging-mode build in `dist/`, so run `pnpm build`
  before checking the production bundle by hand.
- **Migrations** are explicit steps, never automatic-and-destructive:
  - additive only; no `DROP TABLE`, no drop-and-recreate (G2);
  - apply before the code that needs the new column/table is deployed;
  - review every migration diff; the six-table set is fixed (NFR-027).
- **Rollback**: Actions → "Roll back" → pick the environment, give a reason,
  and optionally a version id (empty = the version before the current one). It
  lists deployments before and after, runs `wrangler rollback`, and checks
  health. By hand: `wrangler deployments list --env <env>` →
  `wrangler rollback [version-id] --env <env>`. Either reverts the Worker code
  only. A rollback needs an earlier version: after the first deploy there is
  only one. Record each rollback (date, environment, from and to version ids,
  reason) as a comment on the ticket or PR that caused it; the workflow run
  keeps the deployments list before and after. D1 has no rollback: a bad migration is recovered
  forward, or in the worst case from the daily export (§7.4). Never run a
  destructive migration.

### 7.3 Limits and what happens at them

| Service | Free limit | Reference use | At the limit |
|---|---|---|---|
| Workers | 100,000 requests/day; 10 ms CPU/invocation | ~13 requests/day for one owner; 50 gardens < 1 % of cap | Error 1027 → the app shows the 429 copy ("The garden is busy. Try again later."); resets 00:00 UTC |
| D1 | 5M rows read/day; 100,000 rows written/day; 5 GB storage | far below | hard stop; no billing; resets 00:00 UTC |
| Cron Trigger | 5 per account | 1 trigger × 1/day | — |
| GitHub Actions | included minutes (private) / unlimited (public); Linux only | CI only | split jobs; never use macOS runners |
| GitHub export repo | free, private | 1 commit/day, four small files | — |

**The rule at every limit: wait for the 00:00 UTC reset and investigate — never
enable a paid plan or add a billing flag.** Reference arithmetic is in the
stack research §4; if traffic approaches 10,000 requests/day, investigate (R4).

### 7.4 Export, restore and the recovery drill

**Export (automatic, daily, from the cron handler only):**

- `garden/plants.csv`, `garden/checkins.csv`, `garden/habit-family.csv`,
  `garden/manifest.json` — cumulative, every run.
- CSV written by a CSV library (no hand-rolled escaping) with header rows.
- `manifest.json`: `schema_version`, `exported_at`, row counts per table, and
  the complete DDL of all six tables.
- Commit message carries the export date and row counts.
- Never exported, per FR-065 and the owner's answer to FRD §10 Q3 (20 December
  2026 — salt withheld): the passphrase, the owner token or its hash, the
  viewer token or its hash, the KDF salt, and every push subscription endpoint.
- Runs only from the scheduled handler, never inside a user-facing request
  handler (FR-066); ≤ 1 request, ≤ 10 ms CPU at reference size (NFR-021).

**Restore (manual, no button — FR-068):**

1. Create a fresh D1 database.
2. Create the tables from the DDL inside `manifest.json`.
3. Load the CSVs: `habit-family.csv`, `plants.csv`, `checkins.csv`. Every row,
   every time — the export is cumulative.
4. Compare row counts with `manifest.json`'s `row_counts`.
5. Access rows, token hashes and push subscriptions are **not** in the export;
   the KDF salt is withheld by decision (FRD §10 Q3, 20 December 2026), so a
   fresh setup creates a new salt and a newly derived owner token. Re-run setup
   with the passphrase, rotate the viewer link if needed, and re-subscribe the
   partner's device.
6. Point a Worker at the restored database; verify `GET /api/habits` (owner)
   and `GET /api/garden` (viewer) against a scratch environment.
7. Record the drill date and result.

**Failure mode to watch:** a silently failing export. `GET /api/export/status`
reports the last run date and row counts, and the export repo's commit history
is the evidence. The stack's revisit trigger (R8) is to add a heartbeat check
— treat "export failed silently" as a real gap until that ticket exists.

### 7.5 Incident quick reference

| Symptom | First move |
|---|---|
| Owner sees "The garden is busy" / 429 | Check Cloudflare dashboard usage; wait for 00:00 UTC; do not add billing |
| Write failed banner | The optimistic state rolled back; she taps "Try again"; check network then Worker logs |
| Export status stale or repo has no new commit | Check cron trigger config and `EXPORT_GITHUB_TOKEN`; re-run scheduled handler manually in a test environment |
| Lost phone / new phone | Re-enter the passphrase — it re-derives the same owner token (FR-058). The new phone has no copy of the view link; making a new one replaces the partner's (FR-050a) |
| Forgot passphrase | Data is in the export repo; access is not recoverable from the server. Restore from export (§7.4) with a new passphrase |
| Viewer link leaked | Settings sheet → rotate (FR-053) or revoke (FR-054). The partner then adds the new link to his Home Screen and turns notifications on again |
| Bad deploy | `wrangler rollback`; forward-fix migrations; last resort restore from export |
| Push stops arriving on iOS | Confirm he opened the installed Home Screen app (not a Safari tab), and the subscription row still exists; re-subscribe inside a gesture after re-enabling notifications |

## 8. Open items that touch this pipeline

- **A heartbeat for the export** — stack revisit trigger R8. Not built in the
  MVP; the export's own commit history and `GET /api/export/status` are the
  only evidence until a ticket adds one.

All owner decisions that touch this pipeline (FRD §10 Q1–Q7, design §13,
design §12 conflicts, and the 320 px layout) were answered on 20 December 2026
and are recorded in the canonical documents and in §3 above. Q8–Q16, added on
21 and 22 December 2026, are recorded in FRD §10; Q11 fixes the neutral plot ids and
Q12 where a cross finds its parents, Q13 how a plant grows, and Q14–Q16 notification
sign-up, recovery on a new phone and copying the link.

---

*This document is hand-written. Update it in the same change as the pipeline,
the bindings, the secrets or the runbook.*
