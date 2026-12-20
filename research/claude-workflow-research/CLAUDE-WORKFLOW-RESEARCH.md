# Claude Code workflow for Dogwood Grove: break down, build, test, refine

Research date: 2026-12-20. Scope: which Claude Code features, installed skills and missing pieces best help one developer plus AI agents take Dogwood Grove from a finished spec (FRD, design, stack, milestones) to a product the owner actually keeps on her phone.

**Sourcing rules used here.** Claude Code claims cite the official docs at `code.claude.com/docs` (the old engineering-blog "best practices" URL now redirects there: [anthropic.com/engineering/claude-code-best-practices](https://www.anthropic.com/engineering/claude-code-best-practices) → [code.claude.com/docs/en/best-practices](https://code.claude.com/docs/en/best-practices)). Installed-skill claims come from reading each `SKILL.md` on this machine, and the path is given. Repo claims cite the repo file. Anything not checked against a source is marked **(unverified)**. Quotes are under 15 words.

---

## 0. Decisions taken (owner, 2026-12-20)

The owner answered a grilling on this research. Where §1–§6 below disagree with this section, **this section wins**; the body is kept as the research that led here.

**Who tests, and where her data lives**
- **It is a surprise.** She sees nothing before the reveal. Every pre-reveal gate that needs a daily user (the M0 loop gate, the M2 dogfood week, the sprite gate) is run by the developer as a **stand-in owner**, judged against `docs/PILLARS.md`. Her verdict is collected after the reveal, in M5. Read "she" in §5's M0 and M2 lines as "the stand-in".
- **The repo stays public.** Anything about her real use — debrief answers, the trial log, the review — lives in the gitignored `private/` folder (`private/trial/LOG.md`, `private/trial/REVIEW.md`), never in `docs/` and never in an issue. This replaces every `docs/trial/` path below.
- **Devices:** iPhones; the iOS version is unknown and won't be checked, so target the iOS 16.4+ Home-Screen web-push floor.

**Breakdown and review**
- **Tickets live in GitHub Issues**, one per story, citing FR/NFR/R IDs, labelled by milestone, drafted by `frd-tickets` (C1, wrapping `to-tickets`).
- **Claude opens one PR per ticket; the developer reviews and merges. No auto-merge.**
- **No Claude GitHub Action (C6 declined).** Review runs locally: the two-axis `code-review` plus `invariants-reviewer` (C3), and `/security-review` on the token and viewer tickets.

**Enforcement** (lands in the M1 scaffold ticket — `docs/MILESTONES.md` M1)
- **`pnpm gates`** as in C2: one script for CI, husky and the Claude `Stop` hook.
- **Hooks in `.claude/settings.json`:** `PreToolUse` guard (generated `research/*/*.html`; `setInterval`, `EventSource`, `WebSocket`, `sendBeacon`; `DROP TABLE`; the three effect hooks); `PostToolUse` Prettier; `Stop` running typecheck, lint and gates with the `stop_hook_active` guard, and blocking new `.skip`/`.only`/`todo` tests.
- **Effect hooks are banned:** `useEffect`, `useLayoutEffect`, `useInsertionEffect`, through ESLint (`no-restricted-imports`, `no-restricted-syntax`), the gate script and the hook. No exception without a recorded decision. Recorded as stack decision **D15** and AGENTS.md **invariant 14**.
- **`@playwright/test` and `@axe-core/playwright`** as dev dependencies, for `ui-qa` (C4) and a committed e2e suite. Recorded as stack decision **D14**.
- **Project agents and skills:** `invariants-reviewer` (C3), `ui-qa` (C4), `frd-tickets` (C1), `playtest` (C5, user-only).
- **AGENTS.md is trimmed only after** a hook or gate enforces the rule being removed. Until then the duplication stays.

**Product inputs that changed the plan**
- Habit set: six core (Read, Exercise, Hydrate, Cook, House task, Paint) and six bonus habits; the measure is **3 of 6** core habits a day (commit f26df96).
- Art: generated placeholder sheets until the real art, which is the last step of M4 before the reveal (SPRITE-BRIEF §6.0).
- Staging and production environments from M1; rehearse the reveal on staging only.
- Lady (the dog) is decided only after the reveal.
- "Perfect" is judged first by the stand-in against the pillars, then by her after the reveal.

---

## 1. Summary: the recommended stack

1. **Keep `AGENTS.md` as the memory file, but slim it.** Claude Code reads `AGENTS.md` when there is no `CLAUDE.md` ([memory](https://code.claude.com/docs/en/memory)). Ours is 262 lines and the docs target under 200 ([memory](https://code.claude.com/docs/en/memory)). Move the zero-exception rules into hooks and the gate script, and leave pointers behind.
2. **Write one `pnpm gates` script and call it from everywhere.** CI, the pre-commit hook and the Claude `Stop` hook all run the same script: G1–G5, the NFR-009 hex scan, the NFR-010 copy regex and the NFR-011 viewer-surface scan. One source of truth, three enforcement points.
3. **Add three project hooks in `.claude/settings.json`.** A `PreToolUse` guard that refuses edits to generated `research/*/*.html` and edits that add `setInterval`/`EventSource`/`WebSocket`/`sendBeacon` or `DROP TABLE`. A `PostToolUse` Prettier pass. A `Stop` hook that runs `pnpm typecheck && pnpm lint && pnpm gates` ([hooks guide](https://code.claude.com/docs/en/hooks-guide); [best practices](https://code.claude.com/docs/en/best-practices#enforce-the-check-with-a-stop-hook)).
4. **Track tickets in GitHub Issues** (closes MILESTONES open question 1). The installed `to-tickets`, `triage`, `wayfinder` and `implement-spec` skills, `gh`, `/code-review --comment` and `claude-code-action` all speak GitHub natively. **Caveat:** the repo is public, so issues are public (see §6).
5. **Break down with `/grilling` → `/to-tickets`, wrapped by a new `frd-tickets` project skill** that forces every ticket to cite FR/NFR/R IDs, the FRD verification method, gates touched and the §6.5 Definition of Done.
6. **Implement each ticket with `/implement` (which calls `tdd`, then `code-review`), in plan mode first, one worktree per parallel ticket** (`claude -w`). Use `/implement-spec` (parallel subagents in worktrees) only once the ticket graph is wide, from M2 on.
7. **Review twice, separately.** The installed two-axis `code-review` (Standards and Spec) plus a new read-only `invariants-reviewer` subagent that checks the diff against the 13 invariants. Add `/security-review` on the auth and token tickets (M1 and M3).
8. **Verify in a browser, not just tests.** A new `ui-qa` subagent drives the app through Playwright MCP or Claude in Chrome at 320/390/768/1024 px, in dark and light, and attaches screenshots as §6.4 evidence ([Chrome](https://code.claude.com/docs/en/chrome); [Playwright MCP](https://github.com/microsoft/playwright-mcp)). `/run` and `/verify` cover the quick "does it actually work" check ([commands](https://code.claude.com/docs/en/commands)).
9. **Charm stays human.** A new user-only `playtest` skill prepares the build, prints the debrief script verbatim and records the stand-in's answers into `DECISION.md` (and, after the reveal, hers into `private/`). Claude never writes the verdict.
10. **Use `wizard` for anything only a human can do** (Cloudflare provisioning, VAPID keys, GitHub secrets in ENGINEERING §7.1), and `diagnosing-bugs` when the dogfood week turns something up.

---

## 2. Claude Code mechanisms (Part A)

### 2.1 Deterministic vs non-deterministic: the frame for everything below

The best-practices page splits every instruction into two kinds. Prompts, `CLAUDE.md` and skills are read by the model, which decides what to do. Hooks, deny rules and managed settings are executed by the harness every time ([best practices](https://code.claude.com/docs/en/best-practices#deterministic-and-non-deterministic-instructions)). Its rule of thumb: if you keep adding emphasis to a line and Claude still misses it, the line belongs in a hook. It also warns the other way: keep the enforced set small, because each hook will sometimes fire when it shouldn't ([best practices](https://code.claude.com/docs/en/best-practices#choose-who-a-rule-applies-to)).

For this repo, that maps cleanly. AGENTS.md invariants 1, 2 (partly), 4, 7, 11, 12 and the "never hand-edit generated HTML" rule have zero exceptions and can be checked by grep or test, so they belong in hooks, the gate script and CI. Invariants 5, 6, 8 and 9 need judgement about a diff, so they belong in a reviewer.

### 2.2 Memory: `CLAUDE.md` / `AGENTS.md`

- Claude Code reads `AGENTS.md` as project instructions when no `CLAUDE.md` or `CLAUDE.local.md` exists in the working directory or above. Direct reading needs v2.1.277 or later ([memory § AGENTS.md](https://code.claude.com/docs/en/memory)).
- **Trap:** adding a `CLAUDE.local.md` for private notes stops `AGENTS.md` loading, unless you set the project-instructions option to `claude-md-and-agents-md` ([memory](https://code.claude.com/docs/en/memory)).
- Target under 200 lines per file. Longer files cost context and reduce adherence, and imports don't reduce cost ([memory](https://code.claude.com/docs/en/memory)). Path-scoped `.claude/rules/` files load only when Claude touches matching files ([memory](https://code.claude.com/docs/en/memory)). That fits our split: a `migrations/**` rule, a `src/client/**` rule, a `research/**` rule.
- Memory is context, not enforcement. To block an action regardless, use a `PreToolUse` hook ([memory](https://code.claude.com/docs/en/memory)).

### 2.3 Skills (`SKILL.md`)

- A skill is a folder with a `SKILL.md`: YAML frontmatter plus instructions. Locations are personal `~/.claude/skills/`, project `.claude/skills/` (commit it), plugin `skills/`, and enterprise. On a name clash, personal beats project ([skills](https://code.claude.com/docs/en/skills)).
- Invocation: Claude loads one automatically when the description matches, or you type `/name`. `disable-model-invocation: true` makes it user-only, and `context: fork` runs it in a subagent ([skills](https://code.claude.com/docs/en/skills)). The docs recommend user-only for anything with side effects ([best practices](https://code.claude.com/docs/en/best-practices#put-team-procedures-in-skills)).
- Progressive disclosure: only name and description sit in context, and the body loads on use. "Keep `SKILL.md` under 500 lines" ([skills](https://code.claude.com/docs/en/skills)). The design rationale is in Anthropic's [Agent Skills post](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills) (2025-10-16), which also advises installing skills only from trusted sources.
- Custom slash commands have been merged into skills. `.claude/commands/*.md` still works, but new work should be a skill ([skills](https://code.claude.com/docs/en/skills)).
- **Bundled skills can be shadowed.** A personal or project skill named `code-review` replaces the bundled `/code-review` ([code-review-local](https://code.claude.com/docs/en/code-review-local#change-or-build-on-the-review)). On this machine, `~/.claude/skills/code-review` is the two-axis Standards/Spec skill, so **typing `/code-review` here runs that skill, not Anthropic's bug-hunting review.** Whether the `/ship:review` alias still reaches the bundled one is **(unverified)**.

### 2.4 Subagents (`.claude/agents/`)

- Markdown files with frontmatter (`name`, `description`, `tools`, `model`, `isolation: worktree`, `skills`, …). The body is the system prompt. Project agents live in `.claude/agents/` and are meant to be committed ([sub-agents](https://code.claude.com/docs/en/sub-agents)).
- Use one when a side task would flood the main context, when you need tool restrictions, or when the work can return a summary ([sub-agents](https://code.claude.com/docs/en/sub-agents)). A subagent gives you parallelism or a fresh pair of eyes, not a smarter answer, and it costs tokens ([best practices § Know what subagents cost](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost)).
- The docs' own example is a reviewer limited to `tools: Read, Grep, Glob`, so it cannot edit. Claude Code enforces that limit; the prompt doesn't have to ask for it ([best practices](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost)). That is the template for our `invariants-reviewer`.
- Skill vs subagent: a skill adds reusable content to the current context, while a subagent is an isolated worker that returns a summary. They combine: a subagent can preload skills, and a skill can `context: fork` ([features overview](https://code.claude.com/docs/en/features-overview)).

### 2.5 Hooks

- Configured in `.claude/settings.json` (project, committed) or user settings. Events include `SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop`, `SubagentStop`, `PreCompact` and more ([hooks guide](https://code.claude.com/docs/en/hooks-guide)).
- Exit code 2 blocks the action, and stderr goes back to Claude as the reason ([hooks guide](https://code.claude.com/docs/en/hooks-guide)). A `Stop` hook that exits 2 sends Claude back to work. Claude Code overrides it after eight consecutive blocks with no tool call in between, and the script should check `stop_hook_active` to avoid loops ([hooks guide](https://code.claude.com/docs/en/hooks-guide); [best practices](https://code.claude.com/docs/en/best-practices#enforce-the-check-with-a-stop-hook)).
- The canonical examples are exactly what we need: Prettier on `PostToolUse` with an `Edit|Write` matcher, a `PreToolUse` block on a protected folder, and `pnpm tsc --noEmit 1>&2 || exit 2` as a `Stop` hook ([hooks guide](https://code.claude.com/docs/en/hooks-guide); [best practices](https://code.claude.com/docs/en/best-practices#enforce-the-check-with-a-stop-hook)).
- `prompt` and `agent` hook types let a model decide. Agent hooks are experimental. For real enforcement, use `command` hooks ([hooks guide](https://code.claude.com/docs/en/hooks-guide); [best practices](https://code.claude.com/docs/en/best-practices#enforce-steps-with-hooks)).
- `PreToolUse` hooks don't run on `@file` mentions, because no tool call happens ([common workflows](https://code.claude.com/docs/en/common-workflows)). That doesn't matter for write-guards.

### 2.6 Plan mode

Shift+Tab cycles default → acceptEdits → plan. You can also start with `claude --permission-mode plan` or prefix one prompt with `/plan` ([permission modes](https://code.claude.com/docs/en/permission-modes); [commands](https://code.claude.com/docs/en/commands)). In plan mode Claude reads, explores and writes a plan, and file edits wait for approval. Shell commands can still change files ([permission modes](https://code.claude.com/docs/en/permission-modes)). The user's global `CLAUDE.md` already asks for concise plans ending in open questions, which fits ticket-sized work.

### 2.7 The recommended loop: interview → spec → fresh session → check → review

The current best-practices page is not written as "explore, plan, code, commit". It lays out a sequence:

- When the spec is fuzzy, have Claude interview you and write `SPEC.md`, then build it in a **fresh session** ([best practices § Brainstorm](https://code.claude.com/docs/en/best-practices#brainstorm-with-claude-first)).
- "Give Claude something it can run that comes back pass or fail" ([best practices § Give Claude a check](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run)). Ask for evidence (the command and its output, or the screenshot), not "all tests pass".
- Review against the spec with a subagent, and say "skip style", because a reviewer asked to find problems will always find something ([best practices § Review against your spec](https://code.claude.com/docs/en/best-practices#review-against-your-spec)).
- `/clear` between unrelated tasks. After two failed corrections, `/clear` and write a better prompt ([best practices](https://code.claude.com/docs/en/best-practices#steer-the-session)).

The older blog's explore → plan → code → commit and the strict TDD ritual (write tests, confirm they fail, commit them, then code) can't be quoted from the current page, which has replaced them **(unverified against an archived copy)**. The installed `tdd` skill carries the TDD discipline instead (§3).

### 2.8 Worktrees and parallel sessions

`claude --worktree <name>` (or `-w`) starts an isolated session on its own branch. `.worktreeinclude` copies gitignored files such as `.dev.vars` into each worktree. Clean worktrees are removed on exit ([common workflows](https://code.claude.com/docs/en/common-workflows); [best practices § Run sessions in parallel](https://code.claude.com/docs/en/best-practices#run-sessions-in-parallel)). A worktree has no `node_modules`, so put `pnpm install` in the memory file ([best practices](https://code.claude.com/docs/en/best-practices#run-sessions-in-parallel)). Subagents can take `isolation: worktree` ([sub-agents](https://code.claude.com/docs/en/sub-agents)). `/batch` splits a large mechanical change into 5–30 worktree units ([commands](https://code.claude.com/docs/en/commands)). That's rarely useful here, because the code is greenfield.

### 2.9 Review, security and verification commands

| Command | What it does | Source |
|---|---|---|
| `/code-review [effort] [--fix] [--comment] [target]` | Bundled: reviews the diff for correctness bugs in a background subagent. Follows `CLAUDE.md` and a root `REVIEW.md`. **Shadowed on this machine** (§2.3). | [code-review-local](https://code.claude.com/docs/en/code-review-local) |
| `/code-review ultra` / `/ultrareview` | Deeper multi-agent cloud review. A few free runs on paid plans, then billed. | [commands](https://code.claude.com/docs/en/commands) |
| `/security-review` | Reviews the branch diff against origin's default branch for injection, auth and data-exposure risks. | [commands](https://code.claude.com/docs/en/commands) |
| `/simplify` | Four parallel cleanup reviewers. Applies fixes. Explicitly not a bug hunt. | [commands](https://code.claude.com/docs/en/commands) |
| `/run`, `/verify`, `/run-skill-generator` | Launch and drive the app to see a change work. The generator writes a per-project skill that teaches `/run` and `/verify` how to start it. | [commands](https://code.claude.com/docs/en/commands) |
| `/goal <condition>` | A separate model checks the condition after each turn and keeps Claude going until it's met. | [commands](https://code.claude.com/docs/en/commands); [best practices](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run) |
| `/eval-builder` | Tests `/code-review` against the repo's past bugs and tunes `REVIEW.md`. Not useful until there is history. | [commands](https://code.claude.com/docs/en/commands) |
| `/fewer-permission-prompts` | Scans transcripts and writes a read-only allowlist to project settings. | [commands](https://code.claude.com/docs/en/commands) |

### 2.10 MCP and browser verification

- Add servers with `claude mcp add`. Project scope writes `.mcp.json` (committed), and interactive sessions ask before using project servers. Only connect servers you trust, because servers that fetch external content add prompt-injection risk ([MCP](https://code.claude.com/docs/en/mcp)).
- **Playwright MCP:** `claude mcp add playwright npx @playwright/mcp@latest`. It works from the accessibility tree rather than pixels and supports `--viewport-size`, `--device`, `--mobile` and `--headless` ([microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)). The accessibility tree is exactly what NFR-024's exact accessible names need. Whether it exposes `prefers-reduced-motion` and `prefers-color-scheme` emulation is **(unverified)**. Playwright the library has both, so a small Playwright test script is the fallback.
- **Claude in Chrome** (`claude --chrome`, `/chrome`): reads console and DOM, takes screenshots, records GIFs, and tests local apps. Requires a claude.ai login; it isn't available with an API key ([Chrome](https://code.claude.com/docs/en/chrome)).
- The desktop app's Browser pane, which this session runs in, offers mobile/tablet presets, custom viewports and a light/dark `colorScheme` emulation. That is observed from this session's tool list, **not from a docs page (unverified as documented)**.
- Screenshot-as-check is an official pattern: "A browser screenshot next to the mockup" ([best practices](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run)).

### 2.11 Headless mode and GitHub Actions

- `claude -p "<prompt>"` runs once and exits. `--output-format json` returns `result`, `is_error` and `total_cost_usd`. `--allowedTools` pre-approves tools. `--bare` skips hooks, skills and `CLAUDE.md`, so don't use it when you need the project hooks ([headless](https://code.claude.com/docs/en/headless)).
- `claude-code-action@v1`: set it up with `/install-github-app`. It answers `@claude` mentions in issues and PRs, or runs a `prompt` (which can be `/skill-name`) on any event. It respects `CLAUDE.md`. It needs a repo secret `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` (subscription). Cost is Actions minutes plus tokens, so cap it with `--max-turns` and workflow timeouts ([GitHub Actions](https://code.claude.com/docs/en/github-actions)). Whether the action runs the repo's `.claude/settings.json` hooks is **(unverified)**. Don't rely on it, because CI runs `pnpm gates` anyway.

### 2.12 Scheduling

`/loop` repeats a prompt inside an open session. `/schedule` creates cloud scheduled tasks that run with the laptop closed. GitHub Actions cron is the third option ([common workflows § Run Claude on a schedule](https://code.claude.com/docs/en/common-workflows); [best practices](https://code.claude.com/docs/en/best-practices#start-runs-on-a-schedule-or-an-event)). The docs warn to protect `main` with a branch rule before leaving a cloud task unattended ([best practices](https://code.claude.com/docs/en/best-practices#start-runs-on-a-schedule-or-an-event)).

---

## 3. Installed skills inventory (Part B)

Sources: `~/.agents/skills/*/SKILL.md` (symlinked into `~/.claude/skills/`), `~/.claude/skills/*/SKILL.md`, the work-os plugin copy under `~/Library/Application Support/Claude/…/skills/`, and bundled skills from [commands](https://code.claude.com/docs/en/commands). "Phase" is B = breakdown, I = implement, T = test, R = refine.

| Skill | What it does (from its SKILL.md or docs) | Phase | Fit for this repo |
|---|---|---|---|
| `grilling` | Interviews you in rounds of numbered questions, each with a recommended answer, until no question is left open. | B | **Strong.** Use before each milestone breakdown and for the MILESTONES open questions. |
| `grill-with-docs` | Grilling that also writes ADRs and a glossary as decisions land (user-only). | B | **Strong.** The repo lacks a decision index or glossary, and the D1–D13 decisions are buried in the stack HTML. |
| `domain-modeling` | Challenges terms, writes `GLOSSARY.md` and `docs/adr/` lazily. | B, R | **Strong.** Terms like plot/bed/plant/family/variety/stage/window/hybrid need one canonical meaning. Point ADRs at the FRD rather than duplicating it. |
| `setup-matt-pocock-skills` | One-off: picks the tracker (GitHub/local), the triage labels and the domain-doc layout. Writes `docs/agents/*` and an `## Agent skills` block into `CLAUDE.md`, or `AGENTS.md` if there is no `CLAUDE.md`. | B | **Needed** before `to-tickets`, `triage`, `wayfinder`, `implement-spec` and the two-axis `code-review`. It will edit `AGENTS.md`, which is acceptable but adds lines (see §1 item 1). |
| `to-tickets` | Breaks a spec into vertical tracer-bullet tickets with blocking edges, asks you about granularity, then publishes (GitHub issues with native blocking, or `.scratch/` files). Labels them `ready-for-agent`. | B | **Strong core**, but it knows nothing about FR IDs, verification methods or gates. Wrap it (gap C1). |
| `to-spec` | Turns the conversation into a spec on the tracker, with no interview. | B | Weak. The FRD already is the spec. |
| `wayfinder` | Maps a large, foggy effort as decision tickets and resolves one per session. | B | **Moderate.** Good for M0 and for the M3-vs-M4 order question. Overkill for M1, which is already specified. |
| `triage` | Moves issues through needs-triage → ready-for-agent/human and writes agent briefs. Comments are prefixed as AI-generated. | B, R | Useful from M2, when dogfood bugs arrive. |
| `prototype` | Throwaway code that answers one question. LOGIC branch: a single HTML state-machine explorer. UI branch: variants behind a URL param. Keeps verdicts off `main`. | B (M0) | **Strong for the M0 loop gate**, but LOOP-PROTOTYPE.md sets stricter rules: approved copy, tokens, one week on her phone. The skill's "no persistence" default conflicts with the on-device log (§5), so follow the doc. |
| `implement` | Fetches the ticket, uses `tdd` at agreed seams, typechecks often, runs `code-review`, commits. | I | **Strong default** per ticket. |
| `implement-spec` | Orchestrates a ticket graph: implementer subagents in their own worktrees, a merger subagent, then `code-review` on the integration branch. | I | **Strong from M2** when the frontier is wide. Expensive in tokens (§6). |
| `tdd` | Red → green one test at a time, at **pre-agreed seams only**. Warns against tautological and implementation-coupled tests and against horizontal slicing. | I, T | **Excellent fit.** ENGINEERING §6.1–6.2 already lists the seams, and G6, G7 and G8 are its first targets. The anti-tautology rule matters for the stage, window and hybrid-colour tests: expected values come from the FRD, not recomputed. |
| `codebase-design` | Vocabulary for deep modules, seams and interfaces. | I, R | Good for the store (`recordHabit`, readonly snapshot) and the shared definitions module. |
| `setup-ts-deep-modules` | Wires dependency-cruiser so packages are reachable only through entry points (user-only). | I | **Optional.** It adds a dev dependency, which is a stack decision per AGENTS.md. It could enforce "client never imports the Worker". Decide explicitly. |
| `code-review` (personal, two-axis) | Parallel Standards and Spec subagents. Standards checks against repo docs plus Fowler smells. Spec checks against the originating issue. Reports both axes side by side. | T, R | **Strong.** Standards should be pointed at `AGENTS.md`, ENGINEERING §6.5 and design §7.5. **It shadows the bundled `/code-review`** (§2.3). |
| `diagnosing-bugs` | Build a tight red-capable feedback loop first (test, curl, headless browser, bisect), then hypothesise. Redacts secrets. | T, R | **Strong** for the dogfood week. Its redaction rule fits invariant 7. |
| `security-review` (bundled) | Security review of the branch diff. | T | **Use on M1** (token derivation, hash storage, Bearer-only) **and M3** (viewer token, 403 surface, push). |
| `simplify` (bundled) | Four cleanup reviewers, applies fixes, no bug hunting. | R | OK after green. Watch that it doesn't "reuse" a library that the stack forbids. |
| `run` (bundled) | Launch and drive the app to see a change working. | T | Good once `pnpm dev` exists. Generate the project run skill with `/run-skill-generator` (wrangler dev and Vite). |
| `setup-pre-commit` | Installs husky, lint-staged and Prettier, with typecheck and test in pre-commit. | I (M1) | **Fits.** husky and lint-staged are already in the stack ([ENGINEERING §1](../../docs/ENGINEERING.md)). Use pnpm. Add `pnpm gates` and consider dropping the full `test` from pre-commit if the workers pool is slow **(judgement)**. |
| `git-guardrails-claude-code` | `PreToolUse` hook blocking `git push`, `reset --hard`, `clean -f`, `branch -D`, `checkout .`. | I | **Fits.** Install at project scope. Pushing then stays a human act, which matches deploy-on-`main`. |
| `wizard` | Generates a bash wizard that walks a human through dashboard steps, captures values into `.env` or `gh secret`, and confirms before irreversible steps. | I (M1, M3) | **Strong** for ENGINEERING §7.1: Cloudflare account, D1 create, `wrangler secret`, VAPID keys, CI secrets. Values never pass through chat. |
| `split-commits` / `suggest-commit` | Group changes into logical commits / write a one-line message. | I | Fine. `suggest-commit` follows this repo's log style. |
| `pr` | PR-body template with a Summary diagram and an Evidence section. | I, T | **Good fit.** The Evidence section is where §6.4 screenshots and gate output go. |
| `ship` / `steward` (bundled, user-typed only) | Commit, push, open a PR, review, then watch CI and comments until merge (never merges). | I | Works with a PR-per-ticket flow. Conflicts with `git-guardrails` (blocks push) unless the human runs it. |
| `loop` / `schedule` (bundled) | Repeat a prompt in-session / cloud cron agent. | R (M5) | `/loop` for watching CI. **Avoid `/schedule` on her real data** (privacy, §6). Compute the M5 number with a plain script. |
| `handoff` / `claude-handoff` | Compacts a session into a handoff doc / hands off to a background agent. | I | Useful across long tickets. The doc goes to `$TMPDIR`, outside the repo. |
| `research` | Background agent writes a cited Markdown file in the repo. | B | Already used for `research/*`. |
| `retro` | Session retrospective that proposes environment fixes (checks, coding standards, AGENTS.md trims). | R | **Strong.** Run after each milestone to turn repeated agent mistakes into gates. |
| `writing-for-agents` | Style guide for skills and AGENTS.md. | R | Use when slimming AGENTS.md and writing the gap skills. |
| `unslop` | Removes AI tells from prose. | R | Use on user-facing copy drafts. Final copy still comes from design §7.5. |
| `frontend-design` (plugin) | Pushes a distinctive aesthetic, with deliberate typefaces and a hero. | — | **Do not use for the app.** It conflicts with "No web fonts. System font stack only." and with the fully specified design doc. At most, mood boards. |
| `thermo-nuclear-code-quality-review`, `module-health` (personal) | Very strict maintainability review / cohesion-coupling metrics. | R | Optional at M4. Low value on a small codebase. |
| `workflow-authoring` (bundled) | Reference for dynamic workflow scripts. | I | Only if `implement-spec` isn't enough. Not needed. |
| `fewer-permission-prompts` (bundled) | Allowlists common read-only calls. | I | Run once after M1 to cut prompt noise. |
| `claude-approvals`, `eval-builder` (bundled) | Claude Approvals policy / review evals. | — | Not needed for a solo repo. `eval-builder` might help after M4. |
| `jira-ticket`, `sprint`, `start`, `my-tickets`, `ticket`, `capture` (work-os) | Hard-wired to a work Atlassian site and the work-os vault. | — | **Not fit.** They would write to the wrong system. |
| `vercel:*` | Vercel platform guidance. | — | **Not applicable.** The project is Cloudflare Workers + D1. Don't let these auto-trigger on "deploy" or "env". Consider `skillOverrides` to hide them in this project. |
| `caveman:*`, `peon-ping-*`, `teach`, `writing-*`, `scaffold-exercises`, `migrate-to-shoehorn`, `deepen-prompt` | Unrelated to this workflow. | — | Skip. `migrate-to-shoehorn` is only relevant if tests start using `as`, which AGENTS.md forbids anyway. |

---

## 4. Gaps to build (Part C)

How to choose the mechanism, per the docs: a **hook** when it must happen every time without judgement; a **skill** for a repeatable procedure that needs reasoning, made user-only if it has side effects; a **subagent** for isolated, tool-restricted or verbose work that returns a summary; a **GitHub Action** for repo events ([features overview](https://code.claude.com/docs/en/features-overview); [best practices](https://code.claude.com/docs/en/best-practices)).

### C1. `frd-tickets`: project skill (`.claude/skills/frd-tickets/SKILL.md`, `disable-model-invocation: true`)

- **Why a skill:** a repeatable procedure that needs reasoning and has side effects (creating issues).
- **Input:** a milestone id (`M1`).
- **Steps:**
  1. Read MILESTONES.md for that milestone's scope and exit criteria.
  2. Resolve every cited FRD section to its requirement IDs from `research/frd/source/` (not the HTML).
  3. Call `to-tickets` to draft vertical slices.
  4. Enrich each ticket with: requirement IDs; the FRD verification method per ID (unit/integration/deterministic/manual); the gates it creates or touches (G1–G10, NFR checks); the §6.4 manual rows it owes; the §6.5 Definition of Done as a checklist; and approved copy keys from design §7.5.
  5. After your approval, publish via `gh issue create` with labels `M1`, `ready-for-agent` or `ready-for-human`, and native blocking.
- **Deterministic tail:** a `scripts/trace.mjs` that greps all FR/NFR/R IDs in the FRD source and in the issue bodies (`gh issue list --json body`) and prints uncovered IDs per milestone. That directly serves the M4 exit criterion "FRD §12 traceability".
- **Must not:** invent requirements, or paste FRD text instead of linking it.

### C2. `pnpm gates` + hooks: the gate runner

- **The script** (`scripts/gates.mjs`, written by the scaffold ticket) implements G1–G5 and ENGINEERING §4.2:
  - forbidden APIs (G1) and `DROP TABLE` (G2);
  - secret patterns (G3) and forbidden deps (G4, G5);
  - NFR-009 hexes in CSS, tokens and **sprite PNG palettes**;
  - the NFR-010 regex over shipped strings;
  - NFR-011 habit names and ids in the viewer bundle (needs a build);
  - NFR-012 sprite CSS;
  - NFR-022 PII columns and NFR-027 six tables.

  It exits non-zero with file:line output. G6–G10 stay as Vitest tests.
- **Hooks** in `.claude/settings.json` (committed):
  - `PreToolUse` on `Edit|Write`: exit 2 if the path matches `research/*/*.html` ("edit `research/*/source/` and run `build_report.py`"); exit 2 if new content matches `setInterval|EventSource|new WebSocket|sendBeacon`; exit 2 if a `migrations/*.sql` file gains `DROP TABLE`. These are the zero-exception rules.
  - `PreToolUse` on `Bash`: block `pnpm add` of G4/G5 packages, and any `git push` (via `git-guardrails`).
  - `PostToolUse` on `Edit|Write`: Prettier on the file ([hooks guide](https://code.claude.com/docs/en/hooks-guide)).
  - `Stop`: if `stop_hook_active` is true, exit 0. Otherwise run `pnpm typecheck && pnpm lint && pnpm gates 1>&2 || exit 2`. Keep `vitest` (workers pool) out of `Stop` if it is slow, and leave it to pre-commit and CI **(judgement; measure once the scaffold exists)**.
  - `Stop` (second command): grep the diff for newly added `.skip(`, `.only(`, `it.todo(` or `xit(` in tests and block them. That is AGENTS.md "Do not delete, skip or weaken a test" made mechanical.
- **Same script in CI** (ENGINEERING §4 "Gates" stage) **and husky** (via `setup-pre-commit`). Keep the hook set to these few ([best practices](https://code.claude.com/docs/en/best-practices#choose-who-a-rule-applies-to)).

### C3. `invariants-reviewer`: project subagent (`.claude/agents/invariants-reviewer.md`)

- **Why a subagent:** a fresh reader, isolated context, and tools limited to `Read, Grep, Glob` plus `Bash(git diff *)`, so it can't "fix" anything ([best practices](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost)).
- **Prompt core:** go through the 13 AGENTS.md invariants and the "rules that are easy to get wrong" list one by one against `git diff main...HEAD`. For each, report PASS, FAIL (file:line, quoting the rule) or N/A. Pay special attention to the judgement calls the gates can't make:
  - is there a second mutation path besides `recordHabit`;
  - does the projection or its Zod schema gain a field that could hold a habit;
  - does a failed write roll back visibly;
  - is the passphrase or token logged, or put in a URL;
  - is CSV built by concatenation;
  - does any test diff weaken an assertion.

  Skip style. Under 300 words.
- **Invoke** from `implement`'s review step alongside the two-axis `code-review`, and optionally from a `claude-code-action` PR workflow (gap C6).

### C4. `ui-qa`: project subagent with a browser

- **Why a subagent:** screenshots and accessibility trees are verbose. The main session only needs pass/fail plus evidence paths.
- **Tools:** Playwright MCP from project `.mcp.json` (`npx @playwright/mcp@latest --headless`), or the Chrome tools when run interactively ([Playwright MCP](https://github.com/microsoft/playwright-mcp); [Chrome](https://code.claude.com/docs/en/chrome)).
- **Checks, the automatable §6.4 rows:**
  - viewports 320/390/768/1024 with no horizontal scroll at 320;
  - every button or link ≥ 44 × 44 at 390 (measured via DOM rects);
  - `data-theme` dark and light both render and no raw hex appears in computed styles outside tokens;
  - Tab through every state, check focus is visible, and check Escape closes sheets;
  - accessible names match design §6 strings exactly;
  - axe-core zero AA (inject it, or run it from a Vitest browser test);
  - error and offline states via stubbed 500s and offline emulation.

  Screenshots go to `docs/qa/<ticket>/` (or the PR) as evidence.
- **Reduced motion:** use Playwright `reducedMotion` emulation in a committed e2e script if the MCP doesn't expose it **(unverified, §2.10)**.
- **Out of scope, stays human:** VoiceOver on her iPhone, iOS push from the Home-Screen install, audio feel, and "is it pleasant".
- **Dependency note:** axe-core and Playwright as dev deps are a stack decision. Raise them in the M1 ticket rather than adding them silently (AGENTS.md "A new dependency … is a stack decision").

### C5. `playtest`: project skill (user-only)

- **Why user-only:** it involves a real person, and Claude must not run it on its own.
- **Modes:**
  - `loop` (LOOP-PROTOTYPE): checks that the prototype shows only §7.5 copy and token colours, prints the day-1 install steps, then on day 8 prints the five §7 questions **verbatim**. It takes the stand-in's answers as pasted text and fills `docs/loop-prototype/DECISION.md`: date, log summary computed from the pasted `Copy log` (opens on N of 7 days, beds that changed stage, off-schedule opens, median open-to-last-tap), the exit-criteria checkboxes it can compute, and the answers verbatim. It leaves **Verdict: ___ (human)** blank.
  - `sprite`: the same shape for SPRITE-BRIEF §6 and `docs/sprite-prototype/DECISION.md`.
  - `dogfood` (M2): appends dated one-line entries to the milestone ticket.
  - `weekly` (M5): appends one line each to `private/trial/LOG.md` from the weekly five-minute check-in.
- **Hard rule in the skill body:** Claude never paraphrases her words, never scores "charm", and never marks the gate passed.
- **Privacy:** her words go only to `private/`, which is gitignored; never commit them (§0).

### C6. Optional: PR review GitHub Action (declined, §0)

A `claude-code-action@v1` workflow on `pull_request` with `prompt: "/invariants-review --comment …"` (a skill wrapper around C3), `--max-turns 8` and a job timeout ([GitHub Actions](https://code.claude.com/docs/en/github-actions)).

- **Trade-off:** it costs Actions minutes plus API or subscription tokens, and adds a repo secret. For a solo dev running the same reviewer locally before each PR, it is **optional**.
- NFR-019/NFR-020's "one vendor" rule is about the app's hosting, not dev tooling. Spending on Anthropic in CI is still the owner's call.

### C7. Small fixes, no new mechanism

- **Slim `AGENTS.md`** below 200 lines using `writing-for-agents`. Move "Commands" and the gate table into ENGINEERING (it is already there) and leave pointers.
- **Add `REVIEW.md`** for review-only rules. Both the bundled `/code-review` and the GitHub review read it ([code-review-local](https://code.claude.com/docs/en/code-review-local)).
- **Generate `/run`'s project skill** with `/run-skill-generator` once `pnpm dev` works.
- **Hide `vercel:*` in this project** via `skillOverrides` **(unverified that project-level `skillOverrides` is honoured; the docs mention settings files generally)** ([skills](https://code.claude.com/docs/en/skills)).

---

## 5. Workflow by milestone (Part D)

Legend: commands in order. **Human** = what Claude cannot or must not do.

### Once, before M0 tickets

1. `/setup-matt-pocock-skills` → GitHub Issues, default triage labels, single-context `GLOSSARY.md` + `docs/adr/`.
2. `/grill-with-docs` on the three MILESTONES open questions, plus a decision index of D1–D13 as ADR stubs that link to the stack doc.
3. Build C1 (`frd-tickets`), C3 (`invariants-reviewer`) and C5 (`playtest`) with `writing-for-agents`. C2 and C4 wait for code.
4. **Human:** decided (§0): the repo stays public with her data in `private/`; no CI review (C6).

### M0 — Prove it

- **Breakdown:** `/wayfinder` or plain `/grilling` for the two gates. There is nothing to ticket beyond "sprite gate" and "loop gate".
- **Implement:** `/prototype` (LOGIC branch is wrong, UI-ish single file is right) bound by LOOP-PROTOTYPE §3–§5. The doc wins over the skill's defaults. Art per SPRITE-BRIEF §6 is made by a human or a tool outside Claude. Claude can only check the palette (NFR-009 scan) and the sheet budget (NFR-006).
- **Test:** the NFR-009/NFR-010 checks run as a one-off script on the prototype. `/verify` it on a 390 px viewport.
- **Refine:** `/playtest loop` day 1 → the stand-in uses it 7 days → `/playtest loop` day 8. Run `/playtest sprite` in parallel.
- **Human:** the stand-in lives with it for a week, answers the debrief questions and writes the verdict. If a rule fails, the FRD source changes first and `build_report.py` must stay green.

### M1 — Walking skeleton

- **Breakdown:** `/frd-tickets M1` → review the slice list (expect scaffold → shared definitions + migration → owner token → `POST /api/checkin` with G7 → SC-01 one bed with G8 → deploy).
- **Implement**, per ticket in plan mode (Shift+Tab), then `/implement #N`. `tdd` at the ENGINEERING §6.1/§6.2 seams. The scaffold ticket runs `/setup-pre-commit` and `/git-guardrails-claude-code` and writes `pnpm gates` plus the C2 hooks. `/wizard` handles §7.1 provisioning (Cloudflare, D1, secrets, `gh secret`).
- **Test:** Stop hook (typecheck, lint, gates) → `code-review` (two-axis) + `invariants-reviewer` → **`/security-review`** on the token ticket → `/run-skill-generator`, then `/verify`.
- **Refine:** `/retro` after M1 and turn repeated agent mistakes into gate lines.
- **Human:** taps Read on **her** phone (exit criterion), does one deploy and one rollback (§7.2), merges every PR.

### M2 — Her garden

- **Breakdown:** `/frd-tickets M2`, a wider graph (six core plots, varieties, SC-02 states, offline + G9, recovery, art Stage 1).
- **Implement:** `/implement-spec` with worktree subagents for independent tickets. Fall back to `/implement` when tickets touch the store. C4 `ui-qa` gets built here.
- **Test:** `ui-qa` runs the §6.4 rows for SC-01/SC-02 (viewports, tap targets, themes, keyboard, reduced motion, error, offline). Measure NFR-005 and NFR-013 in CI. `/security-review` isn't needed.
- **Refine:** dogfood week. `/playtest dogfood` logs. Bugs go through `/triage` → `/diagnosing-bugs` → a failing test first.
- **Human:** the stand-in uses it as their only tracker for 7 days and judges "no blocking bug" against the pillars. Art approval moves to the end of M4.

### M3 — His garden

- **Breakdown:** `/frd-tickets M3`. Put the projection ticket first, with G6 in the same PR (ENGINEERING §4.1).
- **Implement:** `/implement`, sequentially, because this is the privacy boundary and parallelism buys little.
- **Test:** **`/security-review`** on viewer-token, 403 surface and push tickets. `invariants-reviewer` with emphasis on invariants 2, 3, 13. The NFR-011 scan runs against the **built bundle**. `ui-qa` checks SC-04 accessible names ("Foxglove, in flower.").
- **Human:** VoiceOver pass on SC-04. Install to Home Screen on the partner's iPhone and receive one real push. The partner opens the viewer link on their own phone.

### M4 — MVP complete

- **Breakdown:** `/frd-tickets M4` + `scripts/trace.mjs` until no MVP ID is uncovered.
- **Implement:** `/implement-spec` (crosses, seasons, bonus plots, wind-down, export, audio).
- **Test:** full G1–G10. `ui-qa` runs the whole §6.4 matrix. NFR-006 asset budget and NFR-009 PNG palette scan on the final sprites. The export → restore drill is run by Claude in a scratch D1 with row counts compared, and a human confirms. `/code-review` with the bundled reviewer reachable (§2.3) or `/code-review ultra` once as a final sweep (paid after the free runs).
- **Refine:** `/simplify`, then `/retro`, then slim AGENTS.md again.
- **Human:** screen reader, iOS push, audio feel, setup/recovery copy read aloud by the stand-in. Then the real-art gate and the reveal checklist (MILESTONES M4), rehearsed on staging only.

### M5 — The 66-day trial

- **Breakdown:** none. Bug fixes only. Feature ideas go to a list (`/triage` → `wontfix` or out-of-scope).
- **Implement and test:** only for bugs, with the same loop as M2.
- **Refine:** a plain script computes "days with ≥3 of 6 core habits" from the private export repo. No cloud agent touches her data. `/playtest weekly` writes the `LOG.md` lines from the five-minute check-in. On day 66, Claude drafts `private/trial/REVIEW.md` from the numbers and log, and **the two of them** write the decision.
- **Human:** the whole point of this milestone. Claude cannot tell whether she'd notice if it vanished. Only she can.

---

## 6. Risks and caveats

- **Token cost of multi-agent work.** Every subagent sends its own requests against the same usage, can be slower than doing the task inline, and is the same model, not a smarter one ([best practices](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost)). `implement-spec` (N implementers + merger + reviewers), two parallel review axes and the `ui-qa` browser runs multiply this. Mitigations:
  - use `/implement` sequentially until the frontier is wide;
  - set `model: haiku` on simple agents (e.g. the trace checker);
  - check `/usage` per subagent ([best practices](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost));
  - `/code-review ultra` and CI review cost real money after the free runs ([commands](https://code.claude.com/docs/en/commands); [GitHub Actions](https://code.claude.com/docs/en/github-actions)).
- **Over-automation.** The docs warn that hooks misfire and need maintenance, and that forty of them means most are preferences ([best practices](https://code.claude.com/docs/en/best-practices#choose-who-a-rule-applies-to)). Keep C2 to the listed handful. A `Stop` hook that runs a slow suite every turn will make every turn slow.
- **Agents weakening tests.** AGENTS.md: "Do not delete, skip or weaken a test to make a build pass. If a test is wrong, the requirement in the FRD decides — cite it." ENGINEERING §4.3 says the same for gates. Three layers defend this:
  1. the C2 `Stop` grep for `.skip`/`.only`/`todo`;
  2. `invariants-reviewer` reading test diffs;
  3. **the human reading every test-file diff before merge.**

  The `tdd` skill's anti-tautology rule also blocks the subtler failure: tests that recompute the code's answer.
- **Reviewers always find something.** Fixing every finding adds abstraction and tests for impossible cases ([best practices § Review against your spec](https://code.claude.com/docs/en/best-practices#review-against-your-spec)). Tell reviewers to skip style. The FRD decides scope.
- **Shadowed `/code-review`.** On this machine it is the two-axis skill, not Anthropic's bug hunter (§2.3). Know which one you're running.
- **Auto-triggering the wrong skills.** `vercel:*` (wrong platform), `frontend-design` (web fonts, novel aesthetics) and the work-os Jira skills (wrong system) can match generic words like "deploy", "design" or "ticket". Invoke skills by `/name` in this repo.
- **The public repo exposes her.** `gh repo view` reports `PUBLIC`, so GitHub Issues, `DECISION.md` and the dogfood log are world-readable, which is why her trial log moved to the gitignored `private/` (§0). Her verbatim debrief answers, habit logs and check-in data don't belong there without her explicit consent. Keep them in the private export repo, or anonymise. Same for cloud scheduled tasks or CI agents reading the export.
- **Charm can't be automated.** Claude can verify copy, colour, tap size, motion fallbacks and timing. It cannot judge whether the garden feels kind, whether "N of the last 7" lands as neutral, or whether she'd miss it (LOOP-PROTOTYPE §6–§7; PILLARS "How we'll know"). Those gates stay with the two of them.
- **Prompt injection via MCP and browser.** Servers that fetch external content add injection risk ([MCP](https://code.claude.com/docs/en/mcp)). Keep `ui-qa` pointed at `localhost` and `workers.dev` only.
- **AGENTS.md vs `CLAUDE.local.md`.** Creating a `CLAUDE.local.md` silently stops `AGENTS.md` from loading ([memory](https://code.claude.com/docs/en/memory)).

---

## 7. Bibliography

**Anthropic / Claude Code (primary)**
- Best practices: https://code.claude.com/docs/en/best-practices (the old blog URL redirects here: https://www.anthropic.com/engineering/claude-code-best-practices)
- Skills: https://code.claude.com/docs/en/skills
- Subagents: https://code.claude.com/docs/en/sub-agents
- Hooks guide: https://code.claude.com/docs/en/hooks-guide
- Memory (CLAUDE.md / AGENTS.md): https://code.claude.com/docs/en/memory
- Extend Claude Code (features overview): https://code.claude.com/docs/en/features-overview
- Common workflows (worktrees, plan mode, scheduling): https://code.claude.com/docs/en/common-workflows
- Permission modes (plan mode, auto mode): https://code.claude.com/docs/en/permission-modes
- Commands and bundled skills: https://code.claude.com/docs/en/commands
- Local code review: https://code.claude.com/docs/en/code-review-local
- GitHub Actions: https://code.claude.com/docs/en/github-actions
- Headless / programmatic: https://code.claude.com/docs/en/headless
- MCP: https://code.claude.com/docs/en/mcp
- Claude in Chrome: https://code.claude.com/docs/en/chrome
- Agent Skills engineering post (2025-10-16): https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills

**Third-party (primary for its own tool)**
- Microsoft Playwright MCP: https://github.com/microsoft/playwright-mcp

**Local sources read**
- Skills: `~/.agents/skills/{to-tickets,tdd,implement,implement-spec,code-review,setup-matt-pocock-skills,wayfinder,triage,prototype,chief-of-staff,diagnosing-bugs,domain-modeling,wizard,setup-pre-commit,git-guardrails-claude-code,grilling,research,retro,handoff,pr}/SKILL.md`; `~/.claude/plugins/cache/claude-plugins-official/frontend-design/1.1.1/skills/frontend-design/SKILL.md`; work-os plugin `skills/{jira-ticket,sprint,start,suggest-commit,create-worktree}/SKILL.md`.
- Repo: `AGENTS.md`, `docs/MILESTONES.md`, `docs/ENGINEERING.md` §4–§6, `docs/LOOP-PROTOTYPE.md` §5–§8, `docs/PILLARS.md`, `docs/SPRITE-BRIEF.md` §6.
