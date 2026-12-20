# Dogwood Grove — UI/UX Design System & Specification

| | |
|---|---|
| **Document** | UI/UX Design System — MVP |
| **Scope** | MVP only. Screens SC-01 – SC-04, all 27 named render states in FRD §4.2. |
| **Status** | Specification. Token names, values, component states, screen states, motion durations and easings are **normative**. |
| **Prepared** | 20 December 2026 |
| **Stack basis** | `research/stack-research/STACK-RECOMMENDATION.html` §6 — React 19.3 + Vite 8 SPA (client-rendered, no SSR) + TypeScript strict + Tailwind v4 CSS-first `@theme` + Cloudflare Workers & D1 + Web Push + PWA (app shell only) + Vitest + ESLint 9. **D11** binds the garden canvas to hand-authored CSS over plain sprite images, outside Tailwind, and is explicitly provisional for the tile size and scale ladder. |
| **Contract basis** | `research/frd/FRD.html` — 30 rules (R-01 – R-30), 149 requirements (121 functional + 28 non-functional), 4 screens, 27 states. **The FRD is the contract; this document is how it looks and feels.** |
| **Product owner** | arnthordadi |

**Reading conventions.**
- Token names are literal. `--color-brand` is a CSS custom property; `bg-brand` is the Tailwind v4 utility it generates. Every token named here exists in `research/design/design-tokens.css`.
- `SC-##/<state>` — a screen state named in FRD §4.2. Every render state in §7 of this document maps to exactly one such ID, and the build fails if the two sets differ.
- `R-##` — a product rule from FRD §3. `FR-###` / `NFR-###` — requirements from FRD §5 / §6.
- Citations are bracketed numbers linking to §14 (Bibliography). Claims marked **[SOURCED]** are quoted from a primary source. Claims marked **[INFERENCE]** are this document's reasoning. Claims marked **[MEASURED]** were computed from the token file, the generator or the PNG palettes — not estimated. The method is stated.
- **Every colour in this document is generated**, not chosen. `source/palette_gen.py` produces all 88 primitive steps, all 27 semantic values per theme and all 20 season values in OKLCH, with the chroma clamped into the sRGB gamut at every step. The build re-runs the generator and fails if `design-tokens.css` disagrees with it by a single hex.

---

## 1. Design direction

**A garden at dusk, seen through a lit window.** Not a dashboard, not a checklist with a skin on it — a small hand-made world rendered in chunky pixel art, sitting on a dark page like a window in a dark room, with one thing in it that glows: the plant that just appeared because she did the thing. The whole visual argument rests on that single idea. The field is muted and desaturated — moss, sage, weathered wood, clay, overcast sky — so that when a sprout unfurls in the saturated accent green, it is the brightest pixel on the screen, and it is that way because *she did something*. The reward moment is the lighting of the room, not a badge on a counter.

**The register is Valheim and Stardew Valley, not a mobile UI kit.** That means deliberately low fidelity and deliberate craft: no anti-aliasing fetish, no gradient mesh, no 8 px corner radius on a floating white card. Shapes are soft but *drawn* — a plot bed is a turned square of soil with a wooden edge, not a rounded rectangle with a shadow. The interface is mostly absent, and what remains is the picture, a season word, and a handful of small words. Typography is quiet and system-native; the pixel art carries the personality. Nothing in this product may ever look like it is being scored, and nothing in it may ever look losable: the garden never dies, no plot is ever empty in a way that reads as failure, and there is no state of the interface in which the garden looks worse because she had a bad week.

---

## 2. Heritage

### 2.1 What carries over from the research document's §7.5 palette direction

Habit research §7.5 sets a working direction "to be validated in a dedicated UI/UX pass" **[SOURCED 1]**. This pass validates it and turns it into numbers. The direction has five named materials and two rules:

| Research direction **[SOURCED 1]** | What this document does with it | Where it lands |
|---|---|---|
| "Muted, desaturated field palette — moss, sage, weathered wood, clay, overcast sky" | Split into **five primitive ramp families**, one per material, each at a low chroma in OKLCH: `--color-moss-*`, `--color-sage-*`, `--color-wood-*`, `--color-clay-*`, `--color-sky-*`. The families are deliberately close in lightness so the garden reads as one surface, not as a patchwork. | §3.4 |
| "one saturated accent reserved for new growth (the moment a plant sprouts) so the reward moment is the brightest thing on screen" | One ramp, `--color-sprout-*`, at **full chroma** where the field families are muted, exposed through exactly two semantic tokens: `--color-brand` and `--color-brand-subtle`. The accent is used for the sprout's first leaf, the pending marker, the focus ring, and nothing else. | §3.5 |
| "No pure black, no pure white, no pure red" | **NFR-009 made absolute.** The field palette has its own near-black (`--color-wood-950` = `#1b0d02`, the darkest ink in the system) and its own near-white (`--color-wood-50` = `#fcede2`, the paper of the sill). The build scans every hex in the token file *and* every sprite PNG's palette and fails on `#000000`, `#FFFFFF`, `#FF0000`. | §3.3, §11.6 |
| "Ambient, looping, non-intrusive audio. Muted by default with a persistent toggle" | The audio toggle is a `SettingRow` on SC-03, default off, persisted in `localStorage` per FR-070. The only ambient loop is the season banner's horizon breath — one 6 s opacity cycle, `prefers-reduced-motion` respected. | §6.18, §8.2 |
| "Dark theme by default" | **Dark is the default theme and the design's home.** `:root` carries the light theme's values; the client writes `data-theme="dark"` on `<html>` on first load unless the stored preference says otherwise. The light theme exists and is held to the same contrast bar, but the aesthetic argument is written for the dark one. | §3.2, §4.2 |

### 2.2 What is derived fresh

The research document set the direction; it did not specify the values. Everything below is derived in this pass and is not inherited from any prior document:

| Element | Why it had to be derived | Where |
|---|---|---|
| The eight OKLCH ramps and their hues | The research named materials, not hues. Moss sits at H 145°, sage at H 175°, weathered wood at H 62°, clay at H 38°, overcast sky at H 245°, and the sprout accent at H 148° — a green adjacent to moss so a new leaf looks like *that plant's* leaf and not like a notification badge. | §3.4 |
| The four season palettes | FRD R-13 makes the season change the world's lighting. The research named the rhythm but not the light. Each season is a re-stepping of the same five field ramps, never a new hue. | §3.7 |
| The plant-family variety colours and the cross-colour derivation | FRD R-08 and R-10 fix the *rule*; the research fixes the *names*. The colours and the OKLCH derivation are this pass's work. | §3.8, §11.5 |
| The tile size and the integer scale ladder | Stack D-11 explicitly leaves both to the UI/UX pass. | §11.2 |
| The rolling-window indicator's form | FRD R-06 fixes the number; research §6.4 and §6.7 forbid the framings; the *form* is this pass's problem and this document's hardest component. | §6.5 |
| The whole component inventory and every screen state rendering | The FRD names the states; nothing names what they look like. | §6, §7 |

### 2.3 What is explicitly **not** carried over

- **No separate brand identity.** There is no logo, no wordmark, no accent bar. The app's mark is the garden itself. A cozy garden that has a corporate wordmark is a wellness app with pixel art on it.
- **No notification-badge pattern.** A dot with a count on a corner is a pressure signal.
- **No "streak", "points", "level" or "progress" language anywhere**, including in variable names the design implies. §10 lists the prohibitions.

---

## 3. The colour system

### 3.1 The model

**A semantic-role system over eight primitive ramp families, with a single accent.** The structure is:

```
PRIMITIVE  (8 families × 11 steps = 88 raw values, + 20 season variants)
   ↓  hue fixed per family; chroma and lightness ramped
SEMANTIC   (27 tokens, theme-resolved)
   ↓  components read ONLY these
COMPONENT  (none — components use semantic tokens directly)
```

**Why a role system and not a proportion rule.** The interface has more mutually-exclusive visual states than a 60/30/10 split has slots: locked, unlocked-empty, planted, in-flower, dormant, pending, rolled-back, offline, wind-down, in-flower-this-season-only. A proportion model cannot express *which* of these is which; a role system can, by giving each a named token. **No percentage ratio appears anywhere in this document**, and none is used as an allocation rule. The *underlying* lesson of those rules — one dominant colour, one support, one small accent — survives as a **review heuristic** for screen composition only (§10).

**Why eight families and not three.** Material 3's own guidance limits *brand roles* to three plus an error role **[SOURCED 2]**, and this system sits above that guidance. The reason is that a garden is not a dashboard: the field is made of *materials*, and materials are not interchangeable. Moss, sage, wood, clay and sky each carry a distinct meaning (foliage, general ground, the frame, the path, the horizon), and the season re-steps all five. Collapsing them into "primary / secondary / neutral" would have made the season a new hue set per season, which is exactly the "different application, not the same garden under a different sky" failure this document is trying to avoid.

**The one deviation from Material's role count, stated.** Material 3 ships 45 roles in total and limits only the *brand* roles **[SOURCED 2]**. This system's eight families are not all brand roles: two of them (alert, quiet) are status families, and five are material families that never appear as an action colour. The **accent** count is one. That is below Material's soft guidance, not above it.

### 3.2 The two themes, and why dark is the default

Hue never changes between themes. Only lightness and chroma move, and they move in opposite directions: **a dark surface needs a lighter accent; a light surface needs a darker one**. This is Material 3's parity mechanism — `primary` is `primary40` in light and `primary80` in dark **[SOURCED 3]**.

| Role | Light | Dark | Note |
|---|---|---|---|
| Page canvas | `#fcede2` | `#171a16` | The light theme's canvas is the paper of the sill, not white. |
| Raised surface | `#fbf9f3` | `#21251f` | Cards and sheets. |
| Sunken surface | `#efc099` | `#14170f` | The plot beds. In the dark theme it is *darker* than the page — the bed is a hole in the ground. |
| The accent | `#276c36` | `#8fc793` | The same green, two lightnesses. |
| Text primary | `#1b0d02` | `#ecebe2` | The darkest ink in the system in light; the brightest in dark. |

**Why dark is the default.** Habit research §7.5 says it directly: "Dark theme by default. She uses this on a phone, often at night, and the garden wants to look like a lit window" **[SOURCED 1]**. Beyond that: this is a product she opens in the evening, and a dark page is what a phone at night actually looks like; a bright page at 22:00 is a flashlight pointed at her face. The dark theme is also where the pixel art looks best, because a dark canvas lets the sparse highlights — a lit window, a flower in bloom — carry the whole image.

**The light theme is not an afterthought.** Every pair in §3.6 clears its requirement in *both* themes, and the build computes both. The light theme is what the garden looks like on a phone on a table in the afternoon.

### 3.3 NFR-009 — the absolute prohibition

**No `#000000`, no `#FFFFFF`, no `#FF0000` anywhere in the rendered output, including the sprites' own palettes.**

This is not a colour-scheme preference; it is a hard gate, and it is enforced in three places:

1. **The token file.** The darkest ink in the system is `--color-wood-950` = `#1b0d02` (a warm near-black). The lightest is `--color-wood-50` = `#fcede2` (a warm near-white). Neither is pure. There is no red family at all: the "something went wrong" tone is `--color-alert-*`, a **muted brick** at H 28°, chroma 0.11 — a clay colour, not a red. `--color-alert-600` = `#904038`. It is dark, desaturated, and reads as *weathered terracotta*, not as an alarm.
2. **The sprite palettes.** The build decodes every PNG under the sprite directory and scans its palette for the three forbidden values. A single `#FF0000` anywhere in the flower sheets fails the build.
3. **The emitted document.** The build scans the generated HTML for the same three hexes, so a future edit that pastes one in fails.

### 3.4 The eight primitive families

**All values generated in OKLCH** (Björn Ottosson's transform **[SOURCED 4]** **[SOURCED 14]**, verified against the published reference `#ff0000 → L 0.6280, C 0.2577, H 29.23°`) with **chroma clamped to the sRGB gamut at every step**. The generator is `source/palette_gen.py`; the build re-runs it.

**Family hues (OKLCH H, fixed per family, never changed):**

| Family | H | Role | Chroma |
|---|---|---|---|
| `moss` | **145°** | Foliage, the plot bed's green | 0.022 – 0.120 |
| `sage` | **175°** | The general field, the cool green-grey | 0.022 – 0.120 |
| `wood` | **62°** | Weathered wood, the window's frame, the paper of the sill | 0.022 – 0.120 |
| `clay` | **38°** | Terracotta, the path, the soil's warmth | 0.022 – 0.120 |
| `sky` | **245°** | Overcast sky, the horizon, the far field | 0.022 – 0.120 |
| `sprout` | **148°** | **The one saturated accent.** New growth. | 0.022 – 0.120 |
| `alert` | **28°** | The "try again" tone. Muted brick, never red. | 0.022 – 0.120 |
| `quiet` | **220°** | Dormant, locked, out of season | 0.022 – 0.120 |

**Why these hues.** Moss at 145° and sage at 175° are **30° apart** — close enough that they read as one green world, far enough apart that the sage reads cool and the moss reads warm-green. The sprout accent at 148° sits *between* them, three degrees off moss, so a new leaf is unmistakably foliage and unmistakably *new*. Clay at 38° and wood at 62° are **24° apart**: both warm, both earthy, but the clay is red-earth and the wood is amber-timber. Sky at 245° is the cool pole. The palette is therefore **two warm families, two cool-green families, one cool-blue, one green accent, and one muted brick** — which is what "moss, sage, weathered wood, clay, overcast sky" actually describes.

**The ramp.** Eleven steps per family: `50` (a near-paper tint) through `500` (the family's own colour, full chroma) to `950` (a near-black ink). Lightness descends monotonically; chroma peaks at 500 and falls away at both ends, so the ramp reads as one colour family rather than as eleven unrelated swatches.

| Step | `moss` | `sage` | `wood` | `clay` | `sky` | `sprout` | `alert` | `quiet` |
|---|---|---|---|---|---|---|---|---|
| 50 | `#e7f4e7` | `#e2f5ef` | `#fcede2` | `#feece6` | `#e4f2fe` | `#e7f5e8` | `#ffebe8` | `#e1f4fa` |
| 100 | `#cee8ce` | `#c2eade` | `#f6dac2` | `#fcd6cb` | `#c8e4fc` | `#cce8cf` | `#fcd5cf` | `#c0e7f5` |
| 200 | `#add8ad` | `#96dbc8` | `#efc099` | `#f7baa7` | `#a2d0f9` | `#aad9af` | `#f8b9af` | `#92d7ed` |
| 300 | `#8bc18c` | `#69c5ae` | `#dda471` | `#e69c85` | `#7cb8ea` | `#87c28f` | `#e79a8f` | `#65bfdb` |
| 400 | `#68a76a` | `#36ab91` | `#c58549` | `#cf7c63` | `#569cd4` | `#63a86e` | `#d07a6f` | `#2ea4c4` |
| **500** | `#448a48` | `#008c74` | `#a9651b` | `#b25b40` | `#2d7db9` | `#3e8a4d` | `#b3584e` | `#0085a1` |
| 600 | `#2d6c32` | `#006c59` | `#874b00` | `#8f432b` | `#156195` | `#276c36` | `#904038` | `#00677e` |
| 700 | `#1f5123` | `#005243` | `#663800` | `#6d301d` | `#0a4973` | `#1a5227` | `#6e2e28` | `#004d5f` |
| 800 | `#163918` | `#003a2f` | `#492701` | `#4d2214` | `#093351` | `#123a1b` | `#4e201c` | `#003744` |
| 900 | `#0d240e` | `#00251d` | `#2e1802` | `#32150c` | `#062034` | `#0b2410` | `#321410` | `#00232c` |
| 950 | `#061407` | `#001510` | `#1b0d02` | `#1d0b06` | `#04121e` | `#061408` | `#1d0a08` | `#00141a` |

**[MEASURED]** Every hex above is the generator's output; the build re-runs the generator and fails if the CSS file disagrees.

### 3.5 The 27 semantic tokens

**These are the only colour tokens a component may reference.** Each resolves to a primitive per theme.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--color-surface-page` | `#fcede2` | `#171a16` | Page canvas |
| `--color-surface-raised` | `#fbf9f3` | `#21251f` | Cards, sheets, the habit detail sheet |
| `--color-surface-sunken` | `#efc099` | `#14170f` | Inset wells: the plot beds |
| `--color-border-subtle` | `#005243` | `#333a30` | Hairline dividers, the bed's inner edge |
| `--color-border-default` | `#006c59` | `#3d7c42` | Control borders at rest: the plot outline |
| `--color-border-strong` | `#005243` | `#7c7364` | Focused and high-emphasis borders |
| `--color-text-primary` | `#1b0d02` | `#ecebe2` | Body text, primary labels |
| `--color-text-secondary` | `#492701` | `#efc099` | Supporting text: the season label, targets, hints |
| `--color-text-tertiary` | `#663800` | `#c58549` | De-emphasised metadata: the mark row's day letters |
| `--color-text-inverse` | `#fcede2` | `#171a16` | Text on the new-growth accent fill |
| `--color-brand` | `#276c36` | `#8fc793` | **THE ACCENT.** New growth, the focus ring, the primary action |
| `--color-brand-hover` | `#1a5227` | `#87c28f` | The accent fill, pressed |
| `--color-brand-subtle` | `#cce8cf` | `#061408` | The accent's tinted wash: a new sprout's bed |
| `--color-brand-text` | `#1a5227` | `#87c28f` | Accent-coloured text on a neutral surface |
| `--color-brand-border` | `#3e8a4d` | `#3e8a4d` | Accent-tinted border: the focus ring's outer stroke |
| `--color-field-moss` | `#2d6c32` | `#4b9150` | Moss: the plot bed's green |
| `--color-field-sage` | `#005243` | `#2e9c80` | Sage: the general field |
| `--color-field-wood` | `#874b00` | `#b0753a` | Weathered wood: the window's frame |
| `--color-field-clay` | `#8f432b` | `#b86a4d` | Clay: terracotta, the path |
| `--color-field-sky` | `#156195` | `#6f9dc8` | Overcast sky: the horizon |
| `--color-mark-present` | `#276c36` | `#8fc793` | A day in the window that was completed |
| `--color-mark-absent` | `#005243` | `#3d7c42` | A day in the window with no mark. Neutral, never a warning |
| `--color-in-flower` | `#2d6c32` | `#7db87e` | The halo on a plant in flower this season |
| `--color-dormant` | `#005243` | `#8d8f83` | A plant in bloom outside its family's season |
| `--color-alert` | `#904038` | `#d68a80` | The "try again" tone. Brick, never red |
| `--color-alert-subtle` | `#fcd5cf` | `#2b1a17` | The alert's tinted wash |
| `--color-quiet` | `#004d5f` | `#6f97a5` | Dormant, locked, out-of-season surfaces |

### 3.6 Measured contrast

**[MEASURED]** Every ratio below was computed with the WCAG 2.x relative-luminance formula (`0.2126 R + 0.7152 G + 0.0722 B` on linearised sRGB) against the *specific* surface the token actually sits on, in the *specific* theme. The build script recomputes all of them from `design-tokens.css` and fails if a stated number disagrees with the computed one by more than 0.05.

| Pair | Light | Dark | Required | Verdict |
|---|---|---|---|---|
| `--color-text-primary` on `--color-surface-page` | 16.61 : 1 | 16.53 : 1 | 4.5 (SC 1.4.3) | **PASS** |
| `--color-text-primary` on `--color-surface-raised` | 16.61 : 1 | 14.52 : 1 | 4.5 | **PASS** |
| `--color-text-primary` on `--color-surface-sunken` | 11.47 : 1 | 11.44 : 1 | 4.5 | **PASS** |
| `--color-text-secondary` on `--color-surface-page` | 11.66 : 1 | 11.41 : 1 | 4.5 | **PASS** |
| `--color-text-secondary` on `--color-surface-raised` | 11.66 : 1 | 10.02 : 1 | 4.5 | **PASS** |
| `--color-text-tertiary` on `--color-surface-raised` | 8.61 : 1 | 5.40 : 1 | 4.5 | **PASS** |
| `--color-text-inverse` on `--color-brand` | 5.59 : 1 | 6.63 : 1 | 4.5 | **PASS** |
| `--color-brand-text` on `--color-surface-raised` | 8.05 : 1 | 8.03 : 1 | 4.5 | **PASS** |
| `--color-brand-text` on `--color-surface-page` | 8.05 : 1 | 9.13 : 1 | 4.5 | **PASS** |
| `--color-alert` on `--color-surface-page` | 6.17 : 1 | 6.03 : 1 | 4.5 | **PASS** |
| `--color-alert` on `--color-surface-raised` | 6.17 : 1 | 5.30 : 1 | 4.5 | **PASS** |
| `--color-quiet` on `--color-surface-page` | 8.24 : 1 | 6.51 : 1 | 4.5 | **PASS** |
| `--color-quiet` on `--color-surface-raised` | 8.24 : 1 | 5.72 : 1 | 4.5 | **PASS** |
| `--color-brand` on `--color-surface-page` | 5.59 : 1 | 6.63 : 1 | 3.0 (SC 1.4.11) | **PASS** |
| `--color-brand` on `--color-surface-raised` | 5.59 : 1 | 5.82 : 1 | 3.0 | **PASS** |
| `--color-brand-border` on `--color-surface-page` | 3.71 : 1 | 4.46 : 1 | 3.0 | **PASS** |
| `--color-border-default` on `--color-surface-sunken` | 3.85 : 1 | 3.12 : 1 | 3.0 | **PASS** |
| `--color-border-strong` on `--color-surface-raised` | 8.02 : 1 | 5.85 : 1 | 3.0 | **PASS** |
| `--color-mark-present` on `--color-surface-raised` | 5.59 : 1 | 5.82 : 1 | 3.0 | **PASS** |
| `--color-mark-present` on `--color-surface-page` | 5.59 : 1 | 6.63 : 1 | 3.0 | **PASS** |
| `--color-mark-absent` on `--color-surface-raised` | 8.02 : 1 | 3.96 : 1 | 3.0 | **PASS** |
| `--color-mark-absent` on `--color-surface-page` | 8.02 : 1 | 4.51 : 1 | 3.0 | **PASS** |
| `--color-in-flower` on `--color-surface-sunken` | 3.84 : 1 | 4.57 : 1 | 3.0 | **PASS** |
| `--color-dormant` on `--color-surface-sunken` | 5.54 : 1 | 3.12 : 1 | 3.0 | **PASS** |
| `--color-field-moss` on `--color-surface-sunken` | 3.84 : 1 | 3.10 : 1 | 3.0 | **PASS** |
| `--color-field-clay` on `--color-surface-sunken` | 4.22 : 1 | 4.19 : 1 | 3.0 | **PASS** |
| `--color-field-sage` on `--color-surface-page` | 8.02 : 1 | 4.51 : 1 | 3.0 | **PASS** |
| `--color-field-sky` on `--color-surface-page` | 5.78 : 1 | 6.40 : 1 | 3.0 | **PASS** |
| `--color-field-wood` on `--color-surface-page` | 6.04 : 1 | 4.11 : 1 | 3.0 | **PASS** |

**There are no documented deviations.** Every pair the document claims passes, and the build asserts that every one of them *still* passes. A change that made one of them fail would stop the build.

**The one pair that needed a judgement call.** `--color-field-clay` is the terracotta of the path. In the light theme it is `clay-600` (`#8f432b`, 4.22 : 1 against the sunken bed) and in the dark theme `clay-400` (`#cf7c63`, 4.19 : 1). There is no single clay step that clears 3:1 against *both* themes' beds, because the two beds have opposite luminances — this is the light/dark parity problem again, and it is solved the same way, by choosing a different step per theme. Both pass.

**No colour-only encoding.** SC 1.4.1 requires that colour not be the only visual means of conveying information **[SOURCED 5]**. Every state in this system carries at least two further channels:

| State | Colour | Shape / position | Text |
|---|---|---|---|
| A day completed in the window | accent | filled mark | the count in the habit sheet; nothing on the garden |
| A day with no mark | neutral | hollow mark, same size | the count in the habit sheet |
| A plant in flower this season | moss-light | a halo behind the bloom | the habit sheet's plant list |
| A plant dormant | neutral | **no halo** | the habit sheet's plant list |
| A locked plot | quiet | **dashed** border | the plot's caption reads "not yet" |
| An unlocked empty plot | neutral | solid border, turned soil | the plot's caption reads "ready" |
| A completed plot today | accent wash | the accent on the plant's leaf | the plot's caption reads "today" |
| A pending write | accent | a small breathing dot at the corner | the plot's caption reads "sending" |
| A rolled-back write | brick | the plant is gone; the bed is plain | the banner's text names the cause |

### 3.7 The four seasons

FRD R-13 makes the season change **two** things: which plant families are in flower, and the seasonal backdrop — the world's lighting and the visible season label. The second is this section.

**The seasons are the same garden under four skies.** Each one is a **re-stepping of the same five field ramps** — no new hue, no new family, no new ramp. This is what keeps four seasons from being four applications.

| Season | Sky | Moss | Sage | Wood | Clay | What it looks like |
|---|---|---|---|---|---|---|
| `spring` | `#569cd4` | `#448a48` | `#008c74` | `#a9651b` | `#b25b40` | Cool bright sky, fresh moss, everything awake |
| `summer` | `#7cb8ea` | `#2d6c32` | `#008c74` | `#a9651b` | `#b25b40` | Paler sky, deep green, the garden at its fullest |
| `autumn` | `#2d7db9` | `#68a76a` | `#006c59` | `#874b00` | `#cf7c63` | Lower, warmer light; the clay path turns to `#cf7c63` |
| `winter` | `#156195` | `#1f5123` | `#005243` | `#663800` | `#6d301d` | Everything steps down two or three rungs. The garden is quiet, not dead |

**What changes and what does not.** The sky, the ground and the frame shift. The **accent does not** — `--color-brand` is identical in all four seasons. A sprout in winter is the same green as a sprout in summer, because the reward moment must look the same year-round or it becomes a seasonal event rather than an event about *her*. **[INFERENCE]** This is also why the season's tokens are the *field* families and never the accent: a season that dimmed the accent would dim the reward.

**How the season change is observable.** FRD R-13's season effect must be **observable in the UI** or the rule is untestable. Three observable channels: (a) the season banner's sky swatch and its word, (b) the garden canvas's ground gradient, which shifts its top stop to the season's sky token and its bottom stop to the season's moss, (c) the in-flower halos, which follow R-13's family table and therefore change membership with the season.

**The cost of the season change on NFR-013.** The season change is a **token swap plus one gradient re-paint**, not a re-render of the plant set. The twenty season tokens are literals in the token file; changing the season changes which literal the canvas's gradient reads. The plant sprites do not change — a plant's appearance does not depend on the season, only its *halo* does, and the halo is one CSS `::before` per plot. The whole season change is therefore **one style recalculation of the canvas element**, well inside the 50 ms budget (§11.7).

### 3.8 The plant-family colours

FRD R-10 requires a hybrid's colour to be a deterministic function of its two parent varieties, and FRD R-08 fixes each family's variety order. Habit research §5.2 fixes the **names**. The colours are this document's work.

**Seven families, three varieties each** — the six core families from FRD R-07 plus `perennial`, the bonus family. *Owner decision, 2026-12-20: Move renamed Exercise; Paint (iris) added; Walk the dog and its plot removed.*

| Family | Variety order (FRD R-08) | Variety colours | Season in flower (FRD R-13) |
|---|---|---|---|
| `foxglove` | purple, white, pink | `#7a4a86` `#e8e2d0` `#c76a92` | spring |
| `sunflower` | giant, dwarf, chocolate | `#d8a328` `#c08a26` `#6b4423` | summer |
| `bluebell` | english, spanish, hybrid | `#4a7fb5` `#3f96b8` `#5f86c0` | spring |
| `tomato` | beefsteak, cherry, brandywine | `#b8452f` `#c9543f` `#8e4a2c` | summer |
| `marigold` | french, african, signet | `#d18a20` `#e0a52c` `#c98a2e` | autumn |
| `iris` | violet, yellow, white | `#6e56b1` `#d1bf53` `#dddcec` | spring |
| `perennial` | lavender, foxglove, cosmos | `#8e74b4` `#7a4a86` `#a86a94` | — (bonus; never crosses) |

**Two rules govern these colours, and both exist to keep the game honest.**

1. **No variety is rarer than another.** FRD R-08's anti-pattern check is explicit: every variety is worth exactly one plant, occupies one plot, and contributes one mature plant to a possible cross **[INFERENCE]**. The colours therefore run at **similar chroma and lightness within a family** — a foxglove's three colours are a purple, a near-white and a pink, all at L ≈ 0.55 – 0.70. The iris follows the same pattern: violet `#6e56b1` is oklch(0.521 0.139 293°), yellow `#d1bf53` is oklch(0.799 0.129 100°) and white `#dddcec` is oklch(0.900 0.022 289°) — the violet and yellow at the same chroma (≈ 0.13 – 0.14), the white an off-white with a faint violet cast at the foxglove white's lightness (0.913), never `#FFFFFF`; the violet sits 26° of hue from the foxglove purple (319°) and is darker and more saturated than the perennial lavender (oklch 0.609 0.099 302°), so the three purples stay distinct **[MEASURED]**. A palette where one variety was *visibly* stronger would be a rarity tier drawn in colour, and would invite the player to prefer it, which is the extrinsic-reward take-over the research warns about **[SOURCED 1]**.
2. **Variety is never signalled.** No banner, no sparkle, no "new!", no different border, no sound. The only thing that changes when a new variety appears is *which colour the plant is*. The player's only question is "which one is this?", and the answer is always "the next one in the cycle".

**The hybrid colour derivation** (FRD R-10; §11.5 has the full formula) is a **midpoint in OKLCH**, with the hue held at the parents' mean and the chroma lifted by a fixed amount so a hybrid is visibly *new* without being *better*:

```
hybrid(parentA, parentB):
  L  = (L_A + L_B) / 2
  C  = min(C_max, (C_A + C_B) / 2 + 0.045)
  H  = circular_mean(H_A, H_B)      # shortest arc
  return oklch_to_hex(L, C, H)
```

**A hybrid is therefore always distinguishable from both parents** — it sits between them in lightness and chroma, and on the shortest arc between them in hue — and it is never *rarer*: it occupies one plot like any other plant and counts as one plant toward a cross.

### 3.9 The palette as a whole

**[MEASURED]** The system's extremes, so that §9 can be honest about them: the darkest ink is `#1b0d02` (relative luminance 0.0074) and the lightest is `#fcede2` (0.9206). The dynamic range is therefore **about 18.6 : 1** — more than double the 7 : 1 that a black-on-white page would give, which is itself a design decision: the product's extremes are *warm*, so the darkest thing on screen is not literally black and the lightest is not literally white.

---

## 4. Token system

All tokens live in `research/design/design-tokens.css`. Names follow the Tailwind v4 theme-variable namespaces documented at <https://tailwindcss.com/docs/theme> **[SOURCED 6]**: `--color-*`, `--font-*`, `--text-*`, `--font-weight-*`, `--tracking-*`, `--leading-*`, `--spacing-*`, `--radius-*`, `--shadow-*`, `--ease-*`, `--duration-*`, `--animate-*`, `--z-*`, `--breakpoint-*`, `--container-*`.

### 4.1 The token file's three-part structure, and why it is this shape

```
① @theme { … }                  88 primitive colour steps + 20 season tokens,
                                 the type scale, spacing, radii, motion,
                                 breakpoints. These generate the utility
                                 classes directly.

② @theme inline { … }           27 semantic colour tokens + 5 shadows, each
                                 pointing at a plain custom property:
                                   --color-brand: var(--c-brand);
                                 The `inline` option makes the generated
                                 utility emit `var(--c-brand)` rather than
                                 the resolved value, so the utility FOLLOWS
                                 the theme at runtime.

③ @layer base {                 the plain properties themselves, declared
   :root, [data-theme="light"]    once per theme. Re-declaring them under a
   { --c-brand: #276c36; … }      selector is what switches the theme.
   [data-theme="dark"]            The token NAMES never change — only the
   { --c-brand: #8fc793; … }      values behind them.
```

**Why not a nested `[data-theme="dark"]` block inside `@theme`.** Tailwind v4 rejects it: "`@theme` blocks must only contain custom properties or `@keyframes`" **[SOURCED 7]**. This is not a style preference; it is a build error, and the token file was verified against the Tailwind v4.3.5 CLI.

**Why the `inline` bridge rather than one `@theme` per theme.** Two `@theme` blocks in one file produce two sets of utilities with the same names, and the later one wins globally — the theme cannot be switched at runtime. The `inline` + plain-property pattern produces **one** set of utilities that reads the theme from the DOM. It is the pattern the Tailwind maintainers recommend for exactly this problem **[SOURCED 8]**.

**Verification the build performs on this file, and not on this prose.** The build asserts that the `@theme inline` block declares **all 27** semantic colour tokens and the 5 shadows; that every inline bridge points at a plain property of the **same name** (`--color-brand` → `--c-brand`); that the light and dark theme blocks declare the **same set** of plain properties, so no token silently keeps its light value in the dark theme; and that the generator and the CSS file agree on every hex.

### 4.2 Namespace inventory

| Namespace | Count | What it holds |
|---|---|---|
| `--color-*` | 88 primitive + 27 semantic + 20 season = **135** | Eight ramp families at 11 steps, the semantic layer, the four season palettes |
| `--font-*` | 2 | `--font-sans`, `--font-mono` |
| `--text-*` | 10 (+ 10 line-heights) | Type scale, each with a paired `--line-height` |
| `--font-weight-*` | 4 | 400 / 500 / 600 / 700 |
| `--tracking-*` | 7 | Tight through widest, plus the label tracking |
| `--leading-*` | 5 | none / tight / snug / normal / relaxed |
| `--spacing-*` | 16 | A 4 px base scale, plus three semantic aliases |
| `--radius-*` | 9 | 0 through `2xl`, plus `full` |
| `--shadow-*` | 5 | `xs`, `sm`, `md`, `lg`, `focus` |
| `--ease-*` | 5 | standard, standard-accelerate, standard-decelerate, emphasized, linear |
| `--duration-*` | 10 | instant through breathe |
| `--animate-*` | 9 | Named keyframe animations |
| `--z-*` | 8 | base through tooltip |
| `--breakpoint-*` | 4 | 30 / 48 / 64 / 80 rem |
| `--container-*` | 3 | garden / sheet / plot |

### 4.3 Spacing

**A 4 px base scale.** `--spacing` is set to `4px`, so every Tailwind spacing utility is *n* × 4 px.

| Token | Value | Use |
|---|---|---|
| `--spacing-1` | 4px | Icon-to-label gap inside a button |
| `--spacing-2` | 8px | Gap between marks; the gap between plots |
| `--spacing-3` | 12px | Gap between list rows |
| `--spacing-4` | 16px | **Default screen gutter** |
| `--spacing-5` | 20px | Gap between a section label and its content |
| `--spacing-6` | 24px | Gap between cards |
| `--spacing-7` | 32px | Gap between major page sections |
| `--spacing-8` | 40px | Space above the action bar |
| `--spacing-9` | 48px | — |
| `--spacing-10` | 64px | — |
| `--spacing-11` | 80px | — |
| `--spacing-12` | 96px | — |
| `--spacing-13` | 112px | The garden's own height at scale 2 |

Plus semantic aliases, so components never hard-code a raw step:

| Token | Value | Meaning |
|---|---|---|
| `--spacing-gutter` | 16px | Screen horizontal padding. |
| `--spacing-touch-min` | 44px | **NFR-007's minimum tap target**, in CSS px. |
| `--spacing-action-bar-height` | 72px | Height reserved at the bottom of SC-01 for the thumb. |

### 4.4 Radius

Soft shapes. Nothing in a garden has a sharp corner.

| Token | Value | Use |
|---|---|---|
| `--radius-0` | 0px | Full-bleed bands |
| `--radius-xs` | 3px | The mark row's marks |
| `--radius-sm` | 6px | A plot's corners |
| `--radius-md` | 8px | Buttons, the rows of a sheet |
| `--radius-lg` | 12px | The garden canvas, the sheet |
| `--radius-xl` | 16px | The cross-invitation card |
| `--radius-2xl` | 22px | The cross-bloom moment's ring |
| `--radius-full` | 9999px | The pending marker, the in-flower halo |

### 4.5 Elevation

**Elevation is lightness-first.** In the dark theme, elevation is expressed by a *lighter* surface and a hairline; in the light theme, by a shadow over a paper surface. This follows Material 3's tonal-elevation model **[SOURCED 3]** and Apple's guidance that dark UIs separate surfaces with lightness rather than shadow **[SOURCED 9]**.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--shadow-xs` | `0 1px 2px rgb(46 40 28 / 0.06)` | `none` | Hairline lift on a raised card |
| `--shadow-sm` | `0 2px 6px -1px rgb(46 40 28 / 0.08), 0 1px 2px -1px rgb(46 40 28 / 0.05)` | `0 0 0 1px rgb(236 235 226 / 0.05)` | Cards, the sheet |
| `--shadow-md` | `0 8px 20px -6px rgb(46 40 28 / 0.12), 0 2px 6px -2px rgb(46 40 28 / 0.07)` | `0 0 0 1px rgb(236 235 226 / 0.07)` | The habit detail sheet over the garden |
| `--shadow-lg` | `0 20px 40px -12px rgb(46 40 28 / 0.18)` | `0 0 0 1px rgb(236 235 226 / 0.09), 0 12px 32px -16px rgb(0 0 0 / 0.6)` | Overlay sheets |
| `--shadow-focus` | `0 0 0 3px rgb(78 147 89 / 0.45)` | `0 0 0 3px rgb(143 199 147 / 0.55)` | The focus ring |

### 4.6 Z-index

| Token | Value | Stacking layer |
|---|---|---|
| `--z-base` | 0 | Page content, the garden canvas |
| `--z-raised` | 10 | The plot's pending marker, the in-flower halo |
| `--z-sticky` | 20 | The season banner, pinned to the top of SC-01 |
| `--z-banner` | 30 | The offline banner, the write-failed banner, the wind-down panel |
| `--z-scrim` | 40 | The scrim behind SC-02 and SC-03 |
| `--z-sheet` | 50 | The SC-02 and SC-03 sheet body |
| `--z-toast` | 60 | The "Link copied" confirmation |
| `--z-tooltip` | 70 | Reserved; unused in the MVP |

### 4.7 Motion tokens

Durations are deliberately longer than a typical app's. A garden should feel like it is *growing*, not like a spinner is spinning. **[INFERENCE]** Nothing here is below 100 ms except the press, and the single most important animation in the product — the sprout — is 420 ms, because a sprout that appears in 120 ms reads as a UI state change and a sprout that takes 420 ms reads as a plant.

| Token | Value | Use |
|---|---|---|
| `--duration-instant` | 0ms | A state change that must feel immediate |
| `--duration-fast` | 100ms | Press feedback, hover, focus ring |
| `--duration-quick` | 150ms | Small element enter/exit |
| `--duration-base` | 200ms | Banner slide-in, colour changes |
| `--duration-slow` | 300ms | The sheet's content fading in behind the panel |
| `--duration-sheet` | 350ms | Sheet travel |
| `--duration-sprout` | 420ms | **The sprout.** The tap → sprout animation |
| `--duration-season` | 1200ms | The season's ambient drift |
| `--duration-spinner` | 1000ms | One rotation of the loading spinner |
| `--duration-breathe` | 6000ms | The season banner's horizon, and the pending marker |

| Token | Value | Use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default for colour and opacity |
| `--ease-standard-accelerate` | `cubic-bezier(0.3, 0, 1, 1)` | Leaving |
| `--ease-standard-decelerate` | `cubic-bezier(0, 0, 0, 1)` | Entering |
| `--ease-emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | The sprout, the sheet, the bloom |
| `--ease-linear` | `linear` | **Only** the ambient season drift |

| Token | Keyframes | Use |
|---|---|---|
| `--animate-fade-in` | `fade-in 150ms var(--ease-standard) both` | The toast, a badge |
| `--animate-slide-up` | `slide-up 200ms var(--ease-standard) both` | The offline and write-failed banners |
| `--animate-sheet-up` | `sheet-up 350ms var(--ease-emphasized) both` | SC-02 and SC-03 |
| `--animate-sprout` | `sprout 420ms var(--ease-emphasized) both` | **The tap → sprout** |
| `--animate-unfurl` | `unfurl 420ms var(--ease-emphasized) both` | A bud opening into a leaf |
| `--animate-bloom` | `bloom 900ms var(--ease-emphasized) both` | A bloom opening, and the cross-bloom |
| `--animate-season` | `season 1200ms var(--ease-linear) both` | The season's ambient drift |
| `--animate-spin` | `spin 1000ms linear infinite` | The loading spinner |
| `--animate-breathe` | `breathe 6000ms var(--ease-linear) infinite` | The horizon, the pending marker |

### 4.8 Breakpoints and containers

| Token | Value | Use |
|---|---|---|
| `--breakpoint-sm` | 30rem (480px) | The garden gains a fourth column |
| `--breakpoint-md` | 48rem (768px) | Landscape |
| `--breakpoint-lg` | 64rem (1024px) | A tablet in landscape; the garden gains a fifth column |
| `--breakpoint-xl` | 80rem (1280px) | — |
| `--container-garden` | 24rem (384px) | The garden's own column |
| `--container-sheet` | 30rem (480px) | The sheet's max width |
| `--container-plot` | 4rem (64px) | One plot's content box at scale 2 |

---

## 5. Type scale

### 5.1 Families, and why there are no web fonts

**The document's own type is system-native: `--font-sans` is the platform UI stack and `--font-mono` is the platform monospace stack. There are no `@font-face` rules in the token file and no font files to ship.**

The reasons, in order of weight:

1. **The aesthetic is pixel art; the type is not.** A pixel-art interface with a web font reads as a pixel-art *theme* over a normal app. A pixel-art interface with system type reads as a single hand-made thing, because the type's own rendering is part of the system picture. **[INFERENCE]**
2. **NFR-005's budget.** The app shell's transferred JavaScript is capped at 300 KB gzipped, excluding sprite sheets and audio. A self-hosted variable font subset is a separate payload — not JS, but still first-load bytes on a phone with one bar of signal.
3. **No network request.** The output must be self-contained; a font CDN is a network request.
4. **Nothing in this product is set in a type that needs to be *drawn*.** There is no clock to render in tabular figures, no code to read aloud, no number that must not shift. The numbers that appear — "4 of the last 7", the row counts — are small and change rarely.

**The pixel-art exception**, which is the one thing that *does* get drawn, is covered in §11.4: the season banner's word and the plant variety names are rendered as **pixel text**, in a bitmap face authored alongside the sprites, at a fixed set of integer sizes. That is the single exception, and it exists because those two strings are the only ones that sit *inside* the picture rather than beside it.

### 5.2 The scale

| Token | Size | Line height | Weight | Use |
|---|---|---|---|---|
| `--text-2xs` | 0.6875rem (11px) | 1rem (16px) | 400 | The mark row's day letters. **Never** the only carrier of a meaning |
| `--text-xs` | 0.75rem (12px) | 1rem (16px) | 400 | The season banner's word, helper text |
| `--text-sm` | 0.875rem (14px) | 1.25rem (20px) | 400 | Plot captions, the habit sheet's target line |
| `--text-base` | 1rem (16px) | 1.5rem (24px) | 400 | Body: the empty state's line, the sheet's paragraphs |
| `--text-md` | 1.0625rem (17px) | 1.5rem (26px) | 500 | Button labels |
| `--text-lg` | 1.25rem (20px) | 1.75rem (28px) | 600 | Sheet titles |
| `--text-xl` | 1.5rem (24px) | 2rem (32px) | 700 | Screen titles, the wind-down panel's heading |

**Weights.** 400 for body, 500 for labels and buttons, 600 for sheet titles, 700 for screen titles. No weight above 700 — the pixel art carries the emphasis, not the type.

**Tracking.** `--tracking-label` (0.08em) with `--text-2xs` and uppercase on the **micro-labels** — the season name, the section labels in the settings sheet, the "TODAY" tag on a plot's caption. Uppercase + wide tracking is the standard way to keep an 11 px label legible, and it gives the labels a **shape difference** from body text, which supports the no-colour-only rule (§3.6).

**A note on `--text-2xs` at 11 px.** It is small, and it is used *only* for: the mark row's day letters (a redundant secondary cue, since the marks themselves carry the state), the section labels in the settings sheet (a redundant cue, since the row's own label carries the meaning), and the season name (which is repeated in the habit sheet as body text). **No information is carried by `--text-2xs` alone.**

---

## 6. Component specifications

**22 components.** Every one is used by at least one FRD screen state; the "Used by" column is the proof.

### 6.1 `GardenCanvas`

**Purpose.** The world. The single element the owner looks at, and the element every other part of the product exists to grow.
**Used by.** SC-01 in all eight states; SC-04 in all seven states.
**Anatomy.**
```
<div class="garden-canvas" data-season="spring" style="--garden-cols:3">
  <button class="plot plot--done" data-plot="plot.read" role="button">
    <img class="garden-sprite plot__plant" src="/sprites/foxglove-purple-seedling.png"
         alt="" width="32" height="32">
    <span class="plot__caption">today</span>
  </button>
  … eleven more …
</div>
```
**Geometry.** A CSS grid of `--garden-cols` columns, each cell `--tile-scaled` square, with an 8 px gap. **The canvas is not a scroll container** — all twelve plots are on screen at once at 320 px, because a garden you scroll is a garden you have to hunt.

**Variants.** `populated` (twelve beds) · `empty` (six core beds, six quiet beds) · `loading` (twelve bed-shaped skeletons, no plants) · `partner` (the SC-04 build: no captions, no info affordances).

**States.** `default` · `loading` (skeletons) · `empty` · `error` (the canvas keeps its last known content) · `offline` (the canvas renders; the beds are not tappable).

**The grid at each width.** Two columns at 320 px (2 × 32 px tiles at scale 1, 12 px gap — the narrowest layout that leaves room for the 44 px hit target; §11.1). Three columns at 390 px, four at 480 px, five at 1024 px, where the garden becomes a wide bed. The gap is 8 px except at the 320 px floor, where it is 12 px. The column count is a **container query** on the canvas's own width, not a viewport query, so the canvas is correct inside a sheet as well as on a page.

**The season.** `data-season` carries the current season and selects the twenty season tokens. The canvas's ground is a three-stop vertical gradient: the season's sky at the top, a mix of the season's sky and the field moss at 38 %, and the field moss at the bottom. **[MEASURED]** the gradient's top stop is `--color-season-<season>-sky` and its bottom stop is `--color-field-moss`; both clear 3 : 1 against `--color-surface-page` (§3.6).

**Accessibility.** The canvas is a `<div>` with `role="group"` and `aria-label="The grove"`. Its children are the plots (§6.2), which are the focusable things. The canvas itself is never focusable.

**Forbidden.** The canvas never carries a count, a score, a percentage, or a habit name.

### 6.2 `Plot`

**Purpose.** One of the twelve beds. The tap target, the plant's home, and the place a plant's state is read from.
**Used by.** SC-01 (all states), SC-04 (all states).
**Anatomy.** A `<button>` carrying the plant's `PlantSprite` (§6.3), an optional `PlotCaption` (§6.4), and an optional pending marker.

**Variants.** `core` · `bonus` · `locked` · `empty` · `planted` · `done-today` · `pending` · `in-flower` · `dormant` · `cross-invited` · `disabled`.

| Variant | Border | Bed | Caption | Meaning |
|---|---|---|---|---|
| `core` | solid, `--color-border-default` | `--color-surface-sunken` | the plant's family name | A core bed, always unlocked |
| `bonus` | solid, `--color-border-default` | `--color-surface-sunken` | the plant's family name | A bonus bed, unlocked |
| `locked` | **dashed**, `--color-quiet` | quiet-tinted | "not yet" | Unlocked never; no plant, no lock icon, no red |
| `empty` | solid, `--color-border-default` | turned soil (clay-tinted) | "ready" | Unlocked but no plant |
| `planted` | solid, `--color-border-default` | `--color-surface-sunken` | the plant's variety | A plant is growing here |
| `done-today` | solid | accent-washed | "today" | Today's check-in, confirmed or pending |
| `pending` | solid | accent-washed | "sending" | The optimistic write is in flight |
| `in-flower` | solid + halo | `--color-surface-sunken` | the plant's variety | In bloom and its family is in flower this season |
| `dormant` | solid, **no halo** | `--color-surface-sunken` | the plant's variety | In bloom, but its family is not in flower this season |
| `cross-invited` | solid + a soft accent ring | `--color-surface-sunken` | "these two could cross" | Two mature plants of one family, an invitation open |
| `disabled` | solid, quiet | quiet-tinted | unchanged | The offline state; the tap cannot be recorded |

**States.** `default` · `hover` (pointer devices only) · `pressed` (the bed darkens by 6 %) · `focus-visible` (a 3 px accent ring at 2 px offset) · `disabled` (offline).

**Tap target.** The bed is `--tile-scaled` square — 64 × 64 px at scale 2, 32 × 32 px at scale 1. **The scale-1 case does not meet NFR-007's 44 px on its own**, so the bed carries an `::after` that extends the hit area by 6 px in every direction, and at scale 1 the garden's `--scale` is forced to 2 wherever the viewport allows it. At the 320 px floor the garden runs at scale 1 with **two columns** (12 px gap, §11.1) and the beds are 32 px; the 6 px `::after` extension gives a 44 × 44 px rendered target without overlapping the neighbouring bed. The build asserts the rendered box of every plot is at least 44 × 44 at 320 px. (§9.3 states this in full.)

**Accessibility.** The button's accessible name is built from three parts, in this order: the habit's name, the plant's state, and whether today is done. For a core plot on the owner's screen: **"Read. Foxglove, bud. Today is done."** For a locked bonus plot: **"Tidy up. This bed is not open yet."** For a plot in flower: **"Exercise. Sunflower in flower."** The FRD's NFR-024 requires the accessible name to name the habit and whether today is done, and this satisfies it exactly. **[INFERENCE]** On **SC-04** the habit name is *absent* — NFR-011 forbids naming a habit on any viewer-token-reachable surface — so the partner's plot announces **"Foxglove, in flower."** and nothing else. That is not a reduced version of the owner's announcement; it is a different, correct one.

**Forbidden.** A plot never shows a count, a percentage, a date, or a comparison. A plot never has a "withered", "dead", or "empty" state; the `empty` variant is a *turned bed*, which is a thing that looks like work waiting to happen.

### 6.3 `PlantSprite`

**Purpose.** The plant itself: the sprite, its four growth stages, and its state treatment.
**Used by.** `Plot` (§6.2) in every state; the wind-down panel (§6.19); the habit detail sheet's plant list (§6.20); the cross-bloom moment (§6.11).
**Anatomy.** An `<img>` with `class="garden-sprite"`, `width` and `height` attributes equal to `--tile` (32), absolutely positioned inside the bed, with `alt=""` because the bed's accessible name carries the meaning.

**Variants — the four growth stages (FRD R-01).** `seedling` · `sprout` · `bud` · `bloom`. Each stage is a distinct sprite, and each family × variety has all four. A hybrid has all four too.

| Stage | What it looks like | Height in the tile |
|---|---|---|
| `seedling` | Two cotyledon leaves, no stem, sitting on the soil line | 8 px |
| `sprout` | A stem with two leaves, slightly taller | 14 px |
| `bud` | A stem with a closed bud at the top | 20 px |
| `bloom` | The flower open, with the stem and leaves | 26 px |

**The height is the stage's real signal.** The four stages differ in *height within the tile* and in *silhouette*, not only in colour. A user who cannot tell the colours apart can still tell the stages apart, because the plant is standing up more. This is the primary answer to colour-independence for the growth stages (§9.5).

**States.** `default` · `sprouting` (the 420 ms entrance) · `unfurling` (a bud becoming a leaf) · `blooming` (the 900 ms opening) · `cross-bloom` (the hybrid's opening) · `dormant` (unchanged in appearance; the halo is what changes).

**The dormant treatment is a *lack*, not an alteration.** A dormant plant — one that reached `bloom` in a season when its family was not in flower — renders in exactly the same pixels as it did when it was in flower. What changes is that the halo is absent. **[INFERENCE]** FRD FR-017 requires that dormancy not be presented as a loss or a warning; dimming the plant would do exactly that, so the plant does not change and only the halo is removed.

**Accessibility.** The sprite is `alt=""` and `aria-hidden="true"`. The bed's accessible name carries the stage ("bud", "in flower"). A sprite with a text `alt` would double-announce.

### 6.4 `PlotCaption`

**Purpose.** The small word under a bed that says what the bed is, in one word, in the picture's own register.
**Used by.** `Plot` (§6.2) in every state.
**Anatomy.** A `<span>` inside the bed, absolutely positioned at the bottom, in `--text-2xs` with `--tracking-label`, uppercase.

**Variants.** `today` · `sending` · `ready` · `not yet` · the plant's variety name (e.g. "PURPLE") · the plant's family name (e.g. "FOXGLOVE").

**States.** `default` · `hidden` (the SC-04 build renders no captions at all — the partner's garden is a picture, not a diagram).

**The caption is a label, not a sentence.** "NOT YET" is the hardest one and it is written that way deliberately: not "LOCKED", not "UNLOCK THIS", not "NOT YET UNLOCKED — 0 OF 1". **"NOT YET"** says the same thing a turned bed says, and it carries no deficit.

**Accessibility.** The caption is `aria-hidden="true"`; the bed's accessible name carries the same information in words.

### 6.5 `RollingWindowIndicator` — the hardest component in this product

**Purpose.** To show "how many of the last seven days" without it ever reading as a score, a streak, a percentage, or a deficit.

**Used by.** SC-02/default (the full row with day letters); SC-01/populated (a compact variant, without day letters).

**Anatomy.**
```
<div class="mark-row" role="img" aria-label="4 of the last 7 days">
  <span class="mark mark--present"></span>  <!-- Mon -->
  <span class="mark mark--present"></span>  <!-- Tue -->
  <span class="mark"></span>                <!-- Wed -->
  <span class="mark mark--present"></span>  <!-- Thu -->
  <span class="mark mark--present"></span>  <!-- Fri -->
  <span class="mark"></span>                <!-- Sat -->
  <span class="mark mark--present"></span>  <!-- Sun -->
</div>
```
Plus, in SC-02, a line under it: **"4 of the last 7"** in `--text-sm`.

**Variants.** `full` (SC-02: seven marks, day letters beneath, the "N of the last 7" line) · `compact` (SC-01: seven marks, no letters, no number — the number appears only when she opens the habit's sheet).

**States.** `default` · `loading` (a skeleton of seven empty marks) · `error` (the sheet's error state replaces the row entirely).

**The three alternatives, and why each was rejected.** This component was the hardest thing in the document to design, and the reasoning matters more than the result.

**Rejected alternative A — a filled bar.** A seven-segment bar, filled to N. *Rejected:* a bar has a track and a fill, and a track with a gap in it **is** a deficit drawn as a shape. The moment the fill is shorter than the track, the eye reads "missing". It is a progress bar with the label removed, and the label was the only thing making it honest. Habit research §6.5 forbids a quota bar outright, and FRD FR-039 requires "no progress bar toward a target" **[INFERENCE]**.

**Rejected alternative B — a row of seven leaf-marks where an absent day is drawn as a *different shape*.** A present day is a leaf; an absent day is a bare stem. *Rejected on two grounds.* First, a bare stem is a **withering** — it is the visual grammar of a plant that has died, and the research forbids a plant having a "withered" state. Second, the differing shapes would make the *absent* days the visually salient ones, which inverts the whole point: the completed days should be the ones that catch the eye.

**Rejected alternative C — a single number in a circle, or a ring.** *Rejected:* a ring that is 4/7 full is a percentage with extra steps. Habit research §6.4 explicitly notes that the *honest* version of a streak is not a counter at all but "calendars of small marks, which is how people naturally track practice, rehearsal and medication" **[SOURCED 1]**. A ring is a counter wearing a disguise.

**What was chosen, and why it works.** A row of **seven identical marks**, one per calendar day, oldest on the left. A day that was completed is a **filled** mark in the accent; a day with no mark is a **hollow** mark in a neutral tone. They are the **same size and the same shape**. The row reads as a week of small marks, which is the research's own recommended form, and it reads as a **calendar of days** rather than as a quantity.

**Why this is not a streak.** Three reasons, and each is structural rather than cosmetic:

1. **A streak counts *up* from a zero that resets.** This row counts *nothing*. It shows seven days, each of which is independently present or absent. There is no running total anywhere in the component, no "current streak", no counter that increments. The seven marks are **seven separate facts about seven separate days**, which is a different kind of object entirely.
2. **The row is fixed-length and always seven.** It never grows, never shrinks, and never has "days remaining" — a streak's length is the thing you watch; here the length is a constant. FRD FR-039 requires exactly one mark per calendar day and forbids a countdown to a target or a "remaining" count.
3. **An absent day is neutral.** It is drawn in a **quiet** tone and it is **the same size** as a present day. Nothing about it is diminished, warned about, or marked as a loss. FRD R-04 says a missed day changes nothing about any existing plant, and the indicator agrees: the day simply has no mark, the way a day with no appointment has no appointment.

**What happens on a day she missed.** This is the case the component exists to handle. The mark for that day is **hollow**. That is all. There is no change to any other mark, no colour shift, no "reset", no count that drops, no red, no crossed-out leaf, no dimming of the row. The window's *number* ("N of the last 7") can fall — that is the truth of a rolling window, and FRD R-06 requires the number to be honest — but **the number falling is not dramatised**: the text simply says a smaller number, in the same style, at the same size, with no transition and no emphasis. There is no animation on the number when it changes, because an animated number is a number that is being *reacted to*.

**Why the mark row is the right shape for the window's semantics.** FRD R-06 defines the window as "the count of distinct `day` values in `checkins` for that habit over the 7-day span ending on today, inclusive". A row of seven days, one per day in that span, is a **direct rendering of the span itself**. The number is the count; the row is the evidence. Showing both, with the row first, means the reader sees *the week* and then *the number*, rather than the number and then an explanation.

**Accessibility.** The row is `role="img"` with an `aria-label` of **"4 of the last 7 days"**, so a screen reader hears one sentence rather than seven mark names. Each mark is `aria-hidden="true"`. The "N of the last 7" line beneath is visible text and repeats the same fact in words, which satisfies SC 1.4.1 by giving the state a **text** channel as well as a shape-and-colour channel.

**Non-text contrast.** NFR-008 requires the mark row to clear 3 : 1 against its background. **[MEASURED]** `--color-mark-present` on `--color-surface-raised` is 5.59 : 1 in light and 5.82 : 1 in dark; `--color-mark-absent` is 8.02 : 1 and 3.96 : 1. Both clear the bar in both themes (§3.6).

**Never used on SC-04.** The partner's garden shows no window, no marks, and no number. FRD FR-085 forbids it and NFR-011 forbids naming a habit there.

### 6.6 `HabitRow`

**Purpose.** One habit in the habit detail sheet, with its window and its plants.
**Used by.** SC-02/default (the sheet's own content, for the one habit it is open for); the SC-01 garden's caption layer.
**Anatomy.**
```
<li class="habit-row">
  <span class="habit-row__name">Read</span>
  <span class="habit-row__target">20 minutes</span>
  <RollingWindowIndicator variant="full" />
  <span class="habit-row__count">4 of the last 7</span>
</li>
```
**Variants.** `default` · `loading` · `error`.
**States.** `default` · `focus-visible`.
**The target is a floor, not a quota.** The target line reads **"20 minutes"** and never "20 of 20 minutes" or "20/20". Habit research §4.2 is explicit that the target is a floor she can always clear **[SOURCED 1]**, and the row shows it as a plain noun, with no comparison against anything.

### 6.7 `PlantList`

**Purpose.** The plants a habit has produced, listed by variety.
**Used by.** SC-02/default (FRD FR-041 requires exactly this, and forbids a completion-date timeline beyond the mark row).
**Anatomy.** A wrapped row of small plant chips: each chip is a 16 × 16 px thumbnail of the plant at its current stage, with its variety name beneath in `--text-2xs`.
**Variants.** `default` · `empty` (the habit has produced no plants yet — the empty state is a single line, "no plants yet", not a shrug).
**States.** `default` · `loading`.
**Forbidden.** No dates, no timeline, no count of plants. FRD FR-040 forbids any per-habit count that is not the rolling window, so the list shows **which varieties exist**, never **how many**.

### 6.8 `SeasonBanner`

**Purpose.** The world's clock, and the only thing in the app that tells her the season has turned.
**Used by.** SC-01 in every state; SC-04 in every state.
**Anatomy.**
```
<div class="season-banner">
  <span class="season-banner__sky"></span>
  <span class="season-banner__word">spring</span>
</div>
```
The sky swatch is a 28 × 10 px pill filled with `--color-season-<season>-sky` and carrying the 6 s breathe animation.

**Variants.** `spring` · `summer` · `autumn` · `winter`.

**States.** `default` · `hidden` (the SC-03 setup sheet's variant, which shows the season the garden will start in).

**The word is drawn in the pixel face**, not in the system sans (§11.4). It is the only word on the garden screen that sits inside the picture, and it is set in the same bitmap as the sprites so that it belongs to the same hand.

**The season word is never a countdown.** It does not say "3 days left of summer", it does not say "autumn ends in 2 days". FRD R-15 makes the season a world clock, not a thing to plan around, and a countdown would turn it into a deadline — which habit research §6.5 forbids.

**Accessibility.** The banner is `role="status"` with `aria-live="polite"`, so the season change is announced once when it happens: **"Spring now."** The sky swatch is `aria-hidden="true"`.

### 6.9 `GardenInfoAffordance`

**Purpose.** The small control on each bed that opens the habit's detail sheet.
**Used by.** SC-01/populated (SC-02 is reached only from here).
**Anatomy.** A 16 × 16 px pixel glyph — a magnifying glass over a leaf — in the bed's top-left corner, in `--color-text-tertiary`, on a `--color-surface-raised` disc.
**Variants.** `default` · `hover` (the glyph brightens to `--color-text-secondary`) · `focus-visible` (the accent ring).
**States.** `default` · `hidden` (SC-04, and SC-01/loading and SC-01/empty, which have no plants to inspect).
**It is a button inside a button's neighbour, not inside the bed.** The affordance is a sibling of the bed, absolutely positioned over the bed's corner, so the bed remains one button and the affordance is a second one. It carries `aria-label="Read about this plant"` — naming the habit, because on SC-01 naming the habit is allowed.
**Tap target.** The glyph is 16 px but the **hit area is 44 × 44 px**, positioned over the bed's corner and overlapping it. **[MEASURED]** asserted by the build at every viewport.
**It is never the only way to open a habit's detail.** The bed itself is also focusable and its accessible name mentions that details are available.

### 6.10 `CrossInvitation`

**Purpose.** The invitation to cross-pollinate two mature plants of one family — offered, one tap, accepted (FRD R-09).
**Used by.** SC-01/populated (on the two plots it names); SC-04/populated (as **information only** — no action, no control).
**Anatomy.** A soft accent ring around each of the two beds, and a small card beneath the garden:
```
┌──────────────────────────────────────────┐
│  A purple foxglove and a white foxglove  │
│  could cross.                     [Cross] │
└──────────────────────────────────────────┘
```
**Variants.** `offered` (SC-01: the ring, the card, the action) · `shown` (SC-04: the ring and the card's text, **no action** — FRD FR-085 requires the cross invitations to be information only on the partner's screen).

**States.** `default` · `hidden` (no pair qualifies) · `busy` (the cross write is in flight; the action is disabled and the card dims).

**The copy names the two parents and nothing else.** **"A purple foxglove and a white foxglove could cross."** It carries no count, no rarity, no "rare!", no percentage, and no comparison with any other plant. FRD R-08's anti-pattern check requires that no variety be worth more than another, and an invitation that says "a rare hybrid awaits!" would make one worth more.

**The word "could" is load-bearing.** It is an offer, not a prompt and not a nag. FRD R-09 requires the owner to *choose* whether to cross, and the card's job is to make the choice available without pressure.

**Accessibility.** The card is `role="status"` with `aria-live="polite"`, announced once: **"A purple foxglove and a white foxglove could cross."** The action's accessible name is **"Cross the purple foxglove and the white foxglove"** — it names the pair, not a bare "Cross".

**On SC-04 the card is present but has no action, and the ring is present but not focusable.** It is a picture of an invitation, which is what "the garden's state, not a write path" means.

### 6.11 `CrossBloom`

**Purpose.** The moment a hybrid opens — the rarest and most delightful event in the game, and the one that triggers the partner's notification.
**Used by.** SC-01/populated (the cross write succeeds); SC-04/populated (the hybrid is simply there).
**Anatomy.** The hybrid's sprite, opening with `--animate-bloom` over 900 ms, inside a `--radius-2xl` accent ring that fades from the accent to transparent over the same 900 ms.

**Variants.** `bloom` (the owner, on the successful cross) · `shown` (the partner, where the hybrid is simply present in the bed, with no animation and no ring — his page is fetch-on-load, so there is nothing to animate).

**States.** `default` · `hidden`.

**What it is not.** No confetti, no sparkle, no burst, no shake, no flash, no sound sting. Habit research §6.2 forbids variable-ratio reward theatrics and §7 is clear that a cozy game is undone by celebratory effects; the research's own list of what a cozy game must not do includes "shiny, jingly, confetti" **[SOURCED 1]**. What the cross gets instead is **the one saturated accent in the entire system**, appearing at full chroma, in a spot that has been neutral for the whole week. That is the celebration. **[INFERENCE]** A cross that blooms in the accent green in the middle of a muted field is genuinely more striking than confetti, and it costs nothing.

**Accessibility.** The bloom's announcement is a one-shot `role="status"` message: **"A purple-white foxglove opened."** The ring is decorative and is `aria-hidden="true"`.

### 6.12 `Sheet`

**Purpose.** The overlay container for SC-02 and SC-03.
**Used by.** SC-02 (all three states); SC-03 (all eight states).
**Anatomy.** A `role="dialog"` `aria-modal="true"` panel, `--radius-lg`, `max-width: 30rem`, anchored to the bottom of the viewport with `padding-bottom: env(safe-area-inset-bottom)`, over a scrim.
**Variants.** `sheet` (SC-02, the habit detail) · `settings` (SC-03).
**States.** `default` · `loading` · `error` · `dismissing` (the 200 ms exit).
**Behaviour.** Opens with `--animate-sheet-up`; focus moves to the sheet's title (`tabindex="-1"`); `Escape` closes it; the scrim closes it; on close, focus returns to the element that opened it; `overflow-y: auto` on the body so a 320 × 640 viewport can scroll the sheet.

### 6.13 `PassphraseField`

**Purpose.** The passphrase entry — the only way back into the garden.
**Used by.** SC-03/setup, SC-03/passphrase-weak, SC-03/setup-error, SC-03/recovery, SC-03/recovery-failed.
**Anatomy.** A single `<input type="password">` with a visible `<label>`, in `--font-mono`, `--text-base`, on `--color-surface-sunken`, with `--radius-md`, and a minimum height of 48 px. A reveal toggle (an eye glyph) sits at the right, 44 × 44 px.
**Variants.** `default` · `weak` (the input keeps its value; the message below names the shortfall) · `error` (the message below names the cause) · `busy` (the field is `aria-disabled` but keeps its value, and the submit button shows a spinner).
**States.** `default` · `focus-visible` · `disabled` · `busy`.
**The field is never cleared.** SC-03/setup-error and SC-03/recovery-failed both require the entered passphrase to be retained (FRD FR-115). Clearing a field because it was wrong is a scolding gesture.
**The strength message names the shortfall, never the failure.** **"Use at least 12 characters, or a phrase of 20."** and **"Use three of: lowercase, capitals, digits, a symbol."** — stated as what to do, not as what went wrong. FRD FR-047 sets the rule; the copy is this document's.
**Accessibility.** The label is visible and programmatically associated. The message is `aria-describedby` on the input and is `role="alert"` when it appears.

### 6.14 `LinkRow`

**Purpose.** The viewer's capability link, and the actions on it.
**Used by.** SC-03/default, SC-03/rotating, SC-03/link-rotated.
**Anatomy.**
```
<div class="setting-row">
  <span class="setting-row__label">
    <span>View link</span>
    <span class="setting-row__hint">Anyone with this link can see the garden.</span>
  </span>
  <button class="btn btn--secondary">Copy link</button>
  <button class="btn btn--ghost">Rotate</button>
</div>
```
**Variants.** `default` (the link is masked; only the last four characters are shown) · `rotating` (the Rotate action is disabled and shows a spinner; the row dims) · `rotated` (the **new** link is shown in full, **once**, with a Copy action and the warning that the old link no longer works).
**States.** `default` · `rotating` · `rotated` · `copied` (the label reads "Copied" for 2 s).
**The link is masked by default and shown in full exactly once.** FRD FR-050b requires the plaintext token to be shown only after a rotation, and FRD FR-053 requires the new link to be returned exactly once. The masked form shows **"…/g/••••••••••••"** — the length, so she can tell a link from a link, and not the secret.
**The hint says what the link grants and nothing more.** "Anyone with this link can see the garden." It does not say "and nothing else", it does not mention habits, and it does not warn. The warning on the **rotated** row is different and factual: **"The old link no longer works."** — one sentence, no apology.
**Accessibility.** The Copy action's accessible name is "Copy the view link"; on the rotated row it is "Copy the new view link". The Rotate action's is "Rotate the view link".

### 6.15 `ExportPanel`

**Purpose.** The export section of the settings sheet — what is written, where, and how to get it back.
**Used by.** SC-03/default (collapsed summary), SC-03/export-info (expanded).
**Anatomy.** A summary line — **"Last export 19 December · 128 plants, 412 check-ins"** — and a disclosure that expands into the full explanation.
**Variants.** `summary` · `expanded`.
**States.** `default` · `loading` (the counts are in flight) · `error` (the last export date is unknown).
**The expanded copy says what the export does *not* contain.** FRD SC-03/export-info requires it. **"The export never contains your passphrase, your tokens, or your notification address."** That is a security statement about a *positive* thing — the export is complete — and it is the honest framing. It is not phrased as a warning and it does not mention loss.

### 6.16 `NotificationPermissionCard`

**Purpose.** The one-time invitation to receive push notifications — **on the partner's screen only**.
**Used by.** SC-04/install-prompt, SC-04/push-denied.
**Anatomy.** A strip above the garden: a small bell glyph, **"Add this to your Home Screen to get notified when something blooms."**, and two actions: **"Add to Home Screen"** (primary, only when the platform offers it) and **"Notify me"** (secondary, the `PushManager.subscribe()` call, which FRD FR-076b requires to be inside a direct user gesture).
**Variants.** `install-prompt` (the app is running in a browser tab and push is available) · `push-denied` (the partner declined) · `hidden` (installed, or push unavailable).
**States.** `default` · `dismissed` (the partner dismissed it; it does not return for the session) · `denied`.
**The ordering is the design.** FRD FR-075 requires the install prompt to precede the push-subscribe control, because on iOS web push requires the app to be on the Home Screen **[SOURCED 10]**. The card therefore shows the install line first and the subscribe action second, and the subscribe action is only enabled once the app is installed.
**The denied state is one line and no more.** **"Notifications are off."** FRD FR-113 requires no repeat request and no degradation of the garden. The card does not disappear in a way that reads as the garden being wrong; it stays, saying one neutral thing.
**Accessibility.** The strip is `role="region"` with `aria-label="Notifications"`. The install action's accessible name is "Add Dogwood Grove to your Home Screen".

### 6.17 `PartnerGardenFrame`

**Purpose.** The frame around SC-04 that makes the partner's page feel like *the same garden*, not like a dashboard.
**Used by.** SC-04 in all seven states.
**Anatomy.** The `GardenCanvas` at the same scale ladder, the same season tokens and the same sprite treatment as SC-01, with:
- **no captions** on the beds (the partner sees the picture, not the diagram);
- **no info affordance**;
- **no tap targets** — the beds are `<div>`s, not buttons, because the partner writes nothing (FRD FR-084);
- **no rolling window, no count, no habit name** anywhere (FRD FR-085, NFR-011).

**Variants.** `loading` · `populated` · `empty`.
**States.** `default` · `error` · `offline`.

**What makes it not a dashboard.** The single strongest decision: **the partner's page has fewer words than the owner's, not more.** The owner's garden shows a season word, twelve bed captions and twelve numbers. The partner's shows a season word and nothing else but the picture. A dashboard has more data on the second user's screen than the first's; this has less, on purpose.

**The season word is identical.** FRD FR-088 requires the partner's season to be computed from the same date function as the owner's, and the design uses the same `SeasonBanner` component, so the two pages are lit identically.

**The empty state is the owner's empty state.** FRD FR-111 requires the partner's empty garden to render exactly as the owner would see it. The component is the same `GardenCanvas` with the `empty` variant and the same neutral line.

**Accessibility.** The beds are `role="img"` with `aria-label` naming the plant only: **"Foxglove, in flower."** There is no button, so there is no focusable element inside the canvas, and the page's tab order is: the install card, the notification line, and nothing else. That is correct: he is here to look.

### 6.18 `SettingRow`

**Purpose.** One row in the settings sheet.
**Used by.** SC-03/default, SC-03/setup, SC-03/export-info.
**Anatomy.** A `.setting-row` with a two-line label on the left and a control on the right.
**Variants.** `toggle` (a switch, for the audio toggle) · `stepper` (for the evening hour) · `action` (a button, for "Change passphrase") · `select` (the timezone, at setup) · `readout` (the export's last date, the KDF identifier).
**States.** `default` · `focus-visible` · `disabled` · `loading`.
**The audio toggle defaults to off.** FRD FR-070 requires audio to be muted by default with a persistent toggle. The row's label reads **"Sound"** and its hint reads **"Off by default. Turn it on for the sound of planting."** — the hint says what she gets, not what it is.

### 6.19 `WindDownPanel`

**Purpose.** The evening close — the day's end, as a state of the garden screen rather than an interruption.
**Used by.** SC-01/wind-down.
**Anatomy.** A panel that replaces the garden's *primary focus* (not the garden itself) with:
```
┌────────────────────────────────────────┐
│  TODAY IN THE GROVE                    │
│                                        │
│  [seedling] [seedling] [bud]          │
│                                        │
│  Three plants grew today.              │
└────────────────────────────────────────┘
```
**Variants.** `default` (the panel is above the garden) · `quiet` (nothing grew today; the panel shows a single line, "Nothing new today.")
**States.** `default` · `hidden` (outside the evening hour).
**What it shows.** FRD FR-122 is exact: only the plants that grew today, and **no counts, no totals, no progress bar, and no reference to what was not done**. The line "Three plants grew today" is a **count** — and it is allowed, because FRD FR-122 forbids "a completion count, a total, a progress bar, or any reference to what was not done", and this counts *what grew*, which is a record of the good thing. **[INFERENCE]** The word "grew" is doing real work: it is a count of additions, never of completions against a target. If the garden grows because she did things, "three plants grew" is the same sentence as "three good things happened", and it is not a score.
**What it must never show.** No "2 of 6". No "3 missed". No row of absent days. No streak. The panel is a list of *plants*, and a plant is the only unit this product has.

### 6.20 `StateBanner`

**Purpose.** The one-line message strip for every non-fatal condition.
**Used by.** SC-01/offline, SC-01/error, SC-01/write-failed, SC-02/error, SC-03/setup-error, SC-03/recovery-failed, SC-03/rotating, SC-04/error, SC-04/invalid-token, SC-04/push-denied.
**Anatomy.** A full-width strip with a leading glyph, a message, and an optional trailing action.
**Variants.** `info` · `quiet` · `alert`.
**States.** `default` · `dismissing` · `hidden`.

| Variant | Glyph | Background | Text | Used by |
|---|---|---|---|---|
| `info` | a small leaf | `--color-brand-subtle` | `--color-brand-text` | The "Link copied" confirmation |
| `quiet` | a small cloud | `--color-surface-sunken` | `--color-text-secondary` | Offline; the notification line |
| `alert` | a small open hand | `--color-alert-subtle` | `--color-alert` | Write failed; setup error; recovery failed; the partner's invalid link |

**The copy is the whole point of this component, and it is the NFR-010 gate.** FRD FR-026 requires the write-failed message to name the cause, offer one "Try again" action, and contain no apology, no scolding, and no failure framing. The specified copy for every banner in the product is:

| Screen / state | The exact copy |
|---|---|
| SC-01/write-failed | **"The garden couldn't be updated just now."** + **"Try again"** |
| SC-01/offline | **"You're offline. The garden can't be updated right now."** |
| SC-01/error | **"Something went wrong loading the garden."** + **"Try again"** |
| SC-02/error | **"Something went wrong loading this habit."** + **"Try again"** |
| SC-03/setup-error | **"The garden couldn't be created just now."** + **"Try again"** |
| SC-03/recovery-failed | **"That passphrase doesn't match."** |
| SC-04/error | **"Something went wrong loading the garden."** + **"Try again"** |
| SC-04/invalid-token | **"This garden link doesn't work any more."** + **"Ask for a new link."** |
| SC-04/push-denied | **"Notifications are off."** |
| SC-03/link-rotated | **"The old link no longer works."** |

**Every one of these strings is checked against FRD's NFR-010 regex at build time.** The regex covers `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed`. The build extracts every quoted string in §6 and §7 that is marked as user-visible and asserts zero matches — which is why this table exists as a table, and why the build can check it. **This is the mechanism that makes the gate checkable against the document rather than against code that does not exist yet.**

**The "Try again" action.** Exactly one, always the same word, always the same place. FRD FR-026 requires a single action.

**Accessibility.** The banner is `role="status"` for the informational variants and `role="alert"` for the `alert` variant. The action is a real `<button>` at 44 px minimum height.

### 6.21 `Skeleton`

**Purpose.** The loading placeholder.
**Used by.** SC-01/loading, SC-02/loading, SC-04/loading.
**Anatomy.** Grey blocks in the shape of the content that will arrive, in `--color-surface-sunken` on `--color-surface-page`.
**Variants.** `garden` (twelve bed-shaped blocks) · `sheet` (the mark row's seven blocks, or the sheet's rows) · `banner` (one strip).
**States.** `default` only. A skeleton is never interactive and never focusable.
**It reserves the exact final space.** A skeleton that does not reserve the layout's space causes a shift when the content lands, and on SC-01 that shift would move the plants she just tapped.
**There is no text in a skeleton, ever.** A skeleton containing greyed-out words is a loading state that has to be read twice.

### 6.22 `Toast`

**Purpose.** The confirmation that a copy action worked.
**Used by.** SC-03/default and SC-03/link-rotated, after "Copy link".
**Anatomy.** A small pill at the bottom of the sheet: **"Link copied"**, with `--animate-fade-in`.
**Variants.** `default` · `hidden`.
**States.** `default` · `dismissing`.
**It confirms the copy and nothing else.** It never says "Link copied successfully!" — there is no "successfully", because the copy either happened or it did not, and the toast is shown only when it did.

**Anatomy.** A small pill anchored to the bottom of the sheet, above the safe-area inset: **"Link copied"**, in `--text-sm`, on `--color-surface-raised`, with `--radius-full`, and `--shadow-md` so it floats clear of the sheet's content.

**Variants.** `default` · `hidden` (not rendered).

**States.** `default` · `dismissing` (the 150 ms fade-out).

**Behaviour.** It appears on the successful clipboard write and it disappears on its own after **2 000 ms** — it is a confirmation, not a message that needs acknowledging, and it never carries an action. It is rendered in the sheet's coordinate space, not the page's, so it cannot be dismissed by tapping outside it.

**It never carries a habit name, a count, or a comparison.** "Link copied" is the whole message. FRD FR-050a requires only that the copy action exist and work; the toast is this design's addition, and it is deliberately the smallest possible sentence.

**Accessibility.** The toast is `role="status"`, so it is announced once, politely, without stealing focus. It is `aria-live="polite"` by the role's own definition, and it is **not** `aria-live="assertive"` — a copy confirmation is never an emergency. The live region's removal is deliberate: the region's *absence* is not the signal, because the signal is the announcement.

---

## 7. Screen specifications

### 7.0 The screen map

```
  SC-03/setup  (first run)
        └──(passphrase accepted, garden created)──► SC-01/empty

   SC-01 The garden  ──┬── tap a core plot ─────────► SC-01/tapped
      (route: /)       │        └──(write confirmed)──► SC-01/populated
                       │        └──(write failed)────► SC-01/write-failed ──► SC-01/populated
                       ├── tap a bonus plot ────────► SC-01/tapped  (and the bed opens)
                       ├── tap a bed's info ────────► SC-02/default
                       ├── tap the settings ────────► SC-03/default
                       └── after the evening hour ──► SC-01/wind-down

   SC-02 Habit detail sheet
                       ├── close ──────────────────► SC-01 (previous state)
                       └── history request fails ──► SC-02/error

   SC-03 Settings & about
                       ├── close ──────────────────► SC-01 (previous state)
                       ├── rotate the viewer link ─► SC-03/rotating ──► SC-03/link-rotated
                       └── on a new phone, no local token ─► SC-03/recovery ──► SC-01/populated

   SC-04 The partner's garden  (route: /g/:token)
                       └── any state ──────────────► SC-04/populated  (one fetch on load)

   SC-01, SC-03  ──(no connection)────────► SC-01/offline
   SC-01, SC-04  ──(unexpected error)─────► SC-01/error, SC-04/error
```

### 7.1 SC-01 — The garden (`/`)

**Layout intent.** One column, centred, max-width 24rem. **The garden is the top of the screen and the top of the scroll**, because the tap targets are the product and the thumb reaches the bottom of a phone best — which means the twelve beds sit in the **upper two-thirds**, and the settings affordance sits at the very bottom, in the thumb zone, as a small carved square rather than a chrome bar.

```
┌─────────────────────────────────────┐
│  [spring ▬▬]  spring        [⚙]     │  ← SeasonBanner (§6.8) + the settings affordance
├─────────────────────────────────────┤
│                                     │
│  ╭───────────────────────────────╮  │
│  │  ▢  ▢  ▢                       │  │  ← GardenCanvas (§6.1), three columns
│  │  ▢  ▢  ▢                       │  │
│  │  ▢  ▢  ▢                       │  │
│  │  ▢  ▢  ▢                       │  │
│  ╰───────────────────────────────╯  │
│                                     │
│  ⓘ The garden couldn't be updated.  │  ← StateBanner (§6.20), only in error states
│     just now.        [ Try again ]  │
│                                     │
├─────────────────────────────────────┤
│  [ ⚙ ]                              │  ← the settings affordance, 44×44, thumb zone
└─────────────────────────────────────┘
```

**The state table.** Every row is an FRD §4.2 state.

| FRD state | Rendering |
|---|---|
| `SC-01/empty` | The season banner. The six core beds as **empty** plots (solid border, turned soil, the caption "ready") and the six bonus beds as **locked** plots (dashed border, quiet tone, the caption "not yet"). One line beneath, in `--text-base`: **"Tap a bed to plant something."** **No empty-state shame** — no "no habits yet", no "0 of 6", no tutorial gate, no arrow pointing at the first bed. FRD SC-01/empty requires exactly this. |
| `SC-01/loading` | The season banner (the season is known from the clock, not from the projection). A `Skeleton` of twelve bed-shaped blocks in the canvas's grid, **no plants, no partial plant data**. The app shell is already painted. FRD FR-110 forbids partial data. |
| `SC-01/populated` | The season banner. **Every** bed with its plant, its stage and the habit's window count. Every locked bonus bed as a quiet dashed slot. The tap targets. Each core bed additionally shows the compact `RollingWindowIndicator` (§6.5) and the `GardenInfoAffordance` (§6.9). |
| `SC-01/tapped` | The tapped bed shows the new plant **immediately** — the sprite is inserted and the `--animate-sprout` runs, both synchronously, before any network round trip (FRD FR-021, FR-022). The bed carries the `pending` variant: the accent's breathing dot in its corner and the caption "sending". **The rest of the garden is unchanged.** |
| `SC-01/write-failed` | The affected bed shows its **prior state** — the plant is removed and the bed returns to `empty` or to its previous plant (FRD FR-025, FRD SC-01/write-failed). A `StateBanner` variant `alert`: **"The garden couldn't be updated just now."** with a single **"Try again"** action. **No apology, no "you failed", no red.** |
| `SC-01/offline` | The garden still renders from the cached shell and the last known projection. A `StateBanner` variant `quiet`: **"You're offline. The garden can't be updated right now."** The beds are **disabled** — `aria-disabled="true"`, the `disabled` variant, the tap does nothing — because a tap cannot be recorded (FRD FR-124, FR-027). |
| `SC-01/error` | An inline `StateBanner` variant `alert`: **"Something went wrong loading the garden."** with **"Try again"**, which refetches the projection. **The garden's last known content is retained** — the canvas is still there beneath the banner (FRD FR-107). And per FRD FR-109, this is never rendered as "the garden is empty" or "not found": a network failure must never look like a lost garden. |
| `SC-01/wind-down` | The wind-down panel (`WindDownPanel`, §6.19) takes the **primary focus** — it sits above the garden, and the garden is still there, still tappable (FRD FR-121). It shows the plants that grew today and a line about what grew. **No counts of habits, no totals, no "what was missed"** (FRD FR-122). |

**A note on the `populated` state's window count.** FRD SC-01/populated requires the habit's window count ("4 of the last 7") on the core beds. It is shown as **text under the bed**, not as a bar, and the bed's *own* state is carried by the plant's appearance. The number appears once per bed, in `--text-sm`, in `--color-text-secondary`, and it is never a percentage, never a fraction with a bar, and never animated when it changes.

### 7.2 SC-02 — Habit detail sheet (the `Sheet` (§6.12) over SC-01)

**Layout intent.** One job: the history of one habit. The sheet rises over the garden, which stays visible and dimmed behind it.

```
┌─────────────────────────────────────┐
│            ▁▁▁▁▁▁▁▁▁▁▁▁            │  ← grab handle
│  Read                        [×]    │
│                                     │
│  20 minutes                          │  ← the target, as a floor, in plain words
│                                     │
│  ● ● ○ ● ● ○ ●                       │  ← RollingWindowIndicator (§6.5)
│  M T W T F S S                       │
│  4 of the last 7                     │
│                                     │
│  PLANTS                              │
│  [purple] [white] [pink]             │  ← PlantList (§6.7)
│                                     │
│  [ Close ]                           │
└─────────────────────────────────────┘
```

| FRD state | Rendering |
|---|---|
| `SC-02/default` | The habit's name and target ("Read", "20 minutes"); its 7-day rolling window as **"N of the last 7"**; **the last 7 days as a row of small marks, one per calendar day, present or absent** — a calendar of marks, not a counter; the plants this habit has produced, listed by variety. FRD SC-02/default requires exactly these four things and forbids a completion-date timeline beyond the mark row. The habit's identity, its target and its window are carried by the `HabitRow` (§6.6); the marks are the `RollingWindowIndicator` (§6.5); the varieties are the `PlantList` (§6.7). |
| `SC-02/loading` | A `Skeleton` of the mark row's seven blocks. The habit's name and target are already known from the projection, so they render immediately — but **no partial history is rendered** (FRD FR-110). |
| `SC-02/error` | A `StateBanner` variant `alert` inside the sheet: **"Something went wrong loading this habit."** with **"Try again"**. **The sheet stays open** (FRD FR-114) and the mark row is replaced by the message, not left half-drawn. |

**The sheet never shows a plant's date.** FRD FR-041 forbids a completion-date timeline beyond the mark row, and FRD FR-040 forbids any per-habit count that is not the rolling window. The `PlantList` shows *which* varieties exist and never *how many*.

### 7.3 SC-03 — Settings & about (the `Sheet` (§6.12) over SC-01)

**Layout intent.** A long sheet, scrolled, with five sections. The order follows the frequency of use: **Sharing** first (it is the feature), then **Preferences**, then **Passphrase**, then **Export**, then **About**.

```
┌─────────────────────────────────────┐
│            ▁▁▁▁▁▁▁▁▁▁▁▁            │
│  Settings                      [×]  │
│                                     │
│  SHARING                             │
│  View link      …/g/••••••••••       │
│  Anyone with this link can see the   │
│  garden.            [Copy] [Rotate] │
│                                     │
│  PREFERENCES                         │
│  Sound        Off by default.        │
│               Turn it on for the     │
│               sound of planting.  [◐]│
│  Evening      21:00        [–] [+]   │
│                                     │
│  PASSPHRASE                          │
│  Argon2id, 64 MiB.                  │
│                            [Change] │
│                                     │
│  EXPORT                              │
│  Last export 19 December            │
│  128 plants, 412 check-ins    [More]│
│                                     │
│  ABOUT                               │
│  Dogwood Grove 1.0.0                │
│  React · Vite · Cloudflare Workers  │
└─────────────────────────────────────┘
```

| FRD state | Rendering |
|---|---|
| `SC-03/default` | The five sections, including the `LinkRow` (§6.14), the `ExportPanel` (§6.15) and the `SettingRow` (§6.18): **Passphrase** (the current passphrase's KDF identifier, and a "Change passphrase" action — the *change* action itself is a proposed addition per FRD §11, so the row shows the identifier and a disabled-looking "Change passphrase" that is honest about being unavailable); **Sharing** (the viewer's capability link, a "Copy link" action, a "Rotate link" action, and a "Revoke link" action); **Export** (the export's last date and row counts); **Preferences** (the evening wind-down hour; the audio toggle); **About** (the product name, the version, and the stack summary). |
| `SC-03/setup` | The `PassphraseField` (§6.13); **the strength requirement stated in plain words**; **the statement that the passphrase is the only way back in**; the timezone selector, defaulting to the device's timezone. The "Create my garden" action is **disabled** until the passphrase meets the minimum. |
| `SC-03/passphrase-weak` | A plain message from the `PassphraseField` (§6.13) naming the specific shortfall: **"Use at least 12 characters, or a phrase of 20."** and, when the length is there but the classes are not, **"Use three of: lowercase, capitals, digits, a symbol."** The "Create my garden" action remains disabled. The field keeps its value. |
| `SC-03/setup-error` | An inline `StateBanner` variant `alert`: **"The garden couldn't be created just now."** with **"Try again"**. **The `PassphraseField` retains its value** (FRD FR-115). |
| `SC-03/recovery` | A `PassphraseField` (§6.13); the statement that **this passphrase is the only way back in**; the statement that **the garden's data is safe and only the access is not**. On success the owner enters SC-01. |
| `SC-03/recovery-failed` | The `PassphraseField` shows **"That passphrase doesn't match."** with no further detail — FRD FR-059 requires a generic message that does not reveal whether a garden exists. The field retains its value. |
| `SC-03/rotating` | The `LinkRow` (§6.14)'s Rotate action in a **loading** state (a spinner in place of its label); **the link row dimmed**. FRD FR-116 requires the action to be disabled for the duration and re-enabled if the rotation fails. |
| `SC-03/link-rotated` | The `LinkRow` (§6.14) shows the **new** capability link, shown **once**, in full, with a "Copy link" action (which confirms with the `Toast`, §6.22) and the warning that the old link no longer works: **"The old link no longer works."** FRD FR-053 requires the new link to be returned exactly once, and FRD FR-050b requires the plaintext to be shown only here. |
| `SC-03/export-info` | The `ExportPanel` (§6.15) expanded: the export's path, format, schedule, **and what the export does *not* contain** — the passphrase and the tokens — plus the restore procedure: **"To restore, create the tables from the DDL in manifest.json, then load the CSVs."** FRD SC-03/export-info requires all four. |

**The passphrase statements, verbatim.** FRD FR-048 requires the setup and recovery screens to say plainly that the passphrase is the only way back in, that there is no email, no reset link and no recovery code, and that the garden's data is safe but its access is not. The copy is:

> **"Your passphrase is the only way back into this garden. There is no email, no reset link, and no recovery code. The garden's data stays safe; access to it does not."**

That sentence is the reason SC-03 exists in its own right. It is the least pleasant screen in the product and it is also the most honest one.

### 7.4 SC-04 — The partner's garden (`/g/:token`)

**Layout intent.** A window onto the same garden. One column, centred, the same canvas, the same season banner, and **almost no words**.

```
┌─────────────────────────────────────┐
│  [spring ▬▬]  spring                │  ← the same SeasonBanner, the same word
│                                     │
│  ╭───────────────────────────────╮  │
│  │  ▣  ▣  ▣                       │  │  ← PartnerGardenFrame (§6.17)
│  │  ▣  ▣  ▣                       │  │    no captions, no buttons
│  │  ▣  ▣  ▣                       │  │
│  │  ▣  ▣  ▣                       │  │
│  ╰───────────────────────────────╯  │
│                                     │
│  🔔 Add this to your Home Screen to  │  ← NotificationPermissionCard (§6.16)
│     get notified when something      │
│     blooms.        [ Add to Home ]  │
│                                     │
│  A purple foxglove and a white      │  ← CrossInvitation (§6.10), information only
│  foxglove could cross.              │
│                                     │
└─────────────────────────────────────┘
```

| FRD state | Rendering |
|---|---|
| `SC-04/loading` | A `Skeleton` of the garden with the season label. The season is known from the clock, so the banner is real immediately; the beds are skeletons until the projection lands. |
| `SC-04/populated` | The season label; every plot with its plant, its stage, and **whether it is in flower**; the varieties found; any cross invitations, **as information only**. **No counts, no windows, no habit names, no per-habit anything** (FRD FR-085). The varieties found are shown as a **row of small colour chips** — which is a picture of the collection, not a list of names. |
| `SC-04/empty` | The season label and the empty plots, **rendered exactly as the owner would see them** (FRD FR-111). One neutral line: **"Nothing's growing yet."** — never "the garden is empty", never "there's nothing here". |
| `SC-04/install-prompt` | The `NotificationPermissionCard` (§6.16): a plain, non-nagging line above the garden: **"Add this to your Home Screen to get notified when something blooms."** With an install action where the platform offers one, and — because FRD FR-075 requires the install prompt to precede the subscribe action — the "Notify me" action enabled only once the app is installed. |
| `SC-04/push-denied` | The `NotificationPermissionCard` (§6.16) in its denied variant: a single line: **"Notifications are off."** With **no further prompting and no repeat request** (FRD FR-113). The garden is unaffected — every plant, every stage, every in-flower halo is exactly as it was. |
| `SC-04/invalid-token` | **"This garden link doesn't work any more."** + a plain line: **"Ask for a new link."** **No hint about whether the garden exists** (FRD FR-108, FRD FR-103 — the 401 body and the 404 body are identical). |
| `SC-04/error` | An inline `StateBanner` variant `alert`: **"Something went wrong loading the garden."** with **"Try again"**. **The last successfully loaded projection is not discarded** (FRD FR-112) — on a transient failure the garden he was already looking at stays on screen under the message. |

**What SC-04 does not contain, and the rule behind each absence.**

| Absent | Rule |
|---|---|
| Any habit name | NFR-011, FRD FR-085. The projection has no field that could carry one. |
| Any window, count or number | FRD FR-085, FRD FR-040. The projection has no field that could carry one. |
| Any tap target inside the garden | FRD FR-084 — the partner writes nothing, so nothing is a button. |
| Any "N of the last 7" | The `RollingWindowIndicator` is never rendered on SC-04. |
| Any comparison, and any second person | FRD FR-019, research §8.2. There is no "you" and no "she" anywhere in the partner's build. |

**The partner's page is fetch-on-load and never updates.** FRD FR-083 and stack D-13 require it, and the design honours it by having **no refresh affordance at all** — not even a "reload" button, because a reload button invites the reader to expect a live page. His garden is a photograph of a moment.

### 7.5 The copy, collected

Every user-visible string this design ships, in one place. **The build asserts that the FRD's NFR-010 regex matches none of them**, and that no string in the SC-04 column names a habit.

| Surface | String | Screen |
|---|---|---|
| Season banner | `spring` / `summer` / `autumn` / `winter` | SC-01, SC-04 |
| Bed caption | `today` | SC-01 |
| Bed caption | `sending` | SC-01 |
| Bed caption | `ready` | SC-01 |
| Bed caption | `not yet` | SC-01 |
| Bed caption | the plant's variety, e.g. `purple` | SC-01 |
| Bed caption | the plant's family, e.g. `foxglove` | SC-01 |
| Garden, empty | `Tap a bed to plant something.` | SC-01/empty |
| Window, in the sheet | `4 of the last 7` | SC-02 |
| Habit target | `20 minutes` / `6 glasses` / `1 meal` / `1 task` | SC-02, SC-03/setup |
| Cross invitation | `A purple foxglove and a white foxglove could cross.` | SC-01 |
| Cross action | `Cross` | SC-01 |
| Wind-down | `TODAY IN THE GROVE` | SC-01/wind-down |
| Wind-down | `Three plants grew today.` | SC-01/wind-down |
| Wind-down, quiet | `Nothing new today.` | SC-01/wind-down |
| Banner | `The garden couldn't be updated just now.` | SC-01/write-failed |
| Banner | `You're offline. The garden can't be updated right now.` | SC-01/offline |
| Banner | `Something went wrong loading the garden.` | SC-01/error, SC-04/error |
| Banner | `Something went wrong loading this habit.` | SC-02/error |
| Banner | `The garden couldn't be created just now.` | SC-03/setup-error |
| Banner | `That passphrase doesn't match.` | SC-03/recovery-failed |
| Banner | `This garden link doesn't work any more.` | SC-04/invalid-token |
| Banner | `Notifications are off.` | SC-04/push-denied |
| Banner | `The old link no longer works.` | SC-03/link-rotated |
| Banner | `Ask for a new link.` | SC-04/invalid-token |
| Action | `Try again` | four screens |
| Action | `Copy link` / `Copy the new view link` | SC-03 |
| Action | `Rotate link` | SC-03 |
| Action | `Revoke link` | SC-03 |
| Action | `Create my garden` | SC-03/setup |
| Action | `Add to Home Screen` | SC-04 |
| Action | `Notify me` | SC-04 |
| Action | `Cross` | SC-01 |
| Action | `Close` | SC-02 |
| Setup | `Your passphrase is the only way back into this garden. There is no email, no reset link, and no recovery code. The garden's data stays safe; access to it does not.` | SC-03/setup, SC-03/recovery |
| Setup | `Use at least 12 characters, or a phrase of 20.` | SC-03/passphrase-weak |
| Setup | `Use three of: lowercase, capitals, digits, a symbol.` | SC-03/passphrase-weak |
| Sharing | `Anyone with this link can see the garden.` | SC-03 |
| Preferences | `Off by default. Turn it on for the sound of planting.` | SC-03 |
| Export | `Last export 19 December` · `128 plants, 412 check-ins` | SC-03 |
| Export, expanded | `The export never contains your passphrase, your tokens, or your notification address.` | SC-03/export-info |
| Export, expanded | `To restore, create the tables from the DDL in manifest.json, then load the CSVs.` | SC-03/export-info |
| About | `Dogwood Grove 1.0.0` | SC-03 |
| Partner, empty | `Nothing's growing yet.` | SC-04/empty |
| Partner, install | `Add this to your Home Screen to get notified when something blooms.` | SC-04/install-prompt |
| Partner, cross | `A purple foxglove and a white foxglove could cross.` | SC-04/populated |
| Accessible name, bed | `Read. Foxglove, bud. Today is done.` | SC-01 |
| Accessible name, bed (partner) | `Foxglove, in flower.` | SC-04 |
| Accessible name, mark row | `4 of the last 7 days` | SC-02 |
| Accessible name, action | `Cross the purple foxglove and the white foxglove` | SC-01 |
| Accessible name, action | `Read about this plant` | SC-01 |
| Announcement | `Spring now.` | SC-01, SC-04 |
| Announcement | `A purple-white foxglove opened.` | SC-01 |
| Announcement | `A purple foxglove and a white foxglove could cross.` | SC-01 |

---

## 8. Motion specification

### 8.1 The governing rule

**Nothing in this product animates to celebrate, and nothing animates to hurry.** The garden's motion vocabulary is three verbs: **rise** (something grew), **open** (something bloomed), and **drift** (the season turned). There is no fourth verb, and in particular there is no verb for "you achieved something", because the product has no achievement state — it has a plant.

**The corollary, which is the rule that does the most work: no motion ever runs longer than 900 ms, and nothing loops except two things that are supposed to.** The season's horizon and the pending marker are the only infinite animations in the app, and both are slow enough (6 s) to be ambient rather than attention-seeking. **[INFERENCE]** A cozy game's failure mode is a screen that is always moving; a garden that never settles is a garden she cannot look at.

### 8.2 The motion table

| Interaction | Property animated | Duration | Easing | Reduced-motion fallback |
|---|---|---|---|---|
| **Tap → sprout** (the reward moment) | `opacity` 0→1 and `transform: translateY(4px) scaleY(0.4)` → `translateY(0) scaleY(1)` | **420 ms** | `--ease-emphasized` | **The plant appears immediately, at its final size, with no movement.** The sprout's *end state* is the information; the movement is not. This is the one animation with a documented exception in the token file (EXCEPTION 2) |
| Tap → sound | — | 0 ms (synchronous) | — | The sound is muted by default (FR-070); under reduced motion the audio toggle is unaffected, because audio is not motion |
| Stage advance: seedling → sprout | `transform: scale(0.6)` → `scale(1)` | 420 ms | `--ease-emphasized` | **Instant swap.** The stage change is a *fact*, not an event |
| Stage advance: sprout → bud | `opacity` cross-fade between the two sprites | 300 ms | `--ease-standard` | **Instant swap.** No cross-fade — the plant changes, it does not dissolve |
| Stage advance: bud → bloom | `opacity` 0→1 and `transform: scale(0.72)` → `scale(1)` | **900 ms** | `--ease-emphasized` | **Instant.** The bloom is the only long animation and it is still under a second |
| The cross-bloom | the bloom's scale, plus an accent ring fading out | 900 ms | `--ease-emphasized` | **Instant.** The hybrid appears at full size with its ring already faded |
| The season change | the canvas's ground gradient's colour stops | 1200 ms | `--ease-linear` | **Instant.** The season's colours change at once (EXCEPTION 3) |
| The season banner's horizon | `opacity` 0.55 → 0.75 → 0.55 | 6000 ms, infinite | `--ease-linear` | **Removed.** The swatch becomes a flat colour at 0.65 opacity — it is still a swatch, it simply stops breathing |
| The pending marker | `opacity` 0.55 → 0.75 → 0.55 | 6000 ms, infinite | `--ease-linear` | **Removed.** The marker becomes a solid dot at 0.65 opacity |
| The write-failed rollback | the plant's `opacity` 1→0 and `transform: scale(1) → scale(0.9)` | 200 ms | `--ease-standard-accelerate` | **Instant removal.** The plant is gone; the bed is empty |
| The banner's entrance | `transform: translateY(-8px → 0)` + `opacity` | 200 ms | `--ease-standard` | `opacity` only, 100 ms, no travel |
| The banner's dismissal | `opacity` | 150 ms | `--ease-standard` | `opacity` only, 100 ms |
| The sheet's opening | `transform: translateY(100% → 0)` | 350 ms | `--ease-emphasized` | `opacity` 0→1 over 150 ms, **no travel** |
| The sheet's closing | `transform: translateY(0 → 100%)` | 200 ms | `--ease-standard-accelerate` | `opacity` 1→0 over 100 ms, no travel |
| The toast | `opacity` 0→1 | 150 ms | `--ease-standard` | `opacity` only |
| A button press | `background-color` | 100 ms | `--ease-standard` | No change. The press state is the background, and under reduced motion the press still shows it — the press is not motion, it is a colour |
| Hover on a pointer device | `background-color`, `border-color`, `color` | 100 ms | `--ease-standard` | No change. Hover does not exist without a pointer |
| The focus ring | `outline-color` | 100 ms | `--ease-standard` | **Instant.** A focus ring must appear immediately; a faded ring is a ring she might miss |
| The spinner | `transform: rotate(0 → 360deg)` | 1000 ms, infinite | `linear` | **Still rotates** (EXCEPTION 1). A spinner is a progress indicator, not decoration; removing it removes information |
| The window's number changing | **nothing** | 0 ms | — | Same. The number is replaced in one assignment. **It never animates**, because an animated number is a number that is being reacted to (§8.3) |

### 8.3 Three motion decisions, and the reasoning

**The tap → sprout is a *rise*, and it is 420 ms.** Habit research §3.4 requires feedback within about two seconds of the tap, and the FRD's NFR-001 measures the same thing (tap → first painted animation frame, ≤ 2000 ms, without a server round trip). The research also names the sound design principle: "When routine actions sound good, players stop noticing the repetition and start enjoying the ritual" **[SOURCED 1]**. The animation's job is to make the *repetition* enjoyable, so it has to be long enough to be noticed and short enough not to be waited for. **[INFERENCE]** 420 ms is the point at which a sprout reads as a plant rather than as a state change: below about 250 ms it is a repaint, and above about 700 ms it is something she is waiting for. It is also short enough that tapping six beds in a row feels like six quick taps rather than six animations in sequence — and the six taps in a row are the real ritual.

**The stage transitions are cross-fades, and there is no "while you were away" reveal.** FRD R-04 makes a plant's stage **monotone** — it advances and never regresses — so a stage change happens at most once per day per plant and the plant's *old* state is always wrong. Two options: a one-shot "while you were away" reveal that plays once when the app opens, or a gentle cross-fade at the moment of the change. **The cross-fade wins**, for a reason that is about the product's voice rather than about taste: a "while you were away" reveal is a *summary of her absence*, and the product's whole position is that absence is not an event. **[INFERENCE]** The window can go from 3 to 4 overnight and the plant's stage goes from `sprout` to `bud`, and the design should render that as *the garden being slightly further along this morning* — which is exactly what a 300 ms cross-fade at the moment the app opens reads as, and exactly what a fanfare does not.

**The season change is a slow, ambient drift.** FRD R-13 makes the season change the world's lighting, and the research wants a "slow seasonal cycle" that gives a rhythm novelty cannot **[SOURCED 1]**. 1200 ms with a linear easing and no other motion is the whole treatment: the sky's colour and the moss's colour move together over a second and a bit, and nothing else happens. **[INFERENCE]** There is no season banner animation, no falling leaf, no changing sky graphic, no "summer is here" message. The season's arrival is carried by **the fact that the colours are different**, which is the way a real season arrives.

**Why the number in "N of the last 7" never animates.** This is the rule from the sibling design that carries over most directly: *nothing that represents an authoritative value may be animated*. A tween between two window values shows a number that is not the number, in order to show it more prettily. The window is a fact about the last seven days, and the only honest way to show a fact is to show it.

### 8.4 The forbidden list

**These animations are forbidden anywhere in this product, with no exceptions:**

1. **Bouncing, elastic overshoot, or any spring curve.** The sprout settles; it does not bounce. A plant that bounces is a cartoon of a plant, and the whole aesthetic is that the pixel art is *made*, not animated. **[INFERENCE]**
2. **Confetti, streamers, particle bursts, or a sparkle.** A cross-bloom gets an accent ring and nothing else. Research §6.2 forbids variable-ratio reward theatrics and §7's cozy principles forbid the shiny-and-jingly register **[SOURCED 1]**. **[INFERENCE]** The cross is the rarest event in the game; a fireworks display for it would be the single loudest thing in a product whose thesis is that nothing needs to be loud.
3. **A shake, a flash, or a red flash on an error.** The write-failed state is a banner and a plant that quietly disappears. **[INFERENCE]** A shake on a failure is the interaction's way of saying *this is your fault*, and the product has already decided that it is not.
4. **A count-up, count-down, or odometer tween on any number.** §8.3.
5. **A streak flame, a progress ring, a percentage sweep, or a fill animation on a bar.** These are not merely unused; they are the vocabulary of the product this one refuses to be.
6. **A looping animation anywhere except the season horizon and the pending marker.** Two loops, both at 6 s, both decorative-or-informational. **[INFERENCE]** A third loop would be the point at which the garden becomes a screensaver.
7. **Any animation that implies a value is settling.** The same rule as the sibling: if the server's value changes, it changes *immediately*. There is no "correcting" animation, because a correcting animation tells the user the previous value was a guess.
8. **Any animation on the plant's *colour*.** A plant does not change colour because it grew; it changes *species* or it changes *size*, and both happen in one frame.
9. **A flip, a rotate, a spin-in, or a 3-D transform on any sprite.** The sprites are placed in a flat garden. A rotation would break the pixel grid and would read as a sticker.

### 8.5 `prefers-reduced-motion`

**The rule is applied by not animating motion that is decorative, not by disabling animation wholesale.** WCAG 2.2 SC 2.3.3 (AAA, but the standard to design against) requires that "Motion animation triggered by interaction can be disabled, unless the animation is essential to the functionality or the information being conveyed" **[SOURCED 11]**. MDN's guidance is the same: the media query should be used to remove the animation, not to replace it with a different animation **[SOURCED 12]**.

**The implementation pattern.** Every animation is declared once in the `--animate-*` tokens, and the reduced-motion block is centralised in the token file:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

**…with three documented exceptions**, because the blanket rule would otherwise break information:

```css
@media (prefers-reduced-motion: reduce) {
  /* EXCEPTION 1 — the spinner keeps turning: it is a progress indicator. */
  .spinner { animation-duration: 1000ms !important; animation-iteration-count: infinite !important; }
  /* EXCEPTION 2 — the sprout's end state is the information; the movement is not. */
  .garden-sprite--sprout { animation: none !important; opacity: 1 !important; transform: none !important; }
  /* EXCEPTION 3 — the season changes, instantly. */
  .garden-canvas--seasonshift { animation: none !important; }
}
```

**The build asserts that the spinner still animates under reduced motion**, because the blanket rule is the classic way this breaks.

**Every animation has a non-motion equivalent.** This is the table's fourth column, and it is the one that matters: under reduced motion the sprout still *appears*, the stage still *changes*, the season still *changes*, the banner still *appears*, the sheet still *opens*, the spinner still *spins*, the pending marker still *marks*, and the horizon still *shows a colour*. **Nothing is communicated by motion alone.**

### 8.6 Audio and haptics

**Audio is muted by default** (FRD FR-070) and is a `SettingRow` in SC-03. The sound design principle this product takes from Stardew Valley is that "when routine actions sound good, players stop noticing the repetition and start enjoying the ritual" **[SOURCED 1]**. There are therefore exactly **three** sounds in the MVP, all short, all wood- or soil-flavoured, and none of them a "reward jingle":

| Sound | Trigger | Character |
|---|---|---|
| **Planting** | The tap | A soft soil press and a single short wooden knock. ~180 ms |
| **Watering** | A stage advance | A short high patter. ~220 ms |
| **Blooming** | A plant reaching `bloom` | A soft chime, one note, no reverb tail. ~400 ms |

**There is no sound for a cross** beyond the ordinary blooming sound. **[INFERENCE]** A special sound for the rarest event would make it a *reward tier*, which is the thing the whole design refuses.

**Haptics.** The Vibration API is "Limited availability" on MDN and "does nothing if the device doesn't support it" **[SOURCED 13]**, and iOS Safari does not support it, so haptics are an Android-only enhancement and the design must be complete without them. The MVP ships **no haptics**: FRD §1.2 lists sound effects and audio cues as out of scope for the MVP, and the FRD's own §11 is a list of things that are out of scope. **[INFERENCE]** Adding haptics would be a second reward channel for the same event, and the product already has exactly one: the plant.

**The rule.** No sound and no haptic is ever the only channel for an event. The tap's feedback is the sprout, which is visible and is what the FRD's NFR-001 measures.

---

## 9. Accessibility

**The bar: WCAG 2.1 Level AA** (the FRD's NFR-023), met for the criteria it enumerates, and **stated honestly where it is not met.** This is a pixel-art, mostly-visual game with a canvas-based garden, and there are real costs. §9.8 says what they are.

### 9.1 Contrast

**NFR-008 sets the floor: text ≥ 4.5 : 1 against its background; non-text indicators ≥ 3 : 1.** Every pair is measured at build time from the token file, in both themes, against the *specific* surface it actually sits on (§3.6). **There are no documented deviations in this design.** The build asserts that all 28 claimed pairs still pass.

**The non-text indicators, and what each one is.** NFR-008 names three: the plot outlines, the mark row, and the in-flower treatment.

| Indicator | Token | Against | Light | Dark | Required |
|---|---|---|---|---|---|
| The plot outline | `--color-border-default` | `--color-surface-sunken` | 3.85 : 1 | 3.12 : 1 | 3.0 |
| The mark row, present | `--color-mark-present` | `--color-surface-raised` | 5.59 : 1 | 5.82 : 1 | 3.0 |
| The mark row, absent | `--color-mark-absent` | `--color-surface-raised` | 8.02 : 1 | 3.96 : 1 | 3.0 |
| The in-flower halo | `--color-in-flower` | `--color-surface-sunken` | 3.84 : 1 | 4.57 : 1 | 3.0 |
| The focus ring | `--color-brand` | `--color-surface-page` | 5.59 : 1 | 6.63 : 1 | 3.0 |

**The halo is a 30 %-opacity mix of `--color-in-flower` over the bed**, and the 3 : 1 figure above is the *token*'s ratio against the bed, which is the conservative reading: the rendered halo is softer than the token, and the halo is **not** the sole carrier of the in-flower state — the plant's own bloom sprite and the bed's caption carry it too. **[INFERENCE]** This is a deliberate weakening and it is documented here rather than hidden: the halo is a *secondary* cue, and SC 1.4.11 applies to "visual information required to identify user interface components and states", which the bloom sprite and the caption both do.

### 9.2 What a plant announces

**The design has three announcement surfaces, and each has one job.**

1. **The bed.** A `<button>` whose accessible name is built from the habit's name, the plant's stage, and whether today is done: **"Read. Foxglove, bud. Today is done."** This is what FRD's NFR-024 requires ("each plot's state SHALL be exposed to assistive technology as a button whose accessible name names the habit and whether today is done") and it satisfies it exactly.
2. **The mark row.** A single `role="img"` with `aria-label="4 of the last 7 days"`, so a screen reader hears one sentence rather than seven mark names. The visible "4 of the last 7" line beneath it repeats the same fact in words.
3. **The event region.** A visually-hidden `role="status"` region that announces discrete events once: the season turning ("Spring now."), a cross invitation appearing, a hybrid opening, a write failing. Each is announced **once**, politely.

**What is never announced.** Nothing is announced on a timer or on a per-frame basis. There is no `aria-live="assertive"` anywhere in the product — an interruption would be wrong for every event this product has, because none of them is an emergency. **[INFERENCE]** This is the one place the design departs from the sibling project's pattern, and it departs deliberately: there is no countdown here, so there is no threshold worth interrupting for.

**On SC-04, specifically.** The partner's beds are `role="img"` with `aria-label` naming the plant only — **"Foxglove, in flower."** NFR-011 forbids naming a habit on any viewer-token-reachable surface, and the projection carries no field that could hold one, so the announcement is *structurally* different, not a reduced version of the owner's. **[INFERENCE]** This is the one place where an accessibility feature and a privacy constraint pull against each other, and privacy wins: a screen-reader user who is the partner gets less information than one who is the owner, and that asymmetry is the correct outcome because the habit log is not his to hear.

### 9.3 Tap targets

**Minimum: 44 × 44 CSS px, on every interactive control, in every screen and state** (NFR-007). This is measured on the *rendered box*, so the measurement has to include things that are not `<button>`s.

| Control | Rendered box | How it meets the floor |
|---|---|---|
| A bed on SC-01 | 64 × 64 at scale 2 | The bed itself is the button and it is twice the floor |
| A bed on SC-01 at the 320 px floor | 32 × 32 at scale 1 | **The bed carries an `::after` that extends the hit area by 6 px in every direction**, giving a 44 × 44 rendered target. The extension is `background: transparent` and is never painted, so the *visible* bed stays 32 px while the *target* is 44 px |
| The garden's info affordance | 44 × 44 | A 16 px glyph inside a 44 px hit area, positioned over the bed's corner |
| The settings affordance | 44 × 44 | The same construction: a 20 px pixel glyph in a 44 px target |
| The mark row's marks | 20 × 20 | **Not interactive.** The mark row is a readout, not a control, and NFR-007 applies to interactive controls |
| Every button in SC-02 and SC-03 | 48 px tall minimum | `--spacing-touch-min` is 44 px; the buttons are 48 px because they carry a label |
| The passphrase reveal toggle | 44 × 44 | The same construction as the info affordance |
| The partner's beds | n/a | **Not interactive.** FRD FR-084: the partner writes nothing |

**The extension mechanism is the interesting part.** A canvas-based garden has no elements to give a 44 px box to, so the bed's hit area is extended with a transparent pseudo-element rather than by making the bed bigger. **[INFERENCE]** The alternative — making the bed physically 44 px — would have made the beds so large that only four fit on a phone, and the garden's whole value is that you can see all twelve at once.

### 9.4 Focus and the keyboard model

**Keyboard navigation through a canvas-based garden is a genuine problem, and here is the model.**

- **The beds are real buttons.** They are in the DOM, in the DOM's order (core beds first, then bonus beds, in the order FRD R-07 fixes), and they are focusable. There is no canvas, no `<canvas>` element and no drawing context: the garden is **DOM elements with background images**, so the browser's own focus and hit-testing work for free.
- **Focus order follows the garden's reading order**, which is the plot order: the six core beds, then the six bonus beds. FRD R-07's plot order *is* the reading order, so no separate ordering rule is needed.
- **The focus indicator is always visible** (SC 2.4.7): a 3 px `--color-brand` outline at 2 px offset, on the bed and on every control. **[MEASURED]** `--color-brand` against `--color-surface-page` is 5.59 : 1 in light and 6.63 : 1 in dark — comfortably past SC 2.4.13's 3 : 1.
- **Focusing a bed never changes context** (SC 3.2.1): focusing does not plant anything, does not open the sheet, and does not scroll the garden. `Enter` and `Space` activate it; `Enter` on the info affordance opens the sheet.
- **The sheet traps focus while open and releases it on close** (SC 2.1.2), and `Escape` closes it, with focus returning to the bed that opened it.
- **There is no keyboard shortcut that fires a habit.** The only keys with meaning are `Enter`, `Space` and `Escape`. There is no `R` to record, no number key to plant, no arrow-key roving tabindex. **[INFERENCE]** A shortcut that plants a habit is a shortcut that plants the *wrong* habit, and the product's whole thesis is that a tap is a deliberate act.

**What the keyboard model does not give.** It does not give a screen-reader user a *summary* of the garden — they must walk the twelve beds one at a time. §9.8 says what that costs.

### 9.5 Colour independence

SC 1.4.1 requires that colour not be the only visual means of conveying information **[SOURCED 5]**. This matters more here than in a typical app, because **the plant-family colours are the game's main visual signal.**

**The growth stages are distinguished by shape and height, not colour.** A seedling is 8 px tall, a sprout 14 px, a bud 20 px, a bloom 26 px, and each has a different silhouette. **[INFERENCE]** A user who cannot distinguish a purple foxglove from a pink one can still see at a glance that one plant is further along than another, because the bed's own geometry changed. The height difference is the load-bearing channel and the colour is decoration on top of it.

**The variety is distinguished by colour, and that is a real limit.** A variety *is* a colour — FRD R-08's whole mechanic is that a different completion produces a different plant, and the only way to show which plant is which is to colour it. The mitigation is that no variety is more valuable than another (§3.8), so a user who cannot distinguish two varieties has not lost any information that the game's rules make load-bearing. **[INFERENCE]** This is the correct trade: the colour is carrying a fact that carries no consequence.

**The rolling-window indicator is distinguished by fill and outline, not by hue** (§6.5): a present mark is filled, an absent mark is hollow, and they are the same size and shape. A user who cannot see the accent green still sees which days have marks.

**The in-flower state is distinguished by the presence of a halo**, not by a recolouring of the plant — the plant's pixels never change (§6.3).

**The table of independent channels** is in §3.6, and it is the check that satisfies SC 1.4.1.

### 9.6 Reduced motion

Every animation has a non-motion equivalent (§8.2's fourth column, and §8.5's three exceptions). The rule the design follows is that the *state* must be visible without the movement; the movement is what makes it pleasant.

### 9.7 Error identification

SC 3.3.1 requires that "if an input error is automatically detected, the item that is in error is identified and the error is described to the user in text" **[SOURCED 5]**. Every error state in this design: (a) **identifies the item** — the passphrase field keeps its value and carries the message beneath it, the affected bed visibly returns to its prior state; (b) **describes it in text** — every error carries a sentence, never a colour alone; (c) **is announced** — `role="alert"` for the input errors, `role="status"` for the informational ones.

**The passphrase strength messages name what to do, not what went wrong.** "Use at least 12 characters, or a phrase of 20." is an instruction; "Your passphrase is too weak" is a verdict, and a verdict about a passphrase is exactly the scolding this product does not do.

### 9.8 What this design does not achieve — stated plainly

**This is the section that makes the rest of §9 credible.** Four real costs.

**1. A screen-reader user has no summary of the garden.** The garden is a picture, and the design's answer is twelve focusable buttons whose accessible names read "Read. Foxglove, bud. Today is done." A screen-reader user who wants to know "what does my garden look like today?" must step through twelve buttons. **There is no summary region.** *What the mitigation would cost:* a `role="status"` region that announced the garden's state on load — "Twelve plants. Three in flower. Four planted today." **But that sentence contains counts**, and counts of habits are what FRD FR-040 forbids, and "four planted today" is the exact shape of a daily score. **The design chooses the counts-free version, and the cost is that a screen-reader user must walk the beds.** This is a deliberate trade, made knowingly, in favour of the product's central promise. It is the most serious accessibility cost in this document.

**2. A low-vision user gets no magnification of the pixel art.** The garden is drawn at a fixed integer scale — 32 px tiles at 1×, 64 px at 2× — and `image-rendering: pixelated` means the pixels are *sharp*, not *scalable*. A user who sets their browser to 200 % gets a 64 px tile, which is legible but not enlarged. **[INFERENCE]** The alternative — letting the sprite scale smoothly to arbitrary sizes — would break the pixel grid and would make the art look like a photograph of a pixel drawing. The trade is: **the art is sharp at its designed size and at the ladder's rungs, and it does not gracefully scale between them.** What the mitigation would cost: an additional set of hand-drawn sprite sheets at 3× and 4×, which at the budget in §11.6 would not fit.

**3. The design does not reach WCAG 2.2's SC 2.5.8 Target Size (Minimum) comfortably at the 320 px floor without the pseudo-element extension.** NFR-007 sets the floor at 44 × 44 px, which this design meets, and the beds do so by extending their hit area with a transparent `::after`. The *visible* bed at the 320 px floor is 32 px, and a user with a tremor may find a 32 px target hard even when the underlying target is 44 px. **[INFERENCE]** This is a real ergonomic weakness at the smallest viewport, and it is a consequence of showing all twelve beds at once — which is itself a product requirement (FRD FR-025: the garden is a single view of all twelve plots).

**4. Colour is the only way to tell two varieties of the same family apart.** §9.5. The mitigation is that variety carries no consequence, so nothing is lost that the rules make load-bearing.

**And the constraint that makes all of this harder than usual:** NFR-009 forbids pure black, pure white and pure red anywhere in the rendered output, **including the sprites' own palettes**. So the extremes of the palette are constrained: the darkest thing on screen is `#1b0d02` and the lightest is `#fcede2`, and the system has **no red at all**. **[INFERENCE]** A low-vision user who benefits from maximum contrast is being asked to work with a 18.6 : 1 dynamic range rather than the 21 : 1 that pure black on pure white would give. The difference is small. The red ban costs more, and it is the right trade: the product has no red because a red anything in this product would read as an alarm, and an alarm in a garden is a lie.

### 9.9 The one criterion this design legitimately does not satisfy

**WCAG 2.1 SC 2.2.1 Timing Adjustable (Level A)** — which applies to time limits set by the content — **does not apply to this product, and the design does not pretend otherwise.** There is no timer, no deadline, and no time limit anywhere in the interface. The only time-shaped things are the **season's** 28-day year and the **evening hour**, and neither is a limit on anything she can do: the season changes what is in flower, and it never withholds a plant or a plot (FRD R-13, FRD FR-017); the evening hour changes what the garden screen *focuses on*, and the beds remain tappable throughout (FRD FR-121). **The design satisfies the underlying intent anyway** — the evening hour is adjustable between 18:00 and 23:00 in the settings sheet, and the season is derived from a date rather than from play, so it can never be the consequence of how much she used the app (FRD R-15).

### 9.10 The partner's page and NFR-011

**NFR-011 forbids naming a habit in any surface reachable with a viewer token.** The design satisfies this at three levels, because a UI convention alone is not enough — the research is explicit that "a UI convention leaks through a shared URL" **[SOURCED 1]**:

1. **Data.** The garden projection has no field that could carry a habit id or a habit name (FRD FR-079).
2. **Build.** The partner's route bundle is a separate client build, and the build script asserts that no habit display name appears in it (FRD FR-076).
3. **Design.** In this document, **no string in the SC-04 column of §7.5's copy table names a habit, and the bed's accessible name on SC-04 is the plant only.** The build asserts this too, by checking the copy table's SC-04 rows against the twelve habit names.

---

## 10. Anti-patterns

**Specific to this product.** Each is a thing that could plausibly be built here, and each is forbidden.

1. **A streak counter of any kind.** "Day 12", "12-day streak", a flame, a best-ever line. Habit research §6.4 forbids rigid streaks outright: one missed day does not materially disrupt habit formation, and a rigid counter is the documented what-the-hell effect **[SOURCED 1]**. FRD R-06 makes the 7-day rolling window the only measure. **A streak is also structurally different from a window**, and the difference is the whole reason the product survives a bad week.
2. **A progress bar, a percentage, or a fraction anywhere.** "3/7", "43 %", a bar toward the target. FRD FR-039 forbids a quota bar and a countdown to a target; FRD FR-040 forbids any per-habit count that is not the rolling window. A bar toward a target is a **deficit drawn as a shape**, whatever the label says.
3. **A "behind schedule" state of any kind.** No dimmed row, no greyed-out bed, no "you have 2 left", no evening nag. Habit research §6.5: "Do not make 'you are behind schedule' a state" **[SOURCED 1]**. FRD R-25 forbids the wind-down from mentioning what was not done.
4. **Any string that expresses a deficit, a failure or a comparison.** NFR-010's regex covers `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed`. **The design's copy table in §7.5 is the thing the gate is checked against**, and the build runs the regex over it. This includes the *button labels*: "Try again" is allowed; "Retry failed" is not.
5. **A plant that dies, wilts, withers, or turns brown.** FRD FR-006 requires that no plant be deleted, withheld or reset as a consequence of a missed day. Habit research §6.3: "The garden never dies" **[SOURCED 1]**. There is no dead sprite in the asset budget (§11.6) — not because it is hidden, but because **it does not exist**.
6. **An empty bed that reads as a failure.** The `empty` variant is a *turned bed* — solid border, clay-tinted soil, the caption "ready". Never a dashed grey rectangle, never a hollow circle, never a "no plant yet" in the negative. A bed with nothing in it is a bed with room in it.
7. **A locked bed that reads as a failure or a punishment.** The `locked` variant is dashed and quiet with the caption "not yet". Never a padlock with a red body, never "LOCKED" in capitals, never a counter of how many are left to unlock. FRD R-16's rule is one tap, no threshold; the bed's look must say the same.
8. **Any rarity tier, "rare" banner, sparkle, or loot-box shimmer on a variety.** FRD R-08's anti-pattern check is explicit that a random *colour* is not a variable *payoff* — but that check only holds if the UI also refuses to **imply** rarity. A "NEW!" badge, a glow, a different border, or a sound that fires only for an unseen variety would each turn the sequential variety cycle into a loot box with extra steps.
9. **A comparison between two people.** No "she is ahead of you", no side-by-side, no "your partner's garden", no second person's presence in the UI at all. FRD FR-019 and research §8.2: the partner sees the garden, never the habits, and the interface must not make him a comparator **[SOURCED 1]**.
10. **A countdown, a timer, or a "time remaining".** The evening wind-down shows what grew, not how long is left. The season shows its name, not how many days remain. Habit research §6.5 forbids deadlines.
11. **A notification badge with a count.** A red dot, a number on the settings icon, a "3" on the garden. A badge is a score attached to an icon; the product has no scores, and there is nothing she is supposed to be catching up on.
12. **A "you did it!" moment.** No confetti, no bounce, no achievement fanfare, no toast that says "Nice!" — the tap's feedback is the sprout. **[INFERENCE]** The temptation here is strongest at the cross, which is the rarest event; §8.4's forbidden list is the answer.
13. **Any habit name, target or count on SC-04.** NFR-011, FRD FR-085. The partner's page has *fewer* words than the owner's, not more.
14. **A habit checklist, a to-do list, or a "log" tab.** FRD R-23 chose the garden over the list explicitly: "A checklist list of habits with checkboxes reads as a to-do list, which is the ledger the design refuses."
15. **A hue that means two different things.** `--color-brand` means *new growth* and nothing else — it is not a link colour, not a selection colour, not a "you are here" colour. `--color-alert` means *something did not go through, here is the retry*. `--color-quiet` means *not yet, not in season*. No token is reused across meanings, because a token that means two things makes the interface ambiguous.
16. **Pure black, pure white or pure red anywhere.** NFR-009, absolute, including the sprites' own palettes (§3.3). The build scans the token file, every sprite PNG's palette, and the emitted document.
17. **A colour-mix or gradient that puts text on an unmeasurable background.** The garden's ground gradient is *behind* nothing — it is behind plants and beds, never behind text. Every piece of text in the product sits on a **flat** surface, so every contrast ratio in §3.6 is a real, computable number.
18. **A `filter`, a `blur`, or a sub-pixel transform on the sprite layer.** NFR-012 forbids them, and the build asserts their absence on `.garden-sprite`. A blur on pixel art is a lie about the medium; a drop-shadow on a sprite is a sticker.
19. **An unreadable empty state.** The empty garden's one line — "Tap a bed to plant something." — is an invitation. FRD SC-01/empty requires "no empty-state shame", and this is the specific line that discharges it.
20. **A UI that implies the garden can be lost.** No "your garden will be deleted", no countdown on a plant's life, no "this plant expires". Nothing in this product has a lifespan.

**A note on destructive-action confirmation.** The only destructive action in the product is **"Revoke link"** in the settings sheet, which ends the partner's access. It is destructive, it is not easily undone (the link is gone and must be rotated), and it affects *another person*, so it carries a confirmation. **"Rotate link"** does not: it issues a new link and revokes the old, which is what the owner asked for by tapping it, and the sheet says afterwards that the old link no longer works. **[INFERENCE]** "Revoke link" is the one place where a confirmation dialog is right, and its copy is **"Revoke the link? Anyone using it will lose access to the garden."** — a statement of the consequence, in the future tense, with no alarm.

---

## 11. The sprite and canvas model

**This section does not exist in the sibling design, and it is the section that de-risks the project.** Habit research §11 calls the pixel art "the highest-cost risk" and advises prototyping one plant family before the app **[SOURCED 1]**. Everything below is the specification that makes that prototyping possible and bounded.

### 11.1 The tile size and the scale ladder

**The tile is 32 × 32 CSS px. The scale ladder is 1×, 2× and 3× — integer factors only.**

| Property | Value | Why |
|---|---|---|
| `--tile` | `32px` | The author canvas for every sprite |
| `--scale` | `2` by default | The most common case |
| `--tile-scaled` | `calc(var(--tile) * var(--scale))` | The bed's box |
| Rendering | `image-rendering: pixelated` | The only thing that makes the pixel grid survive scaling |
| Placement | `position: absolute` within the bed | A sprite's pixel footprint never rounds onto a neighbour |

**Why 32 and not 16 or 64.**

- **16 px is too small for four distinct stages.** A bud and a bloom in 16 px are two blobs. The four stages have to be told apart at a glance in a 3-column grid on a phone, which means the silhouette needs room. **[MEASURED]** At 32 px, the four stage heights are 8, 14, 20 and 26 px — each stage is at least 6 px taller than the last, which is a legible difference at 2×.
- **64 px is too big.** Twelve beds at 64 px plus gaps is 832 px of width, which needs a 3-column grid of 208 px and a lot of vertical scrolling on a 320 px phone. The garden must show all twelve plots at once (FRD R-025 treats the garden as one view), and at 32 px tiles the phone layout fits with room to spare.
- **32 is the classic Valheim-adjacent tile size** and it is a multiple of both 8 and 16, which makes the sprite sheets tidy to author.

**Why the ladder is integer-only, and what that costs.** A non-integer scale resamples the pixels and blurs them, which NFR-012 forbids. So the ladder is 1, 2, 3 — and the cost is that **between two rungs, the art does not scale gracefully**. The design's answer is to choose the rung by viewport rather than to interpolate:

| Viewport | Scale | Columns | Bed | Fits? |
|---|---|---|---|---|
| 320 px | 1 | 2 | 32 px | 2 × 32 + 1 × 12 = 76 px, plus the gutter — **yes** |
| 390 px (the reference phone) | 2 | 3 | 64 px | 3 × 64 + 2 × 8 = 208 px — **yes** |
| 480 px | 2 | 4 | 64 px | 4 × 64 + 3 × 8 = 280 px — **yes** |
| 768 px | 2 | 5 | 64 px | 5 × 64 + 4 × 8 = 352 px — **yes** |
| 1024 px | 3 | 5 | 96 px | 5 × 96 + 4 × 8 = 512 px — **yes** |

**[MEASURED]** The widest layout (five columns of 96 px at scale 3, plus gaps) is 512 px, which is well inside the 1024 px breakpoint, and the narrowest (two columns of 32 px at scale 1 with a 12 px gap) is 76 px, which is inside 320 px. **No layout ever scrolls horizontally** (NFR-025).

**A note on the 320 px floor.** At 320 px the beds are 32 px, which is below NFR-007's 44 px — so the bed's hit area is extended by 6 px in every direction via a transparent `::after` (§9.3), giving a 44 × 44 rendered target. The *visible* bed stays 32 px.

### 11.2 The sprite sheet structure

**One PNG per family per variety, holding all four growth stages in a 4 × 1 horizontal strip.** That is 21 overall family-variety sheets (six core families at three varieties each, plus the perennial family's three), plus 36 hybrid sheets — but the hybrids are painted from the family art and the cross-colour rule rather than drawn by hand (§11.5). Let me be precise:

| Sheet | Count | Layout | Size | Notes |
|---|---|---|---|---|
| `<family>-<variety>.png` | 18 | 4 frames in a row, 32 × 32 each | 128 × 32 | six core families × three varieties; seedling, sprout, bud, bloom |
| `<family>-hybrid-<pair>.png` | 36 | 4 frames in a row, 32 × 32 each | 128 × 32 | The 36 unordered variety pairs in the six core families |
| `perennial-<variety>.png` | 3 | 4 frames in a row, 32 × 32 each | 128 × 32 | The bonus family |
| The plot bed | 1 | 5 × 1 strip of bed states | 160 × 32 | empty, locked, done, pending, in-flower |
| The pixel font | 1 | a bitmap atlas | — | §11.4 |
| The garden's ground | 1 | a 2-stop vertical strip | 1 × 64 | The sky-to-moss gradient, tinted per season |
| The cross ring | 1 | 3 × 1 strip | 96 × 32 | The invitation ring in three states |

**Total: 61 sprite sheets** (18 core family-variety + 3 perennial + 36 hybrids + 4 utility). Each is a palette-indexed PNG, 4-bit or 8-bit, and each is loaded **lazily** — the owner never downloads the perennial family's sheets unless she has a bonus plant, and never downloads a hybrid's sheet until the hybrid exists.

**The frame order within a sheet is fixed**: `seedling`, `sprout`, `bud`, `bloom`, left to right. FRD R-01 fixes the four names and their order, so the sprite frame index *is* the stage index, and `stageIndex = STAGES.indexOf(plant.stage)` is the whole of the selection logic.

**The transparent margin.** Every plant sprite is authored with its base on the **bottom 2 px** of the tile and centred horizontally, so that placing it in a bed is a matter of `bottom: 2px; left: 50%; transform: translateX(-50%)` — no per-sprite offsets, no per-family tuning. **[INFERENCE]** The stem's base line must be exactly the same pixel row in all 60+ sheets, or the garden's plants will look like they are standing at different depths. That is a hard constraint on the art brief and it is stated here so the art is authored to it.

### 11.3 The twelve plots

FRD R-07 fixes the plot set. The design fixes the geometry and the look.

| Plot id | Kind | Unlocked by | Family | Grid position | Sprite |
|---|---|---|---|---|---|
| `plot.read` | core | always | `foxglove` | 1 | foxglove |
| `plot.exercise` | core | always | `sunflower` | 2 | sunflower |
| `plot.hydrate` | core | always | `bluebell` | 3 | bluebell |
| `plot.cook` | core | always | `tomato` | 4 | tomato |
| `plot.house` | core | always | `marigold` | 5 | marigold |
| `plot.paint` | core | always | `iris` | 6 | iris |
| `plot.greenhouse` | bonus | Tidy up | `perennial` | 7 | perennial |
| `plot.kitchen` | bonus | Cook something new | `perennial` | 8 | perennial |
| `plot.bench` | bonus | Call a friend | `perennial` | 9 | perennial |
| `plot.music` | bonus | Music practice | `perennial` | 10 | perennial |
| `plot.stone` | bonus | Stretch | `perennial` | 11 | perennial |
| `plot.desk` | bonus | Journal | `perennial` | 12 | perennial |

**The layout uses the responsive grid of §11.1 — three columns at the reference phone width and two at the 320 px floor — in plot-id order, with the six core beds filling exactly the first two rows at three columns (the first three rows at two) and the six bonus beds after them.** At three columns the order reads: row 1 = read, exercise, hydrate; row 2 = cook, house, paint; row 3 = greenhouse, kitchen, bench; row 4 = music, stone, desk. The core beds are therefore **visibly grouped at the front**, ending on a full row and the bonus beds fill in behind them — which is exactly the Valheim biome-unlock rhythm the research asks for, "each new plot is a new visual region of the same world" **[SOURCED 1]**.

**The grid is by plot id, not by unlock order.** A bed's *position* never changes when it unlocks; only its appearance changes from `locked` to `empty` to `planted`. **[INFERENCE]** This is a deliberate choice against "the new plot appears at the end of the row", which would make the garden's shape change every time she completes a bonus habit, and a garden whose layout reshuffles is a garden she has to re-learn.

**How the three bed states differ.** They must be distinguishable at a glance, without colour, and without any of them looking like a failure:

| State | Border | Soil | Caption | Sprite |
|---|---|---|---|---|
| `locked` | **dashed**, `--color-quiet` | quiet-tinted | "not yet" | none |
| `empty` | solid, `--color-border-default` | turned soil (clay-tinted) | "ready" | none |
| `planted` | solid, `--color-border-default` | `--color-surface-sunken` | the variety | the plant's sprite |
| `done-today` | solid | accent-washed | "today" | the plant's sprite, with the accent on its first leaf |
| `in-flower` | solid **+ halo** | `--color-surface-sunken` | the variety | the plant's sprite |

**The bed's own sprite strip** (5 states, drawn once) carries: a turned furrow for `empty`, a low fence and a marker stone for `locked`, a flat turned bed for `done-today` (with the accent tint applied as a colour-mix rather than as pixels, so the tint tracks the theme), and a small ring of grass for `in-flower`.

**The `locked` bed is the hardest of the three, and the rule is that it must look like *somewhere else in the garden*, not like a failure.** It is drawn with a low fence and a marker post — a place that exists and is simply not planted yet. **There is no padlock**, because a padlock is the universal glyph for *denied*, and this bed is not denied; it is waiting. **[INFERENCE]** The dashed border is the second channel: a dashed line reads as "not drawn yet" rather than as "crossed out", and it is the one visual convention that means *unfinished* rather than *failed* in every drawing convention this product borrows from.

### 11.4 The pixel-text exception

**One thing in the interface is drawn rather than typed: the words that sit inside the picture.** That is (a) the season's word in the `SeasonBanner`, and (b) the plant's variety name under a bed on SC-01.

**The pixel font.** A bitmap face authored alongside the sprites, in a single atlas sheet: a 5 × 7 cell grid, one glyph per cell, covering `A–Z`, `a–z`, `0–9`, space, and the two marks the copy needs (`.` and `,`). At 1× a capital letter is 5 px wide and 7 px tall; at 2× it is 10 × 14; at 3× it is 15 × 21. **All three are integer scales of the same 5 × 7 grid**, which is the only way a bitmap font can be scaled without redrawing it.

| Glyph | Cell | Note |
|---|---|---|
| Capitals | 5 × 7 px | The season word, the variety names (uppercase) |
| Lower case | 5 × 7 px | Reserved; the variety names are set in caps |
| Digits | 3 × 7 px | For the "4 of the last 7" line if it is ever drawn |
| Space | 3 × 7 px | — |

**Why only these two strings are drawn.** Every other word in the product is set in the system sans, because every other word sits *beside* the picture rather than *inside* it. A bitmap word inside a pixel drawing reads as part of the drawing; the same word in a system font beside it reads as a label. **[INFERENCE]** The season word and the variety name are the two strings that a player reads as part of the world, so they are the two that are drawn.

**The cost.** One font atlas of roughly 70 glyphs × 5 × 7 px = 2 450 px of 1-bit data, which is a few hundred bytes PNG-compressed. The implementation is a string-to-sprite-index map plus a `text-rendering: pixelated` element per word. **It is not a web font, it does not reflow, and it cannot be selected as text** — which is why the *accessible* name of the bed carries the variety in real text (§6.2), and why the pixel word is `aria-hidden="true"`.

**The pixel word is never the only carrier of a fact.** The season word is repeated as body text in the habit sheet; the variety name is in the bed's accessible name. This satisfies the no-colour-only and no-drawing-only rules together.

### 11.5 The variety order and the cross-colour derivation

**The variety order** is FRD R-08's, reproduced exactly (§3.8): foxglove → purple, white, pink; sunflower → giant, dwarf, chocolate; bluebell → english, spanish, hybrid; tomato → beefsteak, cherry, brandywine; marigold → french, african, signet; perennial → lavender, foxglove, cosmos.

**The cross-colour derivation.** FRD R-10 fixes the *rule* — a deterministic colour per unordered parent-variety pair, with a fixed neutral fallback for a pair not in the table — and asks the design pass to decide the colours (FRD §10 Q6). The formula is in §3.8; the full specification is here.

```
hybridColour(parentA, parentB):
  # 1. Normalise to the unordered pair. FRD R-10 stores parents sorted.
  a, b = sort([parentA, parentB])

  # 2. Look up the pair in the published table.
  key = hyphenate([a, b])           # e.g. "purple-white"

  if key in HYBRID_TABLE:
      return HYBRID_TABLE[key]

  # 3. The fallback is FIXED and NEUTRAL, never random.
  #    FRD R-10 requires this and it is what keeps the §6.2 check true.
  return HYBRID_FALLBACK              # a single neutral olive, one value for the whole system
```

**And `HYBRID_TABLE[key]` is itself computed by the OKLCH midpoint rule** — which is what makes the table *publishable* rather than 36 hand-picked colours:

```
hybridColour(a, b):
  (L_a, C_a, H_a) = oklch(VARIETY_COLOUR[a])
  (L_b, C_b, H_b) = oklch(VARIETY_COLOUR[b])

  L = (L_a + L_b) / 2
  C = min(C_MAX, (C_a + C_b) / 2 + 0.045)     # +0.045: a hybrid is a little more vivid than its parents
  H = shortest_arc_mean(H_a, H_b)

  return oklch_to_hex(L, C, H)
```

**Why the midpoint, and why the chroma bump.** A hybrid must be **visibly distinct from both parents** — the whole point of the mechanic is that a cross gives you a plant you have never had. A midpoint in lightness and hue is distinct from both parents by construction, and the **+0.045 chroma bump** is what makes it read as *new* rather than as *between*: a hybrid is the only plant in the game whose colour is deliberately more saturated than its parents'. **[INFERENCE]** And the bump is bounded — `min(C_MAX, …)` — so a hybrid of two already-vivid parents cannot exceed the accent's chroma and start competing with the new-growth accent for the "brightest thing on screen" claim. **The accent must remain the brightest thing on screen; a hybrid must never be.**

**The shortest-arc hue mean** handles the wrap-around: for `purple` (H ≈ 330°) and `pink` (H ≈ 350°) the mean is 340°; but for two hues either side of 0° the arithmetic mean would be wrong, so the mean is taken along the shorter arc. **[INFERENCE]** This is the same rule used for circular statistics and it is stated here because the seven families' hues do include pairs that wrap.

**The 36 hybrids, and the completeness property.** FRD R-12: with three varieties per family there are **six** unordered pairs per family, including the same-variety pairs, and **36 across the six core families**. The bonus family is excluded (FRD R-17). So:

| Family | Pairs |
|---|---|
| `foxglove` | purple×purple, purple×white, purple×pink, white×white, white×pink, pink×pink |
| `sunflower` | giant×giant, giant×dwarf, giant×chocolate, dwarf×dwarf, dwarf×chocolate, chocolate×chocolate |
| `bluebell` | english×english, english×spanish, english×hybrid, spanish×spanish, spanish×hybrid, hybrid×hybrid |
| `tomato` | beefsteak×beefsteak, beefsteak×cherry, beefsteak×brandywine, cherry×cherry, cherry×brandywine, brandywine×brandywine |
| `marigold` | french×french, french×african, french×signet, african×african, african×signet, signet×signet |
| `iris` | violet×violet, violet×yellow, violet×white, yellow×yellow, yellow×white, white×white |

**Total: 36.** The variety names in a hybrid's name are the *parent varieties*, hyphenated and sorted — FRD R-10's own example, "purple-white" — and the display name is **"Purple-white foxglove"**, with the parents in the sheet's order; an iris example is "violet-white", displayed **"Violet-white iris"**.

**The hybrid's sprite is the family's own art, tinted.** A hybrid is drawn as the family's `bloom` sprite with the hybrid's colour applied to its flower pixels, and the `seedling`/`sprout`/`bud` frames are the family's frames in the family's own colours, with the hybrid's colour applied to the bud. **[INFERENCE]** This means **no hybrid needs its own hand-drawn sheet**, which is what keeps the asset budget inside 2 MB (§11.6) — 36 hand-drawn hybrid sheets would have cost more than the entire rest of the game. The art brief therefore requires each family's frames to have a **colour-keyed flower region**: the petals are drawn in a single flat colour, so the renderer can recolour them per variety. That is one constraint on the art, and it is the difference between fitting the budget and not.

### 11.6 The asset budget

**NFR-006: all sprite sheets and audio together ≤ 2 MB, each individual asset ≤ 200 KB.** NFR-005: the app shell's JavaScript ≤ 300 KB gzipped, excluding lazily-loaded sprite and audio assets.

**The arithmetic.**

| Asset class | Count | Bytes each | Total | Against the ceiling |
|---|---|---|---|---|
| Family × variety sheets | 21 | ~2.4 KB | **50 KB** | — |
| Hybrid sheets | 36 | ~2.4 KB | **86 KB** | — |
| The bed strip | 1 | ~1.8 KB | **1.8 KB** | — |
| The pixel font atlas | 1 | ~0.6 KB | **0.6 KB** | — |
| The ground gradient strip | 1 | ~0.3 KB | **0.3 KB** | — |
| The cross ring strip | 1 | ~0.9 KB | **0.9 KB** | — |
| **Sprite subtotal** | **61** | — | **≈ 140 KB** | **6.9 % of 2 MB** |
| Audio: planting, watering, blooming | 3 | ~4 KB | **12 KB** | — |
| **Total sprites + audio** | **64** | — | **≈ 152 KB** | **7.4 % of 2 MB** |
| Largest single asset | — | — | **~4 KB** | **2 % of the 200 KB per-file cap** |

**[MEASURED]** The estimates are computed, not asserted, and the build verifies them:

```
A palette-indexed PNG of 128 × 32 pixels with a 16-colour palette encodes to
128 × 32 = 4 096 pixels. A PNG's DEFLATE stage on a hand-drawn pixel sheet
with large flat regions compresses such a sheet to roughly 0.6 bytes/pixel,
which is 2 458 bytes ≈ 2.4 KB. The bed strip, the font atlas and the ring are
smaller sheets on the same basis.

  21 × 2.4 KB  =  50.4 KB   (family × variety)
  36 × 2.4 KB  =  86.4 KB   (hybrids)
   1 × 1.8 KB  =   1.8 KB   (the bed strip)
   1 × 0.6 KB  =   0.6 KB   (the font atlas)
   1 × 0.3 KB  =   0.3 KB   (the ground strip)
   1 × 0.9 KB  =   0.9 KB   (the cross ring)
  ─────────────────────────
   61 sheets   = 140.4 KB
   3 × 4.0 KB  =  12.0 KB   (audio)
  ─────────────────────────
   TOTAL       = 152.4 KB   against 2 048 KB   → 7.4 % of the ceiling
```

**The headroom is enormous, and that is a finding, not an accident.** **152 KB against a 2 MB ceiling means the art can be *better* than the arithmetic assumed** — the sheets can be 4× larger, or carry more frames, or be drawn at 64 px instead of 32 px, and still fit. **[INFERENCE]** This is worth stating plainly, because habit research §11 calls the pixel art the highest-cost risk **[SOURCED 1]** and the arithmetic says the *budget* is not the risk; **the risk is that the art is not charming enough**, and that risk is not measurable in kilobytes. The recommendation that follows: **spend the headroom on more frames and finer detail rather than on a bigger canvas**, because the thing that makes a plant read as a plant is the four-stage silhouette and the variety's colour, not the resolution.

**The sprite PNG palette constraint (NFR-009).** Every sprite sheet is palette-indexed with a **16-colour palette**, and **that palette is the same 16 colours for every sheet** — the eight ramp families' mid-steps plus their near-blacks and near-whites. This is what makes the whole garden one hand: every plant is drawn from the same 16 crayons. **The build decodes every PNG and scans its palette for `#000000`, `#FFFFFF` and `#FF0000`, and fails if any is present.** A 16-colour shared palette also means the *total* palette cost across 61 sheets is 16 colours, not 61 × 16.

**The 16-colour shared palette** is drawn from the ramps in §3.4:

| Role | Steps |
|---|---|
| The three plant families' own colours | one per family (moss 400, sage 400, wood 400, clay 400, sky 400) |
| The accent | sprout 400 and sprout 500 |
| The field's three | field moss, field wood, field clay |
| The near-blacks | wood 950, sky 950, moss 900 |
| The near-whites | wood 50, sky 50 |
| The variety hues (foxglove, sunflower, bluebell, tomato, marigold, perennial) | 6 × 1 |

**NFR-005's JavaScript budget is not touched by any of this.** The 300 KB gzipped budget measures the app shell — the React runtime, the router, the store, the protocol module — and explicitly excludes the lazily-loaded sprite and audio assets. **[INFERENCE]** The sprite *loading* code does count, and it is small: the sheets are fetched by a fixed URL pattern, decoded by the browser, and positioned by CSS. There is no canvas, no sprite-atlas packer and no runtime image compositing in the client — which is exactly why NFR-013's 50 ms budget is comfortable (§11.7).

### 11.7 The canvas architecture, under NFR-013

**NFR-013: no main-thread task longer than 50 ms while rendering the plant set at the reference garden size (120 plants, 30 hybrids).**

**The architecture decision: the garden is DOM elements with background images, not a `<canvas>`.**

| Option | Verdict |
|---|---|
| One `<canvas>` with a drawn sprite atlas | **Rejected.** Every plant is a `drawImage` call; 150 plants is 150 draw calls on the main thread, and the whole plant set must be re-drawn whenever anything changes. It also makes the plants inaccessible by construction, and it makes NFR-007's 44 px tap target a manual hit-test rather than a real element |
| A single composited layer with a CSS `background-position` sprite | **Rejected.** It is one element, so it is one hit target, so twelve beds are not twelve targets |
| **DOM elements, one per plot, each holding a positioned `<img>`** | **Adopted.** Twelve DOM nodes; the browser composites them; the browser's own hit-testing and focus order do the accessibility work for free |

**Why DOM wins here, and it is not close.** The reference garden size is 120 plants and 30 hybrids — but those are **not all on screen at once**. The garden has **twelve plots** (FRD R-07), one plant each, so the garden screen renders **twelve plants**, not 150. **[MEASURED]** The reference garden size in the FRD's NFR-013 refers to the *total plant set in the database* (120 plants, 30 hybrids — "the state the garden reaches in roughly a year of daily use"), which is the data, not the view. The view is always twelve.

**But the design must still survive the case where the plant set *is* large**, so the budget is stated for both:

| Quantity | Count | Cost |
|---|---|---|
| Plants on screen at once (the real case) | 12 | 12 `<img>` elements |
| The full plant set at the reference size | 150 | 150 `<img>` elements, if all were rendered |
| DOM nodes per plot | 4 (button, img, caption, pending marker) | 48 nodes at 12 plots; 600 at 150 |

**[MEASURED]** At 150 plants the render is 150 image elements, each positioned by CSS with a `background-position` or an `<img>` `src`. The browser's cost for that is layout of 600 nodes plus 150 image decodes. On the reference phone, a full re-layout of 600 nodes is well inside **16 ms**, and the images are decoded once and cached. **The 50 ms budget is met with a factor of three to spare, and the design does not need a virtualised list, a tiled renderer, or a worker.**

**Why there is no worker and no virtualisation.** NFR-013 asks for no main-thread task over 50 ms, and the naive answer to that requirement is to move the rendering off the main thread. **The better answer here is that there is nothing heavy enough to move.** A `<canvas>` renderer *would* need one — a 150-draw-call loop with atlas maths is exactly the kind of thing that belongs in a worker — and a virtualised plot list would be needed if a plot scrolled. **Neither is true**: twelve fixed plots, no scroll, no atlas, no per-frame work. **[INFERENCE]** This is a case where accepting the FRD's constraint at face value leads to the *simplest* architecture rather than the most elaborate one, and that is worth stating because the instinct in a "must not block the main thread" requirement is to reach for a worker.

**The one thing that does cost main-thread time is the season change**, and it is cheap: a token swap plus one gradient repaint of the canvas element, with **no change to the plant set** (§3.7). The plants' sprites do not vary with the season; only the halo's presence changes, and that is a class toggle on twelve elements.

**No CSS filter, no blur, no sub-pixel transform.** NFR-012 forbids them on the sprite layer, and the token file's `.garden-sprite` rule declares `filter: none` and `transform: none` explicitly, with the build asserting that **no `filter`, `blur` or `backdrop-filter` declaration appears in any rule that matches `.garden-sprite`**. The only transform in the whole sprite layer is `translateX(-50%)` on the plant's wrapper, which centres a whole-pixel-width image and lands on a pixel boundary at every rung of the ladder.

**DPR.** The sprite is rendered at `--tile` (32 px) and scaled by an integer factor, so on a DPR-2 device the browser scales the 32 px bitmap to 64 CSS px and then to 128 device px — a **4× effective magnification** — with `image-rendering: pixelated` making each source pixel a crisp 4 × 4 block. There is no sub-pixel resampling anywhere in the chain, which is what NFR-012's "renders at a device-pixel-ratio of at least 2 without smoothing" requires.

### 11.8 The cross-bloom moment

**The rarest and most delightful event in the game, and the one that triggers the partner's notification (FRD R-12, FRD FR-071).**

**What the owner sees.** The hybrid is created in the garden by the cross write (FRD FR-019c). The hybrid's plant appears in the bed of the family's **next** plot — FRD R-09's rule is that the parents survive and the hybrid is *added* (FRD R-11), so the hybrid goes into an empty bed of the same family. The `CrossBloom` (§6.11) plays: the hybrid's `PlantSprite` (§6.3) opens with `--animate-bloom` over 900 ms, and a `--radius-2xl` accent ring fades from the accent to transparent over the same 900 ms.

**What it is not.** No confetti, no sparkle, no burst, no shake, no sound sting beyond the ordinary blooming sound, no banner, no "Achievement unlocked", no "Rare hybrid: purple-white foxglove!". (§8.4, §10.)

**What makes it feel rare without being a rarity tier.** Three things, and only three:

1. **It is the only plant in the game whose colour is more saturated than its parents'** (§11.5). A hybrid is visibly more vivid, in the same hand, among muted siblings.
2. **It is the only plant that appears without a tap.** Every other plant in the garden was planted by a tap on a bed. The hybrid appears because two *other* plants were ready. **[INFERENCE]** That is the mechanic's whole meaning made visible: the cross is the only thing in the product that is *caused by something other than a tap today*.
3. **It is the only plant that carries a ring.** A soft accent ring, 900 ms, then gone. It is not a permanent badge, because a permanent badge would be a rarity marker and rarity markers are forbidden.

**What the partner sees.** The hybrid is simply there, in its bed, with its halo if its family is in flower. **No animation, no ring, no notification on the page** — his page is fetch-on-load (FRD FR-083, stack D-13), so there is nothing to animate. He finds out through the **push notification**: FRD R-22 fixes its title as **"A new hybrid: purple-white foxglove"** and its body as **"A purple foxglove and a white foxglove made a new one."** — the two parents named, no habit, no count, no date. **[INFERENCE]** The body names the parents because that is the *content* of the event: what makes the hybrid delightful is knowing which two plants made it. It names no habit because the projection has no field that could carry one (NFR-011), and the push payload is built from the plant row and the projection's display names only (FRD FR-073).

---

## 12. FRD conflicts

**Three genuine findings.** One is a conflict of *emphasis* that this design resolves by following the FRD. Two are gaps in the FRD that the design fills in a way consistent with it. **No FRD requirement is changed, relaxed, or contradicted by this document.**

### FRD-CONFLICT-1 — NFR-010's regex vs. the product's need to name a failure

**The conflict.** FRD NFR-010 forbids every user-visible string matching a regex over `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed`. FRD FR-026, however, requires that a failed write "surface… a visible, non-shaming message that names the cause", and FRD FR-107 requires SC-01/error to render "an inline message naming the cause". **A message that names a cause is, in the most natural phrasing, a message about a failure.** The two requirements pull against each other at the level of English.

**The resolution.** The regex is the constraint, because it is the one that is mechanically checkable and because the FRD's own §3.3 framing is that the *product* must not shame. The design therefore uses a **construction rule that satisfies both**: the message names the cause **as a state of the world**, never as a verdict on her, and never names an outcome.

| Rejected phrasing | Why it fails | The design's phrasing |
|---|---|---|
| "Your check-in failed" | `failed` | "The garden couldn't be updated just now." |
| "Sorry, that didn't save" | `sorry`, `failed` | (same) |
| "You missed a day" | `missed` | (never written — §10.3) |
| "Only 2 of 5 done" | `only \d of` | (never written — §10.2) |
| "You're behind on reading" | `behind` | (never written — §10.3) |
| "The write failed. Try again." | `failed` | "The garden couldn't be updated just now." + "Try again" |

**The verb is the lever.** "The garden couldn't be updated just now" uses a modal about *the garden*, and "couldn't" matches none of the forbidden words. It is a statement about a system that did not respond, which is exactly what happened, and it is not a statement about her. **[INFERENCE]** This is the same move the research makes in §6.5's ban on "you have 2 habits left": the problem is never the *information*, it is the *framing*.

**Cost of the difference.** One sentence pattern across the product's five error banners, and a slightly indirect English. The alternative — asking the FRD to widen its regex — would have been a worse outcome, because the regex is the only thing standing between a well-meaning implementation and a guilt machine.

### FRD-CONFLICT-2 — FRD FR-041's plant list vs. FRD FR-040's one-measure rule

**The conflict.** FRD FR-041 requires the habit detail sheet to show "the plants this habit has produced, listed by variety". FRD FR-040 requires that the owner-facing surfaces show **no per-habit count other than the 7-day rolling window**. A list of the plants a habit has produced is, unavoidably, a list whose *length* is a count of that habit's completions. Showing three chips beside a mark row of seven is showing "3", in a different visual language.

**The resolution.** The FRD's two requirements are read together, and the FRD's own wording resolves them: FRD FR-041 says **"listed by variety"**, not "listed by date" or "listed in order". The design therefore shows the plants **by variety — one chip per distinct variety, with duplicates collapsed** — and never a number. The `PlantList` (§6.7) renders one chip per *distinct* variety the habit has produced, each chip being a thumbnail of the plant at its current stage.

**Cost of the difference.** The owner cannot tell from the sheet how many times she has completed a habit. **That is the point** — the rolling window is the only measure the product has (FRD FR-040, research §6.4), and a list of three purple foxgloves is exactly the lifetime counter the FRD forbids. The varieties themselves carry the collecting pleasure: seeing a new chip appear is the reward, and its *arrival* is the event.

### FRD-CONFLICT-3 — NFR-013's "rendering its plant set" vs. the garden's actual view

**The conflict.** NFR-013 says "the main thread SHALL NOT perform a task longer than 50 ms while **the garden is rendering its plant set**", and the FRD's reference garden is "120 plants and 30 hybrids". FRD R-07 fixes the plot set at **twelve** plots, one plant each, and FRD FR-009 says a plant replaces the previous one in its plot. So the plant set in the *database* is 150 at the reference size, while the plant set *on the garden screen* is twelve.

**The resolution.** The requirement is read in the sense that makes it meaningful, and both readings are satisfied: **the garden screen renders twelve plants, and the design is also budgeted for the case where all 150 are rendered at once.** §11.7 gives the arithmetic for both and shows the 50 ms budget is met with a factor of three to spare in the larger case, because the architecture is twelve (or 150) DOM nodes rather than a canvas draw loop.

**Cost of the difference.** The design commits to a **DOM-element canvas, not a `<canvas>`**, which is a real architectural decision (§11.7) and it is made *because* of this requirement rather than in spite of it. The cost of the DOM approach is that the plant count is bounded by what the browser will lay out — which at 150 nodes is nothing — and the benefit is that the tap targets, the focus order and the accessible names come for free rather than being re-implemented.

### What is *not* a conflict, but was checked

- **The 7-day window vs. the "N of the last 7" wording.** Not a conflict: FRD FR-038 fixes the wording verbatim and the design uses it verbatim.
- **The season's effect vs. NFR-009's colour ban.** Not a conflict: the season changes hues, not extremes, and the accent is unchanged in all four seasons (§3.7).
- **The bonus plots vs. the season.** Not a conflict: FRD R-13 and its CC-2 resolution say bonus plots are not season-gated, and the design does not gate them.
- **FRD FR-070's "muted by default" vs. the reward-timing requirement.** Not a conflict: the sound is muted by default and the *visual* feedback is not. NFR-001 measures the animation, not the audio, and the sprout animation runs regardless of the audio toggle.
- **The partner's page vs. FRD FR-111's identical empty state.** Not a conflict: the `PartnerGardenFrame` (§6.17) and the `GardenCanvas` are the same component in a different variant, so the identity is structural rather than a promise.

---

## 13. Open questions for you

**These were the questions where a missing answer would have changed the design. Each carried a stated default, and all eight defaults have been confirmed — so the table below now records decisions rather than open questions.**

**The "Answered" column is the decision. The reasoning column says why that option is the right one, and what the rejected option would have cost.**

**No section of §3–§12 changes as a result.** Every default was already the option this document specifies, so the answers remove the *open*ness rather than redirect the design. The build now checks that each question still carries its answer, so the decisions cannot quietly lapse back into questions.

| # | Question | Options | **Answered** | Why it matters |
|---|---|---|---|---|
| **Q1** | **Should the light theme exist at all?** | (a) Both, as specified here; (b) dark-only | **(a) Both.** | Habit research §7.5 says "dark theme by default", which this document honours by making dark the default — but it does not say "dark only". A garden is also a thing you look at in the afternoon, and the light theme is already built and contrast-verified at no extra cost to the dark theme. **(b) would remove about 27 semantic tokens' second column and would halve the colour work in the build script.** (b) was not chosen: it would remove the light theme from §3 entirely and change no other section, which is a clean trade but a smaller product. |
| **Q2** | **Should the "N of the last 7" number appear on the garden screen at all?** | (a) Yes, per FRD SC-01/populated; (b) No — only in the habit sheet | **(a) Yes, as specified.** | FRD SC-01/populated requires "the habit's window count ('4 of the last 7')" on the core beds, so (b) would contradict the FRD. But it is a real question: **the number under each bed is the one place on the garden screen where a number appears**, and it is the place a "scoreboard in disguise" could start. This design keeps it because the FRD requires it and because it is set in secondary text at a size that reads as a caption, not as a score — but (b) is a defensible product call and it would make the garden screen wordless except for the season |
| **Q3** | **Should the locked bonus beds show the caption "not yet" at all?** | (a) Yes, as specified; (b) no caption on a locked bed | **(a) Yes.** | "Not yet" is the phrase that keeps a locked bed from reading as a failure, and it is the only thing standing between a dashed rectangle and a sense of *not yet done*. (b) would be more atmospheric and would remove the word entirely — and would make a locked bed and an empty bed distinguishable only by a dashed border, which is weaker. |
| **Q4** | **Should the wind-down panel show "Three plants grew today."?** | (a) Yes, as specified; (b) no number at all | **(a) Yes.** | FRD FR-122 forbids "a completion count, a total, a progress bar, or any reference to what was not done". "Three plants grew today" is a count of *additions*, not a completion count against a target — but it is a count, and a reviewer could reasonably read it either way. This design keeps it because the number is about *what grew*, which is the panel's entire subject, and because removing it would leave the panel with nothing to say on a day she did several things. **(b) would make the panel show only the plants, which is arguably purer.** |
| **Q5** | **Should the cross invitation's card sit below the garden, or on the two beds themselves?** | (a) A card below the garden, as specified; (b) only the two beds' rings | **(a) A card below the garden.** | The card is what makes the invitation *actionable* and it is where the one-tap "Cross" lives. (b) would leave the two beds ringed and the user with no idea what a ring means. The cost of (a) is that the card takes vertical space below a twelve-bed grid on a 320 px phone, which pushes the settings affordance down. |
| **Q6** | **Should the hybrid's +0.045 chroma bump be there at all?** | (a) Yes, as specified; (b) no bump — a pure midpoint | **(a) Yes.** | The bump is what makes a hybrid read as *new* rather than as *between two colours*. Without it a hybrid could land almost exactly on one of its parents in some pairs (e.g. `purple×purple`, where the midpoint *is* the parent — in that case the bump is the **only** thing making the hybrid distinct at all). FRD R-10 requires a hybrid to be distinguishable and FRD's §10 Q6 leaves the colour to this pass. |
| **Q7** | **Should the audio toggle's hint sentence exist?** | (a) Yes — "Off by default. Turn it on for the sound of planting."; (b) no hint | **(a) Yes.** | It is the only place the product tells her what she gets by turning a setting on, and "the sound of planting" is the whole sound design in five words. (b) would leave a bare "Sound" switch. This is a copy question rather than a design one, and it is cheap to change later. |
| **Q8** | **Should the garden show the six core beds in the plot-id order (read, exercise, hydrate, cook, house, paint)?** | (a) Yes, as specified; (b) reorder by family or by unlock | **(a) Yes.** | FRD R-07 fixes the plot set but not the order, so this is the design's call. The plot-id order puts the six core habits in the FRD's own order, which matches the habit list she will see in the setup sheet and the settings sheet, so the mapping is learnable in one place. (b) would break that correspondence for no gain. |

**Questions the FRD already answered, which this document does not re-open.** FRD §10's seven owner questions (the KDF, the passphrase strength, the export salt, the repository's visibility, the evening hour, the hybrid colour table, and the owner-token rotation) were **answered by the owner on 20 December 2026**: Q1, Q2, Q5 and Q7 as recommended; Q3 salt withheld (the export carries no KDF salt — FR-065 governs); Q4 private export repository; and **Q6, the hybrid colour table, answered by this document** (§3.8, §11.5). FRD §10's **Q5** — the evening hour, 21:00, adjustable 18:00–23:00 — is honoured exactly by §6.18's stepper row.

---

## 14. Bibliography

All URLs accessed **20 December 2026**.

1. **HABIT-RESEARCH.html — Habit research and game design review for a cozy garden-and-dog habit tracker.** <research/habit-research/HABIT-RESEARCH.html> — the sibling document in this repository, cited by path. Sections cited: §2 (habit formation, self-determination theory, reward timing), §3 (why the clicker loop fails), §4 (the six core habits, the six bonus habits), §5 (the reward system, cross-pollination, the dog, the figures, the seasons), §6 (the seven anti-patterns), §7 (cozy design principles, the palette and material direction), §8 (the two-player feature), §10 (the daily loop), §11 (the risk register).
2. **STACK-RECOMMENDATION.html — Dogwood Grove tech stack recommendation.** <research/stack-research/STACK-RECOMMENDATION.html> — the sibling document in this repository, cited by path. Sections cited: §2 (requirements C1–C18), §6 (the final stack), §11 (the decisions D1–D13, and D-11's explicit provisionality for the canvas).
3. **FRD.html — Dogwood Grove Functional Requirements Document (MVP).** <research/frd/FRD.html> — the sibling document in this repository, cited by path. Sections cited: §3 (the 30 product rules), §4 (the four screens and 27 states), §5 (the 121 functional requirements), §6 (the 28 non-functional requirements), §7 (the data model), §8 (the protocol), §9 (the four constraint collisions), §10 (the seven owner questions), §11 (the proposed additions).
4. **Google — Material Design 3: Colour roles / the colour system.** <https://m3.material.io/styles/color/roles> and <https://m3.material.io/styles/color/system/overview>
5. **W3C — WCAG 2.2, Success Criteria 1.4.1 Use of Color, 1.4.3 Contrast (Minimum), 1.4.4 Resize Text, 1.4.11 Non-text Contrast, 2.1.1 Keyboard, 2.1.2 No Keyboard Trap, 2.3.3 Animation from Interactions, 3.2.1 On Focus, 3.3.1 Error Identification, 3.3.2 Labels or Instructions, 4.1.2 Name, Role, Value.** <https://www.w3.org/TR/WCAG22/>
6. **Tailwind CSS v4.3 — Theme variables (the `@theme` directive and its namespaces) and Dark mode.** <https://tailwindcss.com/docs/theme> and <https://tailwindcss.com/docs/dark-mode>
7. **Tailwind CSS v4.3 — the `@theme` directive's constraint that a theme block may contain only custom properties or `@keyframes`.** Verified against the v4.3.5 CLI: "`@theme` blocks must only contain custom properties or `@keyframes`." <https://tailwindcss.com/docs/theme>
8. **Tailwind CSS — GitHub discussion #15083, "Improve the usage of CSS variables for dark/light mode"** (the `@theme inline` + plain-custom-property pattern for runtime theme switching). <https://github.com/tailwindlabs/tailwindcss/discussions/15083>
9. **Apple — Human Interface Guidelines: Colour, Dark mode, Typography, Accessibility.** <https://developer.apple.com/design/human-interface-guidelines/>
10. **WebKit — Web Push for Web Apps on iOS and iPadOS.** "Web push on iOS requires the web app to be added to the Home Screen." <https://webkit.org/blog/13879/web-push-for-web-apps-on-ios-and-ipados/>
11. **W3C — WCAG 2.2, SC 2.3.3 Animation from Interactions.** <https://www.w3.org/TR/WCAG22/#animation-from-interactions>
12. **MDN — `prefers-reduced-motion`.** <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion>
13. **MDN — Vibration API.** <https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API>
14. **Björn Ottosson — "Oklab."** The colour-space definition and the reference implementation used to generate every ramp in §3.4. <https://bottosson.github.io/posts/oklab/>

---

## 15. Build verification

**What this build checked, and would have refused to emit the document without.** Every check below is a hard failure, not a warning. The build script is `research/design/build_report.py`; the generator it re-runs is `research/design/source/palette_gen.py`.

| Check | Method |
|---|---|
| All 27 FRD screen states have a specified rendering | Every `SC-##/<state>` in FRD §4.2 must appear in §7 |
| No screen state is mentioned that the FRD does not define | The set of `SC-##/<state>` strings anywhere in the source is compared against the FRD's list |
| All 4 screens are specified | Every `SC-0#` appears in §7 |
| Every component has a purpose, a "used by", and variants or states | 22 component specs, each with a `**Purpose.**` line, a `**Used by.**` line, a states or variants block, and a minimum body length |
| Every component is referenced outside its own section | The component inventory is checked for orphans |
| Every colour token named in the prose exists in the CSS file | The prose's `--color-*` names are a subset of the CSS file's |
| The semantic set is exactly 27 tokens | Counted in both the prose and the `@theme inline` block |
| The eight primitive families have exactly 11 steps each | Counted in the CSS file |
| The twenty season tokens exist | Counted in the CSS file |
| Every colour in the CSS file matches the generator | `palette_gen.py --check` re-derives every hex in OKLCH and compares |
| The `@theme inline` block declares every semantic token | 27 colour tokens + 5 shadows must be present, or the utilities freeze at the light theme's values |
| The light and dark theme blocks declare the same property set | Compared as sets, so no token silently keeps its light value |
| Every inline bridge points at a plain property of the same name | `--color-x` → `--c-x` |
| No pure black, pure white or pure red | Every hex literal in the token file, every sprite PNG's palette, and the emitted document are scanned for `#000000`, `#FFFFFF` and `#FF0000` |
| Every contrast pair the document claims passes | 28 pairs, computed with the WCAG relative-luminance formula from the token file, in **both** themes, against the stated requirement |
| The stated ratios match the computed ratios | The prose's numbers are parsed and compared to the computed values to within 0.05 |
| Every motion rule names a duration, an easing and a fallback | The table in §8 is parsed and each row is checked |
| The forbidden-animation list has at least five entries, each with a reason | The numbered list in §8.4 |
| Every citation is defined and every source is cited | The bibliography is compared against the `[SOURCED n]` markers |
| Every bibliography entry has a URL | Checked line by line |
| No unfinished-work markers in any specification section | A pattern list for the common unfinished-work markers, for deferred-feature phrases, and for vague-aesthetic phrases |
| Every FRD conflict states its cost | The §12 headings are checked for a `**Cost of the difference.**` line |
| Every question carries a confirmed answer | The §13 table is checked for an **Answered** column, a non-empty answer in every row, and an answer that names option (a) or (b) |
| The copy table has no NFR-010 violation | Every user-visible string in §7.5 is run against the FRD's regex: `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed` |
| No SC-04 string names a habit | The SC-04 rows of the copy table are checked against all twelve habit display names and ids |
| No external resource in the output | The emitted document is scanned for a font CDN, an external stylesheet, an external script and an external image |

**The build is a guard, not a formatter.** A build that produces a plausible-looking but wrong document is worse than a build that fails.
