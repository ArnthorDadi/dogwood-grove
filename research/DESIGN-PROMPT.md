You are writing the **UI/UX design system and specification** for **Dogwood Grove**, a
cozy garden habit tracker. This is the document that turns the product contract
into pixels, tokens and motion — the layer between "what it must do" and "what
the code looks like".

It is not a research summary and not a requirements document. It is a
specification: token names, values, component states, screen states, motion
durations and easings are **normative**. If the document says a colour is
`#3F6B4A`, that is the colour.

---

## 0. Read these first, in this order

1. `~/Documents/projects/dogwood-grove/research/frd/FRD.html`
   — open it in a browser; it is self-contained HTML. **This is the contract.**
   It holds **30 product rules, 149 requirements (121 functional + 28
   non-functional), 4 screens and 27 render states**, with 4 constraint
   collisions already resolved and 7 owner questions each carrying a default.
   Your document must be implementable against it exactly, and must not
   contradict it. Read closely:
   - **§3** — the 30 rules. These decide the mechanics, and several of them
     dictate what you must draw:
     - **R-01** — four growth stages: **`seedling`, `sprout`, `bud`, `bloom`**,
       with the stage thresholds at rolling-window 1–2, 3–4, 5–6, and 7
       respectively. Your sprite sheets need all four, for every variety.
     - **R-02** — maturity at a rolling window ≥ 5, so a plant reaches `bud`
       at maturity and `bloom` only on a perfect week.
     - **R-07** — twelve fixed plots, ids `plot.read`, `plot.move`,
       `plot.hydrate`, `plot.cook`, `plot.house`, `plot.greenhouse`,
       `plot.dogpath`, `plot.kitchen`, `plot.bench`, `plot.music`,
       `plot.stone`, `plot.desk`. Five are core and always unlocked; seven are
       bonus and unlock on their habit. Each has a plant family.
     - **R-08** — varieties sequential through a fixed per-family order,
       cycling. So each family needs a *fixed, ordered* set of variety colours,
       and the UI must never imply rarity.
     - **R-10** — a cross produces one new plant of the parents' family, with
       a hybrid variety *named from the two parents*.
     - **R-13/R-14/R-15** — seasons, what each changes, what winter does
       (winter holds a plant at `bud`), and that the season derives from the
       real date.
     - **R-16/R-18** — bonus plots, and that a bonus seed is worth the same as
       a core seed (R-18 is the *absence* of a size reduction).
   - **§4** — the screen inventory and all 27 render states. Every one of them
     needs a visual specification.
   - **§5, §6** — the requirements, especially the NFRs. Several are **visual
     constraints you must satisfy exactly**, and they are already measured:
     - **NFR-005** — the app shell's transferred JavaScript ≤ 300 KB gzipped,
       excluding lazily-loaded sprites and audio
     - **NFR-006** — all sprite sheets and audio ≤ 2 MB total, and ≤ 200 KB
       each individual asset
     - **NFR-007** — every interactive control on every screen and state has a
       tap target ≥ 44 × 44 CSS px, measured on its rendered box
     - **NFR-008** — text on the garden ≥ 4.5:1 against its background;
       non-text indicators (plot outlines, the mark row, the in-flower
       treatment) ≥ 3:1
     - **NFR-009** — **no pure black `#000000`, no pure white `#FFFFFF`, no
       pure red `#FF0000` anywhere in the rendered output, including the
       sprites' own palettes**
     - **NFR-010** — no user-visible string expressing a deficit, a failure or
       a comparison. The FRD's regex covers *behind, missed, failed, streak,
       owe, only N of, sorry, oops, you failed*. **Your design must not
       produce any UI text that this regex would match** — including labels,
       empty states, tooltips and notifications.
     - **NFR-011** — no string naming a habit on any viewer-token-reachable
       surface
     - **NFR-012** — the canvas renders at DPR ≥ 2 without smoothing, and no
       CSS filter, blur or sub-pixel transform may touch the sprite layer
     - **NFR-013** — no main-thread task longer than 50 ms while rendering
       the plant set at the reference garden size (120 plants, 30 hybrids).
       **This bounds your canvas architecture.**
   - **§7, §8** — the data model and protocol. You need the field names, because
     the garden projection's fields decide what the garden can display.
   - **§9** — constraint collisions. All four are resolved, with the cost of
     each recorded. If you hit a *new* one, say so in §12; do not silently
     resolve it.
   - **§10** — seven owner questions, each with a recommended default. **Read
     them before you start.** If one of them is a visual question, your §13
     must be consistent with it. If one of them is still open and it changes
     what you would draw, say so in §13 rather than assuming an answer.
2. `~/Documents/projects/dogwood-grove/research/habit-research/HABIT-RESEARCH.html`
   — the *why*. §7 is your direct brief: the cozy design principles as
   constraints (safety, known, softness, safe rituals, abundance, low-pressure,
   and the rule that coziness can be lost to min-maxing), the palette direction,
   the audio direction, and what Valheim and Stardew Valley actually
   contribute. §5 has the plant families and the species names; §6 has the seven
   anti-patterns, several of which are visual prohibitions.
3. `~/Documents/projects/dogwood-grove/research/stack-research/STACK-RECOMMENDATION.html`
   — the settled stack. Two decisions bind you directly:
   - **D11**: the garden canvas is **hand-authored CSS over plain sprite
     images, outside Tailwind** — a tile-size custom property, an integer scale
     ladder, `image-rendering: pixelated`, absolute sprite positioning. Tailwind
     handles the chrome only. D11 is explicitly **provisional** and the tile
     size and scale ladder are yours to decide.
   - The stack forbids realtime, and the FRD forbids everything in §6 of the
     research doc. Do not design a screen state that implies a streak, a
     score, a countdown, a percentage, or a comparison between two people.
4. `~/Documents/projects/board-game-clock-v2/research/design/UI-UX-DESIGN.html`
   — **the house style for a design document.** Match its section structure,
   its component-spec format, its token-system approach and its contrast
   verification method. Also read
   `~/Documents/projects/board-game-clock-v2/research/design/source/design-source.md`
   and `design-tokens.css` — the tokens file is a separate deliverable and your
   build script is expected to validate against it.

---

## 1. What you are designing

A cozy garden habit tracker for one adult, on a phone, in a browser, used in the
evening and sometimes at night. She taps a plot, a plant grows, the garden gets
more beautiful. Her partner opens the same garden occasionally and enjoys
looking at it.

**The four screens, all 27 states** (from FRD §4):

- **SC-01 The garden** — the main screen. 8 states: empty, loading, populated,
  tapped, write-failed, offline, error, wind-down.
- **SC-02 Habit detail sheet** — 3 states: default, loading, error.
- **SC-03 Settings & about** — 8 states: default, setup, passphrase-weak,
  setup-error, recovery, recovery-failed, rotating, link-rotated, export-info.
- **SC-04 The partner's garden** — 7 states: loading, populated, empty,
  install-prompt, push-denied, invalid-token, error.

**The visual identity.** This is the interesting part, and it is *not* a
dashboard. The reference project designs "a dim-room instrument"; you are
designing **a garden at dusk seen through a lit window**. Pixel art, hand-placed,
deliberately chunky, in the register of Valheim and Stardew Valley rather than
a mobile UI kit. Muted, desaturated field palette — moss, sage, weathered wood,
clay, overcast sky — with **one saturated accent reserved for new growth**, so
the reward moment is the brightest thing on screen. No pure black, no pure
white, no pure red. Soft shapes. Dark theme by default, because she uses this
at night and the garden wants to look like a lit window.

**The hard aesthetic prohibitions**, all from the research doc and the FRD:
- Nothing can look losable. The garden never dies, no plot is empty-sad, no
  plant has a "withered" state, the dog (when it arrives) is never sad.
- No streak flames, no progress rings, no percentage bars, no red, no countdowns,
  no "behind schedule" state. The 7-day rolling window must be shown without
  ever reading as a score.
- No rarity tiers, no loot-box shimmer, no "rare!" banner. Variety is
  sequential (FRD R-08), so the UI must not imply rarity.
- No leaderboard, no comparison, no second-person presence in the UI.
- **NFR-010 is a hard gate on your copy.** No user-visible string anywhere may
  express a deficit, a failure, or a comparison. The FRD's regex covers
  *behind, missed, failed, streak, owe, only N of, sorry, oops, you failed*.
  This applies to empty states, error messages, button labels, notifications
  and tooltips — not just the garden. **Design the copy you intend to use, and
  show it in the component specs**, so the gate can be checked against your
  document rather than against code that does not exist yet.

---

## 2. The output you must produce

```
~/Documents/projects/dogwood-grove/research/design/UI-UX-DESIGN.html
~/Documents/projects/dogwood-grove/research/design/design-tokens.css
```
built from
```
~/Documents/projects/dogwood-grove/research/design/source/design-source.md
```
via
```
~/Documents/projects/dogwood-grove/research/design/build_report.py
```

Follow the sibling project's conventions: Markdown source for the document, a
**separate CSS file** holding the token system, and a Python build script that
emits a self-contained HTML document. The output must be self-contained: no
network requests, no web fonts, no external assets.

---

## 3. Section structure (match the sibling design document)

| § | Section | Contents |
|---|---|---|
| 1 | Design direction | The visual character, in one or two paragraphs. What this feels like. |
| 2 | Heritage | What carries over from the research doc's §7.5 palette direction, and what is derived fresh |
| 3 | The colour system | Every colour, with hex values, ramps, and the contrast table |
| 4 | Token system | Every token, its namespace, and how the code consumes it |
| 5 | Type scale | The scale, with the pixel-art exception |
| 6 | Component specifications | Every component, with its states and variants |
| 7 | Screen specifications | **All 4 screens and all 27 states**, each specified |
| 8 | Motion specification | Every interaction, with duration, easing and a reduced-motion fallback |
| 9 | Accessibility | Contrast, tap targets, focus, reduced motion, and the limits of a pixel-art interface |
| 10 | Anti-patterns | The visual prohibitions, each with a reason |
| 11 | The sprite and canvas model | Tiles, scale ladder, the growth-stage sprites, the plot set |
| 12 | FRD conflicts | Where the FRD and this design disagree, and what it costs |
| 13 | Open questions for you | Each with a recommended default |
| 14 | Bibliography | Every source, with a URL |
| 15 | Build verification | How the build proves the document is internally consistent |

---

## 4. §4 Token system — the part that must be exact

The sibling's token file uses CSS custom properties with **namespaces**:
`--color-*`, `--font-*`, `--text-*`, `--font-weight-*`, `--spacing-*`,
`--radius-*`, `--shadow-*`, `--ease-*`, `--duration-*`, `--animate-*`,
`--z-*`, `--breakpoint-*`, `--container-*`. It defines **semantic** tokens
(`--color-surface-page`, `--color-text-primary`, `--color-brand`) that resolve
through an `@theme inline` bridge to per-theme plain properties, so a dark
theme can override them without the utilities freezing at the light value.

**Follow that structure exactly.** The reference has:
- primitive colour ramps per family (`--color-primary-500`, `--color-neutral-*`,
  `--color-danger-*`, `--color-warning-*`, `--color-success-*`, `--color-buffer-*`)
- a **semantic** set of 25 tokens that the UI actually references
- the `@theme inline` bridge pattern, with both `:root` (light) and
  `[data-theme="dark"]` blocks in `@layer base`
- shadows, easings, durations, radii, z-index, breakpoints

**For Dogwood Grove**, the semantic set must cover the game's actual needs.
Expect at least: surfaces (page, raised, sunken), borders (subtle, default,
strong), text (primary, secondary, tertiary, inverse), a brand colour, and
**season tokens** — because FRD R-13 makes the season change what is in flower,
and a season that changes nothing visually would make R-13 untestable in the UI.
The four seasons each need a documented effect on the field palette, and the
"new growth" accent needs to survive all four.

**The build must validate the token file**, exactly as the sibling's does:
- every token named in the prose must exist in the CSS file, and vice versa
- the semantic set must have the exact count the document names
- each primitive family must have the exact number of steps the document names
- the `@theme inline` block must declare every semantic token, or the utilities
  freeze at the light theme's values
- the light and dark theme blocks must declare the same property set, so no
  token silently keeps its light value in the dark theme
- **every contrast pair the document claims must be computed from the token
  file and verified** — the sibling computes WCAG relative luminance in the
  build script and fails if the stated ratio does not match the computed one.
  Do the same. A stale number in prose is how a document starts lying about
  itself.

---

## 5. §3 The colour system — the part that matters most

This is where the aesthetic argument has to become numbers.

- Define the **field palette** from the research doc's §7.5 direction: moss,
  sage, weathered wood, clay, overcast sky. Muted and desaturated.
- Define **one saturated accent for new growth**. This is the brightest thing
  on screen and it is reserved for the moment a plant sprouts. Say explicitly
  which colour it is and prove it has enough contrast against every surface it
  will appear on.
- Define the **four season variants** of the field palette. The seasons must be
  visibly different without becoming a different game — think of the same
  garden under four different skies, not four different applications. Note
  that FRD R-13's season effect must be *observable in the UI*, and that
  NFR-013's 50 ms task budget applies to whatever the season change triggers.
- Define the **plant family colours**. FRD R-10 says a cross produces a hybrid
  variety *named from the two parents*, and R-08 says varieties are sequential
  through a fixed per-family order. So every family needs a small, ordered set
  of variety colours, and a cross needs a colour derived from two parents. The
  FRD says the naming and derivation are deterministic; your document must
  define the actual colour derivation so a cross is visibly distinct from both
  parents. Consider doing this in OKLCH and say so.
- **NFR-009 is absolute: no `#000000`, no `#FFFFFF`, no `#FF0000` anywhere**,
  including in the sprites' own palettes. The build should scan the token
  file *and* the sprite PNGs' palettes for those three values and fail. This
  is why the field palette needs its own near-black and near-white rather than
  using the pure ones.

---

## 6. §6–§7 Component and screen specifications

**Components.** The sibling has ~20, each with a purpose, a "used by" line, a
variants-or-states table, and enough prose to be a specification. Write yours
the same way. Expect at least: the garden canvas, a plot tile, a plant sprite
with its four growth stages, the habit row / check target, the rolling-window
indicator (the hardest one — see below), the season banner, the notification
permission card, the partner's garden frame, the settings row, the passphrase
field, the link/share row, and the wind-down panel.

**The rolling-window indicator is the hardest component in this product.** It
must convey "how many of the last seven days" without ever reading as a
score, a streak, or a percentage. FRD R-06 defines what it shows; §6.4 of the
research forbids the streak framing; §6.7 forbids a scoreboard in disguise.
**Think hard about it and show the alternatives you rejected and why.** A row
of seven soft marks is the obvious answer — but say why it is not a streak,
and say what happens on a day she missed.

**Screens.** All 4 screens, all 27 states, each with its rendered content, its
layout, and what differs from its siblings. The build must fail if a state
named in the FRD is not specified in §7 of your document, and must fail if you
name a state the FRD does not define. **Read the FRD §4 state list and satisfy
it exactly** — do not invent states, do not merge them.

The **partner's garden (SC-04)** deserves particular care. It must not feel
like a read-only dashboard. It should feel like a window onto the same garden,
which means it shares the field palette, the season, the sprite treatment and
the scale ladder — and it must contain nothing that reveals habits, counts,
windows or the family mapping (FRD R-19, stack D3).

---

## 7. §8 Motion specification

Every interaction names a **duration**, an **easing** and a **reduced-motion
fallback**, in a table. The sibling has 12+ motion rules and 5+ explicitly
forbidden animations with reasons. Match that.

The motions that matter:
- **the tap → sprout.** This is the reward moment (research §3.4: immediate
  feedback within about two seconds, never waiting for the server). It is the
  single most important animation in the product.
- **the stage transitions.** A plant moving from seedling to sprout to bud to
  bloom. These happen over days, so the transition is either a one-shot
  "while you were away" reveal or a gentle cross-fade — decide, and say why.
- **the season change.** A slow, ambient shift.
- **the wind-down.** The evening close (FRD R-25).

State the forbidden animations explicitly: no bouncing, no elastic overshoot,
no confetti, no sparkle, no shake, no "achievement" flourish. The cozy
literature in research §7 is clear that a cozy game is undone by
celebratory effects, and §6.2 forbids variable-ratio reward theatrics.

---

## 8. §9 Accessibility — be honest about the limits

A pixel-art, mostly-visual game has real accessibility costs, and the document
must say what they are rather than claiming compliance it does not have.

Cover:
- **Contrast.** **NFR-008** sets the floor: text ≥ 4.5:1 against its
  background, non-text indicators ≥ 3:1. Verify every pair against its *real*
  background, computed in the build rather than asserted.
- **Tap targets.** **NFR-007**: ≥ 44 × 44 CSS px on every interactive control
  on every screen and state. This includes the plot tiles on the canvas, which
  are not `<button>` elements — say how they meet it.
- **Focus.** Keyboard navigation through a canvas-based garden is a genuine
  problem. Say what the keyboard model is, and how focus is made visible.
- **Reduced motion.** Every animation needs a non-motion equivalent that
  still communicates the state change.
- **Screen readers.** What does a plant announce? What does a plot announce?
  Be specific; "we will add ARIA later" is not a specification. Note that
  NFR-011 forbids naming a habit on the partner's surface, which constrains
  what the garden can announce on **SC-04** specifically.
- **Colour independence.** The rolling-window indicator and the growth stages
  must not be distinguished by colour alone — which matters more than usual
  here, because the plant-family colours are the game's main visual signal.
- **The limits.** State plainly what this design does *not* achieve for a
  screen-reader user or a low-vision user, and what the mitigation would cost.
  NFR-009 forbids pure black, pure white and pure red, so even the extremes
  of the palette are constrained.

---

## 9. §11 The sprite and canvas model

This section does not exist in the sibling and is specific to this product.

Specify:
- the **tile size** (a CSS custom property), the **integer scale ladder**, and
  `image-rendering: pixelated`
- the **sprite sheet** structure for each plant family, and the four growth
  stages per variety
- the **twelve plots** from FRD R-07 — ids, kinds, plant families, and how
  they are arranged on the canvas, and how an *unlocked* plot differs from an
  *unlocked-but-empty* one, and how a *locked* plot looks without ever looking
  like a failure
- the **variety ordering** per family (FRD R-08) and the **cross colour
  derivation** (FRD R-10), as an actual formula or table
- what the **cross-bloom moment** looks like, since it is the rarest and most
  delightful event in the game and it triggers the partner's notification

**The sprite art itself is not yours to draw here** — but you must specify the
sheets precisely enough that the art can be authored against them, and you
must specify the **asset budget** so the FRD's NFRs can be met:
**NFR-006** caps all sprite sheets and audio at **2 MB total, ≤ 200 KB each**,
and **NFR-005** caps the app shell's JavaScript at **300 KB gzipped**,
excluding the lazily-loaded sprite and audio assets. **NFR-012** requires
`image-rendering: pixelated`, DPR ≥ 2, and no filter or blur on the sprite
layer. **NFR-013** caps any main-thread task at 50 ms while rendering 120
plants and 30 hybrids — which bounds whether the canvas is one composited
layer, virtualised, or tiled.

State the budget arithmetic explicitly: how many families, how many varieties
per family, how many growth stages, what each sprite sheet costs, and what the
total comes to against the 2 MB ceiling. **Research §11 calls the pixel art the
highest-cost risk in the whole project**; this section is what de-risks it.
If the arithmetic does not fit inside 2 MB, say so and propose how it does —
do not quietly exceed the ceiling.

---

## 10. The build script is a guard, not a formatter

The sibling's `build_report.py` is 2,500 lines of validation and it is the
reason its design document can be trusted. **Match that discipline.** At
minimum the build must fail on:

- a missing or mis-titled section, or a section with no real content
- a component spec with no purpose, no "used by", no states or variants, or a
  suspiciously short body
- a component defined but never referenced outside its own section (orphans)
- an FRD screen state not specified in §7, **or an invented state not in the
  FRD**
- a token named in the prose but absent from the CSS file, or a CSS token the
  prose never mentions
- a contrast pair whose stated ratio does not match the computed ratio
- a documented deviation that has silently stopped being a deviation
- a motion rule missing its duration, easing or reduced-motion fallback
- a citation used but never defined, or a bibliography entry never cited
- a placeholder left in the prose
- an output referencing an external resource

**A build that produces a plausible-looking but wrong document is worse than a
build that fails.**

---

## 11. Scope discipline

- **The FRD is the contract.** Do not redesign the product, do not change a
  rule, do not add a screen state. If the design genuinely cannot satisfy an
  FRD requirement, that is **§12 FRD conflicts** — name it and name its cost.
- **The stack binds you.** D11 puts the canvas outside Tailwind. Do not design
  a canvas that requires a component library.
- **Do not write the code.** This document specifies; it does not implement.
  It is not a React component tree and not a CSS file other than the token
  file.
- **Decide, and show your reasoning.** Where a choice is open, take it, and
  show the alternatives you rejected and why. Where you are genuinely unsure,
  put it in §13 with a recommended default.
- **Verify, do not assert.** Every number in the document should be computed
  from something real — a token file, a WCAG formula, a measured asset — and
  the build should check it.

---

## 12. When you finish

Run the build until it passes. Then report back with:

1. The colour system in one short table: the field palette, the new-growth
   accent, the four season variants, and the plant-family colours.
2. The **rolling-window indicator** — the component you found hardest — with
   the alternatives you rejected.
3. The tile size and scale ladder you chose, and the resulting asset budget.
4. The component inventory with its state counts.
5. The screen and state coverage: 4 screens, 27 states, all specified.
6. Any **FRD conflict** (§12) that needs a product decision from the owner —
   do not decide these yourself.
7. **What this design does not achieve for accessibility**, stated plainly.

Commit the source, the token file, the build script and the built HTML
together, with a commit message that states what was decided and why.
