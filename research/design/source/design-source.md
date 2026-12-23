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

**A golden-hour farmyard.** Not a dashboard, not a checklist with a skin on it — a small hand-made farmyard in refined pixel art, the kind of place a cozy farming game opens on. A farmhouse stands at the top of the screen with its windows warm. A porch on its left-front corner has a bench, and on the bench sits her partner, the one who visits the garden and never sees the habits. A dog house with a flower box stands on the right. Down the middle runs a sand path, and on both sides of the path the plots are **cut into the lawn** — soil in grass, the way a real bed is dug, never a box laid on top of it. Each plot holds one plant, a lantern post on the path side and a small wooden plank with the habit's name. And on the path walks **her own figure**: when she scrolls, she strolls to the middle of the screen; when she taps a plot, the plant answers at once and she walks over and waters it.

**The register is a Stardew-like farming game, warm and soft.** That means refined pixel art: a 32 px plant tile, colour outlines (a darker shade of the thing's own hue, never black), one fixed light from the top left, flat palette colours, and the whole scene on one integer pixel grid. The palette is warm and alive — sunlit grass, tilled soil, honey wood, a sand path, terracotta and painted-teal roofs — and the clock lights it: a pink-cool morning, a plain bright day, a golden hour, and a blue night with the lanterns lit and her figure carrying a hand lantern. The reward is not a badge on a counter; it is the bloom itself, and the darker, watered soil around it that says *today is done*.

**The interface lives in the picture.** The season is a word on a small sign on the house. The habit's name is on its plank. The one piece of information that is not in the scene — the collection of what she has grown — is a single small paper note on the porch, "View collection", that opens a swipeable carousel. The house door opens Settings. Sheets, banners and toasts are paper and wood. Every word is real text in the platform's rounded system face; none is drawn in pixels. Nothing in this product may ever look like it is being scored, and nothing in it may ever look losable: the garden never dies, no plot is ever empty in a way that reads as failure, neither figure is ever sad, absent or reacting to a missed day, and there is no state of the interface in which the yard looks worse because she had a bad week.

**This direction replaces the first one.** The first pass of this document drew "a garden at dusk, seen through a lit window": a muted field on a dark page with plots as bordered beds in a grid. The owner reviewed it and redirected it on 21 December 2026 — the plots stood out from the grass instead of sitting in it, the interface had no personality, and the world was too dark and too muted. §2.4 records what changed and what did not.

---

## 2. Heritage

### 2.1 What carries over from the research document's §7.5 palette direction

Habit research §7.5 sets a working direction "to be validated in a dedicated UI/UX pass" **[SOURCED 1]**. This pass validated it, and the owner's art-direction review then moved it. The table records each research line and where it stands now:

| Research direction **[SOURCED 1]** | What this document does with it | Where it lands |
|---|---|---|
| "Muted, desaturated field palette — moss, sage, weathered wood, clay, overcast sky" | **Moved by the owner.** The field is still made of named materials, one primitive ramp family each — `--color-grass-*`, `--color-soil-*`, `--color-wood-*`, `--color-sand-*`, `--color-clay-*` — but warmer and livelier: the owner found the muted field drab. The materials are the yard's own: lawn, tilled soil, posts and planks, the path, the roofs. | §3.4 |
| "one saturated accent reserved for new growth (the moment a plant sprouts) so the reward moment is the brightest thing on screen" | **Moved.** In a warm, lit scene the brightest thing is the bloom, so the reward is the plant's own colour and the watered soil around it. The UI accent is a deep teal (`--color-brand`), the colour of the painted trim, used for buttons, the focus ring and a present mark — never for the reward. | §3.5 |
| "No pure black, no pure white, no pure red" | **NFR-009 made absolute.** The darkest ink is `--color-wood-950`, the lightest paper `--color-sand-50`. The build scans every hex in the token file *and* every sprite PNG's palette and fails on `#000000`, `#FFFFFF`, `#FF0000`. | §3.3, §11.6 |
| "Ambient, looping, non-intrusive audio. Muted by default with a persistent toggle" | The audio toggle is a `SettingRow` on SC-03, default off, persisted in `localStorage` per FR-070. | §6.18, §8.6 |
| "Dark theme by default" | **Moved by the owner.** The theme follows the clock: four lighting bands chosen once on page load, light chrome in the morning and day bands, dark chrome at golden hour and night. She opens the app at night, and at night it is dark — but by day the yard is daylight. A Settings row lets her pin "always day" or "always night". | §3.2, §3.10 |

### 2.2 What is derived fresh

| Element | Why it had to be derived | Where |
|---|---|---|
| The eight OKLCH ramps and their hues | The owner named the look; nothing named the hues. Grass sits at H 128°, soil at H 55°, wood at H 68°, sand at H 88°, clay at H 40°, teal at H 195°, lantern at H 82° and dusk at H 270°. | §3.4 |
| The four season palettes and ground tile sets | FRD R-13 makes the season change the world's backdrop. Each season re-steps the five field ramps, and each gets its own ground tiles and a few props. | §3.7, §11.2 |
| The four lighting bands | The owner chose clock lighting. The bands are tints over the scene, not redrawn sprites. | §3.10 |
| The plant-family variety colours and the cross-colour derivation | FRD R-08 and R-10 fix the *rule*; the research fixes the *names*. Unchanged by the art review. | §3.8, §11.5 |
| The yard layout, the scale ladder and the plot frame | The owner sketched the layout; the numbers are this pass's work. The 32 px plant tile (stack D11) is kept. | §11.1, §11.3 |
| The two figures | FR-090 now admits the owner's figure and the partner's figure; their look and behaviour are specified here. | §6.23, §6.24 |
| The rolling-window indicator's form | FRD R-06 fixes the number; research §6.4 and §6.7 forbid the framings; the form is this document's hardest component. | §6.5 |

### 2.3 What is explicitly **not** carried over

- **No separate brand identity.** There is no logo, no wordmark, no accent bar. The app's mark is the yard itself.
- **No notification-badge pattern.** A dot with a count on a corner is a pressure signal.
- **No "streak", "points", "level" or "progress" language anywhere**, including in variable names the design implies. §10 lists the prohibitions.
- **No collection meter.** The collection shows what she has found and nothing about what she has not: no "N of M", no empty silhouettes.

### 2.4 The art-direction review of 21 December 2026

The owner reviewed the first direction against two rendered mock-ups (refined pixel art and flat vector illustration) and chose refined pixel art. The decisions, each recorded where it lands:

| Decision | Where |
|---|---|
| Plots are soil cut into the lawn, one plant per plot with a little soil around it, no box, no border, no halo | §6.2, §11.3 |
| The yard follows the owner's sketch — farmhouse, porch with the partner, dog house, centre path, plots both sides — and scrolls vertically | §6.1, §7.1, §11.3 |
| Her figure is the player: walks to the middle of the screen when scrolling stops, walks over and waters a tapped plot, carries a lantern at night | §6.23, §8.2 |
| The partner's figure sits on the porch bench | §6.24 |
| Clock lighting in four bands; Settings and dev-mode overrides | §3.10, §6.18, §6.28 |
| Seasons as ground tile sets and props | §3.7, §11.2 |
| Info lives in the scene: the season sign on the house, the name planks, one "View collection" note; the window count leaves the yard | §6.4, §6.8, §6.25, §7.1 |
| The collection carousel, one card per variety found | §6.26 |
| Real text everywhere in `ui-rounded`; no pixel font | §5.1, §11.4 |
| Gentle motion: a walk cycle, a blink, a lantern pulse, a sway as she passes | §8.2 |
| Eight warm families with a teal UI accent; lantern gold for light only | §3.4, §3.5 |

---

## 3. The colour system

### 3.1 The model

**A semantic-role system over eight primitive ramp families, with one UI accent, four season palettes and four lighting bands.** The structure is:

```
PRIMITIVE  (8 families × 11 steps = 88 raw values, + 20 season variants,
            + 4 band tints, + 3 scene values)
   ↓  hue fixed per family; chroma and lightness ramped
SEMANTIC   (27 tokens, theme-resolved)
   ↓  components read ONLY these (the yard also reads season, band, scene)
COMPONENT  (none — components use semantic tokens directly)
```

**Why a role system and not a proportion rule.** The interface has more mutually exclusive visual states than a 60/30/10 split has slots: locked, empty, planted, watered, in flower, dormant, pending, rolled back, offline, wind-down. A proportion model cannot express *which* of these is which; a role system can, by giving each a named token. **No percentage ratio appears anywhere in this document**, and none is used as an allocation rule. The underlying lesson — one dominant colour, one support, one small accent — survives as a review heuristic for screen composition only (§10).

**Why eight families and not three.** Material 3 limits *brand roles* to three plus an error role **[SOURCED 2]**, and this system sits above that guidance. A yard is made of *materials*, and materials are not interchangeable: grass, soil, wood, sand and clay each carry a distinct meaning (the lawn, the bed, the posts and planks, the path, the roofs), and the season re-steps all five. Teal is the painted trim and the UI accent, lantern is light, and dusk is the night and the quiet states. Collapsing them into "primary / secondary / neutral" would make each season a new hue set — a different application rather than the same yard in a different month.

**The one deviation from Material's role count, stated.** This system's eight families are not all brand roles: five are material families that never appear as an action colour, one (lantern) is light and never text, one (dusk) is the night and the quiet states. The **accent** count is one: teal.

### 3.2 The two themes, and the clock

Hue never changes between themes. Only lightness and chroma move, and they move in opposite directions: **a dark surface needs a lighter accent; a light surface needs a darker one**. This is Material 3's parity mechanism — `primary` is `primary40` in light and `primary80` in dark **[SOURCED 3]**.

| Role | Light | Dark | Note |
|---|---|---|---|
| Page canvas | `#e7dfcc` | `#0c101c` | Sand by day; the night sky after golden hour. |
| Raised surface | `#f4f0e6` | `#171d31` | Sheets and cards: paper. |
| Sunken surface | `#d7c9aa` | `#252e4d` | The carousel's card well, the mark row's track. |
| The accent | `#006a6a` | `#37a8a8` | The same teal, two lightnesses. |
| Text primary | `#190e03` | `#f4f0e6` | Wood ink by day; paper-white by night. |

**Which theme is on screen is the clock's decision.** On page load the page reads the local time of the device it is on and picks one of four lighting bands (§3.10). The morning and day bands write `data-theme="light"`; the golden and night bands write `data-theme="dark"`. The choice is made once and never changes while the page is open — there is no timer, no re-check and no polling (invariant 1). The partner's page uses the partner's own device clock, because the band is a property of the viewer's evening, not of hers.

**Why the clock and not a fixed dark default.** Habit research §7.5 asked for a dark default because she uses this on a phone, often at night **[SOURCED 1]**. That still holds — at night the page *is* dark. But the owner's review found the dark-by-default yard gloomy by day. Following the clock keeps the night use case and gives the daytime yard its daylight.

**The overrides.** Settings carries "Lighting: follow the clock / always day / always night", stored in `localStorage` only (like the other owner preferences, FR-069). "Always day" pins the day band and the light theme; "always night" pins the night band and the dark theme. Local and staging builds add the `DevScenePicker` (§6.28), which can show any band.

**Both themes are designed.** Every pair in §3.6 clears its requirement in *both* themes, and the build computes both.

### 3.3 NFR-009 — the absolute prohibition

**No `#000000`, no `#FFFFFF`, no `#FF0000` anywhere in the rendered output, including the sprites' own palettes.**

This is a hard gate, enforced in three places:

1. **The token file.** The darkest ink in the system is `--color-wood-950` = `#190e03` (a warm near-black). The lightest is `--color-sand-50` = `#f4f0e6` (a warm near-white paper). Neither is pure. There is no red family at all: the "something went wrong" tone is a deep step of the **clay** ramp — weathered terracotta, the colour of the roof tiles — `--color-clay-700` = `#6d311b` in the light theme. It reads as an old roof, not as an alarm.
2. **The sprite palettes.** The build decodes every PNG under the sprite directory and scans its palette for the three forbidden values. Her sweater is a raspberry (`#a13a5c`, a clothing entry in the master palette) that leans pink so it stands clear of her brown hair and never reads as an alarm; nothing in any sheet is a pure red.
3. **The emitted document.** The build scans the generated HTML for the same three hexes, so a future edit that pastes one in fails.

### 3.4 The eight primitive families

**All values generated in OKLCH** (Björn Ottosson's transform **[SOURCED 4]** **[SOURCED 14]**, verified against the published reference `#ff0000 → L 0.6280, C 0.2577, H 29.23°`) with **chroma clamped to the sRGB gamut at every step**. The generator is `source/palette_gen.py`; the build re-runs it.

**Family hues (OKLCH H, fixed per family, never changed):**

| Family | H | Role | Chroma scale |
|---|---|---|---|
| `grass` | **128°** | The lawn, every leaf | 1.00 |
| `soil` | **55°** | Tilled and watered soil | 0.75 |
| `wood` | **68°** | Posts, planks, the porch, the dog house, the ink | 0.90 |
| `sand` | **88°** | The path; the paper of the chrome | 0.60 |
| `clay` | **40°** | Terracotta roofs; the "try again" tone | 1.00 |
| `teal` | **195°** | Painted roofs and trim; **the UI accent** | 0.90 |
| `lantern` | **82°** | Lamplight, lit windows, the glow. **Never text** | 1.35 |
| `dusk` | **270°** | The night sky; locked, quiet and dormant | 0.80 |

**Why these hues.** Soil at 55°, wood at 68° and sand at 88° step up the warm earth from red-brown to straw, so a plot (soil) next to its plank (wood) next to the path (sand) reads as three materials, not three shades of one. Clay at 40° is redder than soil — a roof is not a bed. Grass at 128° is a sunlit yellow-green, not the cool blue-green of the first pass. Teal at 195° is the yard's one cool painted colour, which is why it can be the UI accent: nothing in the ground competes with it. Lantern at 82° sits beside sand but at more than twice its chroma, so lamplight reads as light on the path rather than as more path. Dusk at 270° is the cool pole.

**The ramp.** Eleven steps per family: `50` (a near-paper tint) through `500` (the family's own colour) to `950` (a near-black ink). Lightness descends monotonically; chroma peaks at 500 and falls away at both ends, and each family scales the shared chroma ramp by its own factor (the table above), so sand and soil stay calm and the lantern runs hot.

| Step | `grass` | `soil` | `wood` | `sand` | `clay` | `teal` | `lantern` | `dusk` |
|---|---|---|---|---|---|---|---|---|
| 50 | `#ecf3e4` | `#f9eee6` | `#f9eee2` | `#f4f0e6` | `#feece5` | `#e2f5f4` | `#faefda` | `#ebf0fc` |
| 100 | `#d7e6c6` | `#f2dacb` | `#f2dbc4` | `#e7dfcc` | `#fbd6ca` | `#c2e9e8` | `#f4ddb2` | `#d6dff8` |
| 200 | `#bcd4a0` | `#e8c2a8` | `#e9c39c` | `#d7c9aa` | `#f6bba6` | `#96d9d8` | `#ecc47c` | `#bbc9f3` |
| 300 | `#a0bd7b` | `#d5a686` | `#d6a775` | `#c0b088` | `#e69d83` | `#6ac2c2` | `#d9a845` | `#9eafe2` |
| 400 | `#82a256` | `#bd8864` | `#bd894f` | `#a69366` | `#ce7d60` | `#37a8a8` | `#bf8b00` | `#8093cc` |
| **500** | `#63842f` | `#a06841` | `#a16a25` | `#897544` | `#b15c3d` | `#008989` | `#9a6f00` | `#6174b0` |
| 600 | `#4a6718` | `#804f2c` | `#80500c` | `#6c5a2e` | `#8e4328` | `#006a6a` | `#775600` | `#49598e` |
| 700 | `#364e0e` | `#613a1e` | `#623b04` | `#514320` | `#6d311b` | `#005050` | `#5a4000` | `#36426c` |
| 800 | `#26370a` | `#452915` | `#452905` | `#392f16` | `#4d2213` | `#003839` | `#402c00` | `#252e4d` |
| 900 | `#172206` | `#2c190c` | `#2c1a04` | `#241d0d` | `#31150b` | `#002424` | `#291b00` | `#171d31` |
| 950 | `#0c1304` | `#190d06` | `#190e03` | `#141006` | `#1d0b05` | `#001515` | `#180e00` | `#0c101c` |

**[MEASURED]** Every hex above is the generator's output; the build re-runs the generator and fails if the CSS file disagrees.

### 3.5 The 27 semantic tokens

**These are the only colour tokens a component may reference** (the yard's season, band and scene tokens are read by the yard's own CSS, §3.7 and §3.10). Each resolves to a primitive per theme. **The one exception is a thing in the scene that looks the same in both themes** — the note's paper, the yard's focus ring, the pending dot. It uses a primitive, because a semantic token would change with the theme while the wood and paper around it do not.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--color-surface-page` | `#e7dfcc` | `#0c101c` | The page around the yard: sand by day, the night sky after dark. |
| `--color-surface-raised` | `#f4f0e6` | `#171d31` | Sheets and cards: the paper the chrome is printed on. |
| `--color-surface-sunken` | `#d7c9aa` | `#252e4d` | Inset wells: the mark row's track, the carousel's card well. |
| `--color-border-subtle` | `#c0b088` | `#36426c` | Hairline dividers on paper. |
| `--color-border-default` | `#80500c` | `#bd894f` | Control borders at rest. |
| `--color-border-strong` | `#623b04` | `#d6a775` | Focused and high-emphasis borders. |
| `--color-text-primary` | `#190e03` | `#f4f0e6` | Body text and primary labels. |
| `--color-text-secondary` | `#452905` | `#d7c9aa` | Supporting text: the season word, hints. |
| `--color-text-tertiary` | `#623b04` | `#c0b088` | De-emphasised metadata: the mark row's day letters. |
| `--color-text-inverse` | `#f4f0e6` | `#0c101c` | Text on the teal accent fill. |
| `--color-brand` | `#006a6a` | `#37a8a8` | THE UI ACCENT. Primary buttons, the focus ring, a present mark. |
| `--color-brand-hover` | `#005050` | `#6ac2c2` | The accent fill, pressed. |
| `--color-brand-subtle` | `#c2e9e8` | `#001515` | The accent's tinted wash: a selected row. |
| `--color-brand-text` | `#005050` | `#6ac2c2` | Accent-coloured text on paper. |
| `--color-brand-border` | `#008989` | `#008989` | Accent-tinted border on paper. |
| `--color-field-grass` | `#4a6718` | `#82a256` | Grass: the lawn. |
| `--color-field-soil` | `#804f2c` | `#bd8864` | Soil: the tilled bed. |
| `--color-field-wood` | `#80500c` | `#bd894f` | Wood: posts and planks. |
| `--color-field-sand` | `#6c5a2e` | `#a69366` | Sand: the path. |
| `--color-field-clay` | `#8e4328` | `#ce7d60` | Clay: the roofs. |
| `--color-mark-present` | `#006a6a` | `#37a8a8` | A day in the window that was completed. |
| `--color-mark-absent` | `#80500c` | `#bd894f` | A day in the window with no mark. Neutral, never a warning. |
| `--color-in-flower` | `#4a6718` | `#82a256` | The wildflower ring's leaf colour on a plant in flower this season. |
| `--color-dormant` | `#49598e` | `#8093cc` | A plant in bloom outside its family's season. |
| `--color-alert` | `#6d311b` | `#e69d83` | The 'try again' tone. Weathered terracotta, never red. |
| `--color-alert-subtle` | `#fbd6ca` | `#1d0b05` | The alert's tinted wash. |
| `--color-quiet` | `#36426c` | `#9eafe2` | Locked and out-of-season text. |

### 3.6 Measured contrast

**[MEASURED]** Every ratio below was computed with the WCAG 2.x relative-luminance formula (`0.2126 R + 0.7152 G + 0.0722 B` on linearised sRGB) against the *specific* surface the token actually sits on, in the *specific* theme. The build script recomputes all of them from `design-tokens.css` and fails if a stated number disagrees with the computed one by more than 0.05.

| Pair | Light | Dark | Required | Verdict |
|---|---|---|---|---|
| `--color-text-primary` on `--color-surface-page` | 14.32 : 1 | 16.68 : 1 | 4.5 (SC 1.4.3) | **PASS** |
| `--color-text-primary` on `--color-surface-raised` | 16.69 : 1 | 14.69 : 1 | 4.5 | **PASS** |
| `--color-text-primary` on `--color-surface-sunken` | 11.60 : 1 | 11.70 : 1 | 4.5 | **PASS** |
| `--color-text-secondary` on `--color-surface-page` | 10.06 : 1 | 11.59 : 1 | 4.5 | **PASS** |
| `--color-text-secondary` on `--color-surface-raised` | 11.74 : 1 | 10.21 : 1 | 4.5 | **PASS** |
| `--color-text-tertiary` on `--color-surface-raised` | 8.60 : 1 | 7.80 : 1 | 4.5 | **PASS** |
| `--color-text-inverse` on `--color-brand` | 5.64 : 1 | 6.62 : 1 | 4.5 | **PASS** |
| `--color-brand-text` on `--color-surface-raised` | 8.15 : 1 | 8.04 : 1 | 4.5 | **PASS** |
| `--color-brand-text` on `--color-surface-page` | 6.99 : 1 | 9.14 : 1 | 4.5 | **PASS** |
| `--color-alert` on `--color-surface-page` | 7.52 : 1 | 8.60 : 1 | 4.5 | **PASS** |
| `--color-alert` on `--color-surface-raised` | 8.76 : 1 | 7.57 : 1 | 4.5 | **PASS** |
| `--color-quiet` on `--color-surface-page` | 7.35 : 1 | 8.75 : 1 | 4.5 | **PASS** |
| `--color-quiet` on `--color-surface-raised` | 8.57 : 1 | 7.71 : 1 | 4.5 | **PASS** |
| `--color-brand` on `--color-surface-page` | 4.84 : 1 | 6.62 : 1 | 3.0 (SC 1.4.11) | **PASS** |
| `--color-brand` on `--color-surface-raised` | 5.64 : 1 | 5.83 : 1 | 3.0 | **PASS** |
| `--color-brand-border` on `--color-surface-page` | 3.20 : 1 | 4.46 : 1 | 3.0 | **PASS** |
| `--color-border-default` on `--color-surface-sunken` | 4.18 : 1 | 4.35 : 1 | 3.0 | **PASS** |
| `--color-border-strong` on `--color-surface-raised` | 8.60 : 1 | 7.67 : 1 | 3.0 | **PASS** |
| `--color-mark-present` on `--color-surface-raised` | 5.64 : 1 | 5.83 : 1 | 3.0 | **PASS** |
| `--color-mark-present` on `--color-surface-page` | 4.84 : 1 | 6.62 : 1 | 3.0 | **PASS** |
| `--color-mark-absent` on `--color-surface-raised` | 6.01 : 1 | 5.46 : 1 | 3.0 | **PASS** |
| `--color-mark-absent` on `--color-surface-page` | 5.15 : 1 | 6.20 : 1 | 3.0 | **PASS** |
| `--color-in-flower` on `--color-surface-sunken` | 3.95 : 1 | 4.60 : 1 | 3.0 | **PASS** |
| `--color-dormant` on `--color-surface-sunken` | 4.13 : 1 | 4.42 : 1 | 3.0 | **PASS** |
| `--color-field-grass` on `--color-surface-sunken` | 3.95 : 1 | 4.60 : 1 | 3.0 | **PASS** |
| `--color-field-clay` on `--color-surface-sunken` | 4.30 : 1 | 4.27 : 1 | 3.0 | **PASS** |
| `--color-field-soil` on `--color-surface-page` | 5.15 : 1 | 6.21 : 1 | 3.0 | **PASS** |
| `--color-field-sand` on `--color-surface-page` | 5.04 : 1 | 6.31 : 1 | 3.0 | **PASS** |
| `--color-field-wood` on `--color-surface-page` | 5.15 : 1 | 6.20 : 1 | 3.0 | **PASS** |

**There are no documented deviations.** Every pair the document claims passes, and the build asserts that every one of them *still* passes.

**Lantern gold is never text.** The lantern family is the warmest, brightest colour in the yard, and on paper it fails 4.5 : 1 at every step that still looks like lamplight. So it is light only — the glow layer, the lit windows, the lamp in a lantern — and no token that carries text resolves to it. **[MEASURED]**

**No colour-only encoding.** SC 1.4.1 requires that colour not be the only visual means of conveying information **[SOURCED 5]**. Every state carries at least two further channels:

| State | Colour | Shape / position | Text |
|---|---|---|---|
| A day completed in the window | teal | filled mark | the filled marks on the collection card, and the marks and count in the habit sheet; nothing on the yard |
| A day with no mark | neutral | hollow mark, same size | the same count |
| A plant in flower this season | its bloom | a ring of small wildflowers at its base | the plot's accessible name ends "in flower" |
| A plant dormant | its bloom | **no wildflower ring** | the accessible name omits "in flower" |
| A locked plot | lawn | wild grass and a wooden stake, no soil, no plank | the accessible name reads "not yet" |
| An unlocked empty plot | soil | freshly tilled soil, a plank with the name | the accessible name reads "ready" |
| A completed plot today | watered soil | darker soil with light glints; her figure waters it | the accessible name ends "Today is done." |
| A pending write | teal | a small breathing dot on the plank | the accessible name ends "sending" |
| A rolled-back write | terracotta | the plant and the soil are as they were before the tap | the paper banner's text names the cause |

### 3.7 The four seasons

FRD R-13 makes the season change **two** things: which plant families are in flower, and the seasonal backdrop — the yard's ground and props, and the visible season label. The light follows the time of day, not the season (§3.10). The second is this section.

**The seasons are the same yard in four months.** Each season re-steps the five field ramps, and each has its own **ground tile set** (§11.2) drawn from its palette, plus a few props:

| Season | Grass | Soil | Wood | Sand | Clay |
|---|---|---|---|---|---|
| `spring` | `#82a256` | `#a06841` | `#a16a25` | `#c0b088` | `#b15c3d` |
| `summer` | `#63842f` | `#a06841` | `#a16a25` | `#c0b088` | `#b15c3d` |
| `autumn` | `#897544` | `#804f2c` | `#80500c` | `#a69366` | `#ce7d60` |
| `winter` | `#bcd4a0` | `#613a1e` | `#623b04` | `#d7c9aa` | `#6d311b` |

| Season | The ground | The props |
|---|---|---|
| `spring` | Fresh grass with small wildflowers in the lawn | Wildflower clumps at the path's edge |
| `summer` | Lush, deep grass | None: summer is the yard as drawn |
| `autumn` | Grass turning gold — green, with blades from the sand and lantern ramps — and fallen leaves on the path | Leaf piles by the posts |
| `winter` | Frost-pale grass | Snow caps on the roofs, the lantern posts, the planks and the bench |

**What changes and what does not.** The ground, the path and the props change. The **plants do not** — a bloom in winter is the same bloom as in summer, and nothing withers, freezes or dies. **The accent does not** — `--color-brand` is identical in all four seasons. **[INFERENCE]** A season that dimmed the plants would dim the reward.

**How the season change is observable.** FRD R-13's season effect must be observable in the UI or the rule is untestable. Three observable channels: (a) the season sign's word on the house, (b) the ground tile set and its props, (c) the wildflower rings, which follow R-13's family table and therefore change membership with the season.

**The cost of the season change on NFR-013.** The season is a value the store resolves once per page load. A change is a swap of the yard's `--yard-ground` background image and of the props' class, plus a 1.2 s cross-fade of the ground layer. The plant sprites are not re-rendered. The whole change is one style recalculation of the yard element, well inside the 50 ms budget (§11.7).

### 3.8 The plant-family colours

FRD R-10 requires a hybrid's colour to be a deterministic function of its two parent varieties, and FRD R-08 fixes each family's variety order. Habit research §5.2 fixes the **names**. The colours are this document's work, and the art-direction review left them unchanged.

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
2. **Variety is never signalled.** No banner, no sparkle, no "new!", no different border, no sound. The only thing that changes when a new variety appears is *which colour the plant is* — and, once it has bloomed, that it now has a card in the collection, in its fixed place, with no "new" marker.

**The hybrid colour derivation** (FRD R-10; §11.5 has the full formula) is a **midpoint in OKLCH**, with the hue held at the parents' mean and the chroma lifted by a fixed amount so a hybrid is visibly *new* without being *better*:

```
hybrid(parentA, parentB):
  L  = (L_A + L_B) / 2
  C  = min(C_max, (C_A + C_B) / 2 + 0.045)
  H  = circular_mean(H_A, H_B)      # shortest arc
  return oklch_to_hex(L, C, H)
```

**A hybrid is therefore always distinguishable from both parents** — it sits between them in lightness, on the shortest arc between them in hue, and one chroma bump above their average — and it is never *rarer*: it occupies one plot like any other plant and counts as one plant toward a cross.

### 3.9 The palette as a whole

**[MEASURED]** The system's extremes, so that §9 can be honest about them: the darkest ink is `#190e03` (relative luminance 0.0053) and the lightest paper is `#f4f0e6` (0.8727). The dynamic range is therefore **about 16.7 : 1** — the product's extremes are *warm*, so the darkest thing on screen is not literally black and the lightest is not literally white.

### 3.10 The four lighting bands

The owner chose clock lighting. **Four bands, chosen once on page load from the local time** (§3.2), each drawn as **one multiply tint over the whole yard** at a fixed opacity, plus a **screen-blended glow layer** for the lanterns and the lit windows — together the `LightingLayer` (§6.27). The day band is the art as drawn.

| Band | Hours | Tint | Opacity | Chrome theme | Lanterns and windows |
|---|---|---|---|---|---|
| `morning` | 05:00 – 10:00 | `--color-band-morning` (clay-50, a pink-cool dawn) | `--band-morning-opacity` = 0.3 | light | unlit |
| `day` | 10:00 – 17:00 | `--color-band-day` (no tint) | `--band-day-opacity` = 0.0 | light | unlit |
| `golden` | 17:00 – 20:00 | `--color-band-golden` (lantern-200, warm gold) | `--band-golden-opacity` = 0.42 | dark | lit, soft |
| `night` | 20:00 – 05:00 | `--color-band-night` (dusk-600, blue night) | `--band-night-opacity` = 0.78 | dark | lit, full; her figure carries a lantern |

**Why a tint layer and not four sets of sprites.** Repainting every sheet four times would quadruple the asset budget and the art work. A multiply layer darkens and colours the pixels under it without resampling them, so the pixel grid stays exactly as crisp as by day — it is not a CSS `filter` on the sprite layer, which NFR-012 forbids, but a sibling element blended over it (§11.7). The glow layer then lifts the lanterns, the windows and her hand lantern back out of the night, the same way cozy farming games light a dark scene with a few warm points. **[INFERENCE]**

**The scene tokens.** `--color-glow` (lantern-300) is the glow layer's light. `--color-sign-plank` (wood-200) and `--color-sign-ink` (wood-950) are the planks, the season sign and their text.

**Text in every band.** A plank's text is drawn on the plank. In the morning, day and golden bands the plank sits under the tint like everything else, so its colour on screen is the plank multiplied by the band's tint; at night the planks, the season sign and the collection note stack **above** the tint, lit by their lanterns, so they keep their daytime colour. **[MEASURED]** The build computes the sign text's contrast in all four bands and fails below 4.5 : 1:

| Band | The plank as shown | Ink | Sign text contrast |
|---|---|---|---|
| `morning` | `#e9bf97` (under the tint) | `#190e03` | 11.18 : 1 |
| `day` | `#e9c39c` (under the tint) | `#190e03` | 11.53 : 1 |
| `golden` | `#e2b07a` (under the tint) | `#190e03` | 9.70 : 1 |
| `night` | `#e9c39c` (lit, above the tint) | `#190e03` | 11.53 : 1 |

**Night is not dimmer for the owner's information.** The tint darkens the scenery; it never darkens a word. That is why the planks rise above it, and why the build checks the night band against the lit plank, not the tinted one.

---

## 4. Token system

All tokens live in `research/design/design-tokens.css`. Names follow the Tailwind v4 theme-variable namespaces documented at <https://tailwindcss.com/docs/theme> **[SOURCED 6]**: `--color-*`, `--font-*`, `--text-*`, `--font-weight-*`, `--tracking-*`, `--leading-*`, `--spacing-*`, `--radius-*`, `--shadow-*`, `--ease-*`, `--duration-*`, `--animate-*`, `--z-*`, `--breakpoint-*`, `--container-*`.

### 4.1 The token file's three-part structure, and why it is this shape

```
① @theme { … }                  88 primitive colour steps + 20 season tokens,
                                 4 band tints + 3 scene tokens, the type scale, spacing, radii, motion,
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
   { --c-brand: #006a6a; … }      selector is what switches the theme.
   [data-theme="dark"]            The token NAMES never change — only the
   { --c-brand: #37a8a8; … }      values behind them.
```

**Why not a nested `[data-theme="dark"]` block inside `@theme`.** Tailwind v4 rejects it: "`@theme` blocks must only contain custom properties or `@keyframes`" **[SOURCED 7]**. This is not a style preference; it is a build error, and the token file was verified against the Tailwind v4.3.5 CLI.

**Why the `inline` bridge rather than one `@theme` per theme.** Two `@theme` blocks in one file produce two sets of utilities with the same names, and the later one wins globally — the theme cannot be switched at runtime. The `inline` + plain-property pattern produces **one** set of utilities that reads the theme from the DOM. It is the pattern the Tailwind maintainers recommend for exactly this problem **[SOURCED 8]**.

**Verification the build performs on this file, and not on this prose.** The build asserts that the `@theme inline` block declares **all 27** semantic colour tokens and the 5 shadows; that every inline bridge points at a plain property of the **same name** (`--color-brand` → `--c-brand`); that the light and dark theme blocks declare the **same set** of plain properties, so no token silently keeps its light value in the dark theme; and that the generator and the CSS file agree on every hex.

### 4.2 Namespace inventory

| Namespace | Count | What it holds |
|---|---|---|
| `--color-*` | 88 primitive + 27 semantic + 20 season + 4 band + 3 scene = **142** | Eight ramp families at 11 steps, the semantic layer, the four season palettes, the band tints, the glow and the sign colours |
| `--band-*` | 4 | The four band tints' opacities |
| `--font-*` | 2 | `--font-sans`, `--font-mono` |
| `--text-*` | 10 (+ 10 line-heights) | Type scale, each with a paired `--line-height` |
| `--font-weight-*` | 4 | 400 / 500 / 600 / 700 |
| `--tracking-*` | 7 | Tight through widest, plus the label tracking |
| `--leading-*` | 5 | none / tight / snug / normal / relaxed |
| `--spacing-*` | 16 | A 4 px base scale, plus three semantic aliases |
| `--radius-*` | 8 | 0 through `2xl`, plus `full` |
| `--shadow-*` | 5 | `xs`, `sm`, `md`, `lg`, `focus` |
| `--ease-*` | 5 | standard, standard-accelerate, standard-decelerate, emphasized, linear |
| `--duration-*` | 14 | instant through breathe, plus step, sway, water and lantern |
| `--animate-*` | 11 | Named keyframe animations |
| `--z-*` | 8 | base through tooltip |
| `--breakpoint-*` | 4 | 30 / 48 / 64 / 80 rem |
| `--container-*` | 3 | garden (the yard at 4×) / sheet / plot |

### 4.3 Spacing

**A 4 px base scale.** `--spacing` is set to `4px`, so every Tailwind spacing utility is *n* × 4 px.

| Token | Value | Use |
|---|---|---|
| `--spacing-1` | 4px | Icon-to-label gap inside a button |
| `--spacing-2` | 8px | Gap between marks |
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
| `--spacing-13` | 112px | — |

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
| `--radius-sm` | 6px | The plot's focus ring |
| `--radius-md` | 8px | Buttons, the rows of a sheet |
| `--radius-lg` | 12px | The sheet, a collection card |
| `--radius-xl` | 16px | The cross-invitation card |
| `--radius-2xl` | 22px | The cross-bloom moment's ring |
| `--radius-full` | 9999px | The dev picker's pills |

### 4.5 Elevation

**Elevation is lightness-first.** In the dark theme, elevation is expressed by a *lighter* surface and a hairline; in the light theme, by a shadow over a paper surface. This follows Material 3's tonal-elevation model **[SOURCED 3]** and Apple's guidance that dark UIs separate surfaces with lightness rather than shadow **[SOURCED 9]**.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--shadow-xs` | `0 1px 2px rgb(46 40 28 / 0.06)` | `none` | Hairline lift on a raised card |
| `--shadow-sm` | `0 2px 6px -1px rgb(46 40 28 / 0.08), 0 1px 2px -1px rgb(46 40 28 / 0.05)` | `0 0 0 1px rgb(236 235 226 / 0.05)` | Cards, the sheet |
| `--shadow-md` | `0 8px 20px -6px rgb(46 40 28 / 0.12), 0 2px 6px -2px rgb(46 40 28 / 0.07)` | `0 0 0 1px rgb(236 235 226 / 0.07)` | The habit detail sheet over the garden |
| `--shadow-lg` | `0 20px 40px -12px rgb(46 40 28 / 0.18)` | `0 0 0 1px rgb(236 235 226 / 0.09), 0 12px 32px -16px rgb(0 0 0 / 0.6)` | Overlay sheets |
| `--shadow-focus` | `0 0 0 3px rgb(0 106 106 / 0.45)` | `0 0 0 3px rgb(55 168 168 / 0.55)` | The focus ring |

### 4.6 Z-index

| Token | Value | Stacking layer |
|---|---|---|
| `--z-base` | 0 | Page content, the yard |
| `--z-raised` | 10 | The planks, the season sign and the collection note above the night tint |
| `--z-sticky` | 20 | Reserved; the yard has no sticky chrome |
| `--z-banner` | 30 | The paper banners: offline, write-failed |
| `--z-scrim` | 40 | The scrim behind SC-02, SC-03 and the collection |
| `--z-sheet` | 50 | The SC-02, SC-03 and collection sheet body |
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
| `--duration-breathe` | 6000ms | The pending marker |
| `--duration-step` | 160ms | One frame of her walk cycle |
| `--duration-sway` | 600ms | A plant's sway as she passes |
| `--duration-water` | 1000ms | Her watering pose |
| `--duration-lantern` | 4000ms | One cycle of the night lantern's pulse |

| Token | Value | Use |
|---|---|---|
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Default for colour and opacity |
| `--ease-standard-accelerate` | `cubic-bezier(0.3, 0, 1, 1)` | Leaving |
| `--ease-standard-decelerate` | `cubic-bezier(0, 0, 0, 1)` | Entering |
| `--ease-emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | The sprout, the sheet, the bloom |
| `--ease-linear` | `linear` | **Only** the ambient season drift and the pending marker |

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
| `--animate-breathe` | `breathe 6000ms var(--ease-linear) infinite` | The pending marker |
| `--animate-sway` | `sway 600ms steps(1, end) 1` | A plant's whole-pixel sway as she passes |
| `--animate-lantern-pulse` | `lantern-pulse 4000ms steps(2, jump-none) infinite` | The night lantern |

### 4.8 Breakpoints and containers

| Token | Value | Use |
|---|---|---|
| `--breakpoint-sm` | 30rem (480px) | — |
| `--breakpoint-md` | 48rem (768px) | The yard steps up to 4× |
| `--breakpoint-lg` | 64rem (1024px) | — |
| `--breakpoint-xl` | 80rem (1280px) | — |
| `--container-garden` | 30rem (480px) | The yard's column at 4× (120 art px) |
| `--container-sheet` | 30rem (480px) | The sheet's max width |
| `--container-plot` | 5rem (80px) | One plot frame at the 2× rung |

---

## 5. Type scale

### 5.1 Families, and why there are no web fonts

**All type is system-native: `--font-sans` is the platform's rounded system face first — `ui-rounded`, which is SF Rounded on her iPhone — falling back to the platform UI stack, and `--font-mono` is the platform monospace stack. There are no `@font-face` rules in the token file and no font files to ship.**

The reasons, in order of weight:

1. **The words sit in the picture, so they need warmth.** Every word on the yard — a plank's name, the season sign, the collection note — is real text laid over pixel art. A rounded face reads as painted lettering on wood; a neutral grotesque reads as a label stuck on a game. `ui-rounded` gives that warmth without shipping a byte. **[INFERENCE]**
2. **NFR-005's budget.** The app shell's transferred JavaScript is capped at 300 KB gzipped. A self-hosted font is a separate first-load payload on a phone with one bar of signal.
3. **No network request.** The output must be self-contained; a font CDN is a network request.
4. **Real text is accessible text.** It stays sharp at any browser zoom, and all of it but the planks follows the reader's text-size setting (§9.8), it is announced by a screen reader without a separate alternative, and it stays crisp at every rung of the scale ladder.

**There is no pixel font.** The first pass drew the season word and the variety names in a bitmap face; the owner's review replaced every drawn word with real text (§11.4).

### 5.2 The scale

| Token | Size | Line height | Weight | Use |
|---|---|---|---|---|
| `--text-2xs` | 0.6875rem (11px) | 1rem (16px) | 400 | The mark row's day letters. **Never** the only carrier of a meaning |
| `--text-xs` | 0.75rem (12px) | 1rem (16px) | 400 | The collection note, helper text |
| `--text-sm` | 0.875rem (14px) | 1.25rem (20px) | 400 | The season sign, the habit sheet's target line |
| `--text-base` | 1rem (16px) | 1.5rem (24px) | 400 | Body: the empty state's line, the sheet's paragraphs |
| `--text-md` | 1.0625rem (17px) | 1.5rem (24px) | 500 | Button labels |
| `--text-lg` | 1.25rem (20px) | 1.75rem (28px) | 600 | Sheet titles, a collection card's variety name |
| `--text-xl` | 1.5rem (24px) | 2rem (32px) | 700 | Screen titles, the "Today in the garden" heading |

**The plank's size follows the yard.** A name plank's text is `max(11px, 4 art px)` — 12 px at 3×, 16 px at 4×, and never below 11 px at 2× — so the words grow with the picture they sit in, and the plank (a 9-slice, §6.4) grows with its words.

**Weights.** 400 for body, 500 for labels and buttons, 600 for sheet titles, 700 for screen titles and the planks. No weight above 700.

**Tracking.** `--tracking-label` (0.08em) with `--text-2xs` and uppercase on the **micro-labels** — the section labels in the settings sheet and the day letters. Uppercase and wide tracking keep an 11 px label legible and give the labels a shape difference from body text, which supports the no-colour-only rule (§3.6).

**A note on `--text-2xs` at 11 px.** It is used *only* for the mark row's day letters (a redundant secondary cue, since the marks themselves carry the state) and the section labels in the settings sheet (a redundant cue, since the row's own label carries the meaning). **No information is carried by `--text-2xs` alone.**

---

## 6. Component specifications

**28 components.** Every one is used by at least one FRD screen state; the "Used by" column is the proof.

### 6.1 `GardenCanvas`

**Purpose.** The world: the farmyard the owner looks at, and the element every other part of the product exists to grow.
**Used by.** SC-01 in all eight states; SC-04 in all seven states.
**Anatomy.**
```
<main class="garden-canvas" data-season="spring" data-band="golden">
  <div class="yard" role="group" aria-label="The grove">
    <div class="yard__house">            house.png, the SeasonSign, the door
    <div class="yard__porch">            porch.png, the PartnerFigure, the CollectionNote
    <div class="yard__doghouse">         doghouse.png
    <ol class="yard__plots">             twelve Plots, six rows of two, the path between
    <div class="figure figure--owner">   the OwnerFigure
  </div>
  <div class="yard__tint">               the LightingLayer (§6.27): multiply tint
  <div class="yard__glow">               the LightingLayer (§6.27): lantern glow
</main>
```
**Geometry.** The yard is a column **120 art px wide** at an integer scale — 2× below 360 CSS px, 3× from 360 to 767, 4× from 768 (§11.1) — centred, with the season's ground tiles repeating out to both edges of the viewport so the lawn never ends in a box. From the top: the farmhouse (80 art px tall), the porch on its left-front corner and the dog house on its right, then the sand path running down the centre with **six rows of two plots** on either side of it, core plots in the first three rows nearest the house and bonus plots below. The first row starts 136 art px from the top and the rows are **52 art px apart** (`--row-step`), so a two-line plank and its button always end above the next row's plots. **The yard scrolls vertically and never horizontally.** At 390 × 844 the house and the first two rows are on screen on load; the rest is a short scroll down the path.

**Variants.** `populated` (twelve plots) · `empty` (six tilled core plots, six wild-grass bonus plots) · `loading` (twelve soil-patch skeletons, no plants) · `partner` (the SC-04 build: the planks show variety names only, nothing is a button).

**States.** `default` · `loading` · `empty` · `error` (the yard keeps its last known content) · `offline` (the yard renders; the plots are not tappable).

**The season and the band.** `data-season` selects the twenty season tokens and the season's ground tile set and props (§3.7); `data-band` selects the lighting band (§3.10). Both are set once when the page loads, from the clock, and never change while it is open.

**The house is the way to Settings.** The farmhouse's front door is a `<button>` with the accessible name "Settings", a 44 × 44 CSS px hit area over the door sprite, which opens SC-03. There is no gear icon and no chrome bar.

**Accessibility.** The yard is a `<div>` with `role="group"` and `aria-label="The grove"`. Tab order follows reading order: the door, the collection note, then the plots from the top row down, left before right. The figures, the dog house, the ground and the lighting layers are `aria-hidden="true"`.

**Forbidden.** The yard never carries a count, a score, a percentage, or a progress meter. A habit's name appears only on its own plank, on the owner's page.

### 6.2 `Plot`

**Purpose.** One of the twelve plots: the tap target, the plant's home, and the place a plant's state is read from.
**Used by.** SC-01 (all states), SC-04 (all states; never the `done-today` or `pending` variant, because the projection carries no "done today" flag — FRD R-19).
**Anatomy.** A `<button>` (a `<div>` on SC-04) in a **40 × 32 art px frame**: a soil patch about 34 × 26 art px cut into the lawn (a frame of `plot-soil.png`), inside an `<li class="plot-slot">` that places it in the yard; the plant's `PlantSprite` (§6.3) standing near the middle of it, a lantern post on the path side. The habit's `PlotCaption` (§6.4) plank stands in front, in the plank's own button (§6.9), a sibling of the plot.

**Variants.** `core` · `bonus` · `locked` · `empty` · `planted` · `done-today` · `pending` · `in-flower` · `dormant` · `cross-invited` · `disabled`.

| Variant | The ground | The plank | Meaning |
|---|---|---|---|
| `core` | soil | the habit's name | A core plot, always unlocked |
| `bonus` | soil | the habit's name | A bonus plot, unlocked |
| `locked` | **wild grass and a wooden stake, no soil** | none | Not open yet; no lock icon, no fence, no red |
| `empty` | freshly tilled soil | the habit's name | Unlocked, nothing planted yet |
| `planted` | soil | the habit's name | A plant is growing here |
| `done-today` | **watered soil**: a darker frame with light glints | the habit's name | Today's check-in, confirmed |
| `pending` | watered soil | the habit's name and a small breathing dot | The optimistic write is in flight |
| `in-flower` | soil with **a ring of small wildflowers** at the plant's base | the habit's name | In bloom, and its family is in flower this season |
| `dormant` | soil, **no wildflower ring** | the habit's name | In bloom, but its family is not in flower this season |
| `cross-invited` | soil, with a twine loop from `cross-ring.png` on the plot's lantern post | the habit's name | Two mature plants this plot has grown could cross, and nothing on it is still growing |
| `disabled` | unchanged | unchanged | The offline state; the tap cannot be recorded |

**No box, no border, no halo.** A plot is soil in grass. There is no outline, no dashed line, no glow ring and no card behind it; every state above is a change of *ground*, not of frame. This is the owner's first correction to the earlier direction, and §10 lists the box as an anti-pattern.

**States.** `default` · `hover` (pointer devices only: the lantern brightens one step) · `pressed` (the soil frame steps one shade darker) · `focus-visible` (the yard's two-band ring, §9.1, at `--radius-sm` around the whole frame — the one time a plot has an outline, because a keyboard user must see where focus is) · `disabled` (offline).

**Tap target.** The frame is 40 × 32 art px: 80 × 64 CSS px at 2×, 120 × 96 at 3×, 160 × 128 at 4×. Every rung clears NFR-007's 44 × 44 without a hit-area extension. The tap area also reaches 5 art px above the frame, as high as a bloom stands, so a tap on the flower is a tap on the plot. It never overlaps a one-line plank's button in the row above, and leaves a two-line plank's button at least 44 CSS px of its height. **[MEASURED]** The build asserts the frame size and the scale ladder (§11.1).

**Accessibility.** The button's accessible name is built from three parts, in this order: the habit's name, the plant's state, and whether today is done. For a core plot on the owner's screen: **"Read. Foxglove, bud. Today is done."** Before today's tap the last part reads **"Not yet today."**, and a bed with nothing planted yet names its ground: **"Read. Tilled soil. Not yet today."** (the owner chose both on 2026-12-22). For a locked bonus plot: **"Tidy up. This bed is not open yet."** For a plot in flower: **"Exercise. Sunflower in flower."** NFR-024 requires the accessible name to name the habit and whether today is done, and this satisfies it exactly. **[INFERENCE]** On **SC-04** the habit name is *absent* — NFR-011 forbids naming a habit on any viewer-token-reachable surface — so the partner's plot announces **"Foxglove, in flower."** and nothing else.

**Forbidden.** A plot never shows a count, a percentage, a date, or a comparison. A plot never has a "withered", "dead", or "empty" state; the `empty` variant is *tilled soil*, which looks like work waiting to happen, and the `locked` variant is *lawn*, which looks like nothing at all.

### 6.3 `PlantSprite`

**Purpose.** The plant itself: the sprite, its four growth stages, and its state treatment.
**Used by.** `Plot` (§6.2) in every state; the collection carousel (§6.26); the habit detail sheet's plant list (§6.7); the cross-bloom moment (§6.11).
**Anatomy.** An `<img>` with `class="garden-sprite plot__plant"`, `width` and `height` equal to `--tile` (32), placed near the middle of the soil patch, with `alt=""` because the plot's accessible name carries the meaning.

**Placement.** The tile is centred across the plot, and its bottom edge sits **9 art px above the bottom of the 40 × 32 frame**. The plant's base is then just below the middle of the soil, with soil showing in front of it. A seedling and a sprout stand inside the patch; a bud's tip stands 2 art px above the soil's top edge, still inside the frame, and a bloom rises 5 art px above the frame. **The owner chose this on 2026-12-22**, after seeing the plants lower down in the loop prototype. The position is the same for every family and stage, so a plant grows upward from one fixed spot.

**Variants — the four growth stages (FRD R-01).** `seedling` · `sprout` · `bud` · `bloom`. Each stage is a distinct frame of the plant's 128 × 32 sheet, and each family × variety has all four. A hybrid has all four too.

| Stage | What it looks like | Height in the tile |
|---|---|---|
| `seedling` | Two cotyledon leaves, no stem, sitting on the soil | 8 px |
| `sprout` | A stem with two leaves, slightly taller | 14 px |
| `bud` | A stem with a closed bud at the top | 20 px |
| `bloom` | The flower open, with the stem and leaves | 26 px |

**The height is the stage's real signal.** The four stages differ in *height within the tile* and in *silhouette*, not only in colour. A user who cannot tell the colours apart can still tell the stages apart, because the plant is standing up more (§9.5).

**States.** `default` · `sprouting` (the 420 ms entrance) · `unfurling` (a bud becoming a leaf) · `blooming` (the 900 ms opening) · `cross-bloom` (the hybrid's opening) · `swaying` (a one-art-pixel lean as her figure walks past, §8.2) · `dormant` (unchanged in appearance; the wildflower ring is what changes).

**The dormant treatment is a *lack*, not an alteration.** A dormant plant renders in exactly the same pixels as it did when it was in flower. What changes is that the wildflowers at its base are absent. **[INFERENCE]** FRD FR-017 requires that dormancy not be presented as a loss or a warning; dimming the plant would do exactly that.

**The season never touches the plant.** Winter frosts the lawn and snows on the roofs; the plant is the same plant. The lighting band tints it like everything else in the yard, but no sheet has a winter, wilted or night variant.

**Accessibility.** The sprite is `alt=""` and `aria-hidden="true"`. The plot's accessible name carries the stage ("bud", "in flower").

### 6.4 `PlotCaption`

**Purpose.** The plot's name plank: a low wooden board in front of the plot with the habit's name on it, in the picture's own register.
**Used by.** `Plot` (§6.2) in every unlocked state, on SC-01 and SC-04.
**Anatomy.** A `<span class="plot__plank">` drawn as a nine-slice of `name-plank.png` (§11.2) in `--color-sign-plank`, with the name in real text in `--color-sign-ink`, `max(11px, 4 art px)`, weight 700. The plank sits at the front of the frame, centred on the soil, and grows sideways with its text up to 48 art px, 4 past the plot on each side (56 and 8 at 2×, where the 11 px floor makes the text larger in art pixels); a longer name wraps to a second line and the plank grows downwards.

**Variants.** `habit` (SC-01: the habit's display name, e.g. "Read") · `variety` (SC-04: the plant's variety and family, e.g. "Purple foxglove", or no plank at all on an empty plot) · `none` (a locked plot has a stake and no plank).

**States.** `default` · `pending` (a small dot in `--color-teal-600` breathes at the plank's right end, §8.2; the wood is the same in both themes, so the dot is too, at 3.9 : 1, and never under 3 : 1 as it breathes) · `lit` (the night band: the plank stacks above the tint layer, §3.10).

**The plank is a label, not a sentence.** It never says "LOCKED", "UNLOCK THIS", "today", "0 of 1" or a date. The plot's ground says the state; the plank says what the plot is.

**Real text, always.** The plank's words are DOM text in `--font-sans`, so they stay sharp, can be read by assistive technology and are never resampled with the pixel art. Their size follows the scale ladder, not the reader's text-size setting: a plank has a fixed place in the yard's rows. The build checks the ink on the plank in all four bands (§3.10).

**Accessibility.** The plank is `aria-hidden="true"` on SC-01, because the plot's accessible name already starts with the habit's name; on SC-04 the plot's `aria-label` carries the variety, so the plank is hidden there too.

### 6.5 `RollingWindowIndicator` — the hardest component in this product

**Purpose.** To show "how many of the last seven days" without it ever reading as a score, a streak, a percentage, or a deficit.

**Used by.** SC-02/default (the full row with day letters); the owner's cards in the `CollectionCarousel` (§6.26), on SC-01/populated (a compact variant, without day letters).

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

**Variants.** `full` (SC-02: seven marks, day letters beneath, the "N of the last 7" line) · `compact` (a collection card: seven marks, no letters, and no written count; never on the yard itself).

**States.** `default` · `loading` (a skeleton of seven empty marks) · `error` (the sheet's error state replaces the row entirely).

**The three alternatives, and why each was rejected.** This component was the hardest thing in the document to design, and the reasoning matters more than the result.

**Rejected alternative A — a filled bar.** A seven-segment bar, filled to N. *Rejected:* a bar has a track and a fill, and a track with a gap in it **is** a deficit drawn as a shape. The moment the fill is shorter than the track, the eye reads "missing". It is a progress bar with the label removed, and the label was the only thing making it honest. Habit research §6.5 forbids a quota bar outright, and FRD FR-039 requires "no progress bar toward a target" **[INFERENCE]**.

**Rejected alternative B — a row of seven leaf-marks where an absent day is drawn as a *different shape*.** A present day is a leaf; an absent day is a bare stem. *Rejected on two grounds.* First, a bare stem is a **withering** — it is the visual grammar of a plant that has died, and the research forbids a plant having a "withered" state. Second, the differing shapes would make the *absent* days the visually salient ones, which inverts the whole point: the completed days should be the ones that catch the eye.

**Rejected alternative C — a single number in a circle, or a ring.** *Rejected:* a ring that is 4/7 full is a percentage with extra steps. Habit research §6.4 explicitly notes that the *honest* version of a streak is not a counter at all but "calendars of small marks, which is how people naturally track practice, rehearsal and medication" **[SOURCED 1]**. A ring is a counter wearing a disguise.

**What was chosen, and why it works.** A row of **seven identical marks**, one per calendar day, oldest on the left. A day that was completed is a **filled** mark in teal; a day with no mark is a **hollow** mark in a neutral wood tone. They are the **same size and the same shape**. The row reads as a week of small marks, which is the research's own recommended form, and it reads as a **calendar of days** rather than as a quantity.

**Why this is not a streak.** Three reasons, and each is structural rather than cosmetic:

1. **A streak counts *up* from a zero that resets.** This row counts *nothing*. It shows seven days, each of which is independently present or absent. There is no running total anywhere in the component, no "current streak", no counter that increments. The seven marks are **seven separate facts about seven separate days**, which is a different kind of object entirely.
2. **The row is fixed-length and always seven.** It never grows, never shrinks, and never has "days remaining" — a streak's length is the thing you watch; here the length is a constant. FRD FR-039 requires exactly one mark per calendar day and forbids a countdown to a target or a "remaining" count.
3. **An absent day is neutral.** It is drawn in a **quiet** tone and it is **the same size** as a present day. Nothing about it is diminished, warned about, or marked as a loss. FRD R-04 says a missed day changes nothing about any existing plant, and the indicator agrees: the day simply has no mark, the way a day with no appointment has no appointment.

**What happens on a day she missed.** This is the case the component exists to handle. The mark for that day is **hollow**. That is all. There is no change to any other mark, no colour shift, no "reset", no count that drops, no red, no crossed-out leaf, no dimming of the row. The window's *number* ("N of the last 7") can fall — that is the truth of a rolling window, and FRD R-06 requires the number to be honest — but **the number falling is not dramatised**: the text simply says a smaller number, in the same style, at the same size, with no transition and no emphasis. There is no animation on the number when it changes, because an animated number is a number that is being *reacted to*.

**Why the mark row is the right shape for the window's semantics.** FRD R-06 defines the window as "the count of distinct `day` values in `checkins` for that habit over the 7-day span ending on today, inclusive". A row of seven days, one per day in that span, is a **direct rendering of the span itself**. The number is the count; the row is the evidence. Showing both, with the row first, means the reader sees *the week* and then *the number*, rather than the number and then an explanation.

**Accessibility.** The row is `role="img"` with an `aria-label` of **"4 of the last 7 days"**, so a screen reader hears one sentence rather than seven mark names. Each mark is `aria-hidden="true"`. In SC-02 the "N of the last 7" line beneath is visible text and repeats the same fact in words, which satisfies SC 1.4.1 by giving the state a **text** channel as well as a shape-and-colour channel.

**Non-text contrast.** NFR-008 requires the mark row to clear 3 : 1 against its background. **[MEASURED]** `--color-mark-present` on `--color-surface-raised` is 5.64 : 1 in light and 5.83 : 1 in dark; `--color-mark-absent` is 6.01 : 1 and 5.46 : 1. Both clear the bar in both themes (§3.6).

**Never used on SC-04.** The partner's garden shows no window, no marks, and no number. FRD FR-085 forbids it and NFR-011 forbids naming a habit there.

### 6.6 `HabitRow`

**Purpose.** One habit in the habit detail sheet, with its window and its plants.
**Used by.** SC-02/default (the sheet's own content, for the one habit it is open for); the owner's collection card (§6.26) reuses its name-and-target line.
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
**Anatomy.** A wrapped row of small plant chips: each chip is the plant at its current stage at 1× (32 × 32 CSS px, since half scale would break the pixel grid), with its variety name beneath in `--text-2xs`.
**Variants.** `default` · `empty` (the habit has produced no plants yet — the empty state is a single line, "no plants yet", not a shrug).
**States.** `default` · `loading`.
**Forbidden.** No dates, no timeline, no count of plants. FRD FR-040 forbids any per-habit count that is not the rolling window, so the list shows **which varieties exist**, never **how many**.

### 6.8 `SeasonSign`

**Purpose.** The world's clock: a small painted sign on the farmhouse wall with the season's word on it, and the only thing in the app that tells her the season has turned.
**Used by.** SC-01 in every state; SC-04 in every state.
**Anatomy.**
```
<div class="season-sign" role="status" aria-live="polite">
  <span class="season-sign__word">spring</span>
</div>
```
The board is `season-sign.png` (32 × 32 art px, one blank board; the season's flowers, leaves or snow around it come from `season-props.png`). The word is real text in `--color-sign-ink` on `--color-sign-plank`, `--text-sm`, weight 700, lowercase.

**Variants.** `spring` · `summer` · `autumn` · `winter`.

**States.** `default` · `lit` (the night band: the sign stacks above the tint, beside the house's lit window).

**It replaces the season banner.** The first pass pinned a banner with a sky swatch to the top of the screen. The owner wanted the information in the scene, so the season now hangs on the house, where a farm would put it.

**The season word is never a countdown.** It does not say "3 days left of summer". FRD R-15 makes the season a world clock, not a thing to plan around, and a countdown would turn it into a deadline — which habit research §6.5 forbids.

**Accessibility.** The sign is `role="status"` with `aria-live="polite"`, so the season is announced once when the page opens on a new season: **"Spring now."** The board sprite is `aria-hidden="true"`.

### 6.9 `GardenInfoAffordance`

**Purpose.** The control that opens a habit's detail sheet: on the yard, it is the plot's own name plank.
**Used by.** SC-01/populated (SC-02 is reached only from here).
**Anatomy.** A second `<button>` (`.plot__info`), a sibling of the plot button in the same `.plot-slot`, that **contains** the `PlotCaption` (§6.4) plank, so its hit area is always as wide as the name on it, with transparent padding out to at least 44 × 44 CSS px. On SC-04 the same element is a plain `<div>`. A tap on the soil or the plant records the habit; a tap on the plank opens its sheet.
**Variants.** `default` · `hover` (the name is underlined, pointer only; the ink never changes) · `focus-visible` (the yard's two-band ring, §9.1, around the plank).
**States.** `default` · `hidden` (SC-04, SC-01/loading and locked plots, which have no habit to inspect).
**Why the plank and not a glyph.** The first pass put a magnifying-glass glyph on each bed's corner. On a yard with no boxes there is no corner; and the plank already carries the habit's name, so tapping the name to read about the habit is the most literal mapping available. **[INFERENCE]**
**Tap target.** At 3× the shortest plank is 78 × 27 CSS px and its hit area is extended to 78 × 44; at 2× it is 52 × 18, extended to 52 × 44. The extension covers the bottom strip of the plot and leaves at least 47 CSS px of the plot's height to tap above it. **[MEASURED]** The build computes both from the token file's `.plot__info` rule at 2×, 3× and 4×, and fails if either is under 44 px.
**Accessibility.** Its accessible name is the habit's name and what the button opens: **"Read. Details."** The name comes first because it is the text on the plank, and it tells the twelve planks apart. On SC-01 naming the habit is allowed. The plank is inside the button, so a tap anywhere on it opens the sheet in every band. While the plot has the keyboard's focus ring its plank's button rises with it, so the plot never covers the plank.

### 6.10 `CrossInvitation`

**Purpose.** The invitation to cross-pollinate two mature plants that one plot has grown — offered, one tap, accepted (FRD R-09).
**Used by.** SC-01/populated (on the plot the two plants grew on; at most one of them is the plant on show, FRD R-09); SC-04/populated (as **information only** — no action, no control).
**Anatomy.** A loop of twine (`cross-ring.png`) tied around the plot's own lantern post, and a small paper note pinned at the top of the screen:
```
┌──────────────────────────────────────────┐
│  A purple foxglove and a white foxglove  │
│  could cross.                     [Cross] │
└──────────────────────────────────────────┘
```
**Variants.** `offered` (SC-01: the twine, the note, the action) · `shown` (SC-04: the twine and the note's text, **no action** — FRD FR-085 requires the cross invitations to be information only on the partner's screen).

**States.** `default` · `hidden` (no pair qualifies) · `busy` (the cross write is in flight; the action is disabled and the note dims).

**The copy names the two parents and nothing else.** **"A purple foxglove and a white foxglove could cross."** It carries no count, no rarity, no "rare!", no percentage, and no comparison with any other plant.

**The word "could" is load-bearing.** It is an offer, not a prompt and not a nag. FRD R-09 requires the owner to *choose* whether to cross.

**Accessibility.** The note is `role="status"` with `aria-live="polite"`, announced once: **"A purple foxglove and a white foxglove could cross."** The action's accessible name is **"Cross the purple foxglove and the white foxglove"**. The twine is `aria-hidden="true"`.

**On SC-04 the note is present but has no action.** It is a picture of an invitation, which is what "the garden's state, not a write path" means.

### 6.11 `CrossBloom`

**Purpose.** The moment a hybrid opens — the rarest and most delightful event in the game, and the one that triggers the partner's notification.
**Used by.** SC-01/populated (the cross write succeeds); SC-04/populated (the hybrid is simply there).
**Anatomy.** The hybrid's sprite, opening with `--animate-bloom` over 900 ms, on its parents' plot, in place of the plant that was on show; her figure walks over and waters it, as for any tap; a ring of wildflowers grows in at its base if its family is in flower.

**Variants.** `bloom` (the owner, on the successful cross) · `shown` (the partner, where the hybrid is simply present, with no animation — his page is fetch-on-load, so there is nothing to animate).

**States.** `default` · `hidden`.

**What it is not.** No confetti, no sparkle, no burst, no shake, no flash, no sound sting. Habit research §6.2 forbids variable-ratio reward theatrics, and the research's own list of what a cozy game must not do includes "shiny, jingly, confetti" **[SOURCED 1]**. What the cross gets instead is **a colour that has never been in the yard before**: the hybrid's petals are a midpoint of its parents with a lift in chroma (§3.8), so a new colour opens in a spot she knows. That is the celebration. **[INFERENCE]**

**Accessibility.** The bloom's announcement is a one-shot `role="status"` message: **"A purple-white foxglove opened."**

### 6.12 `Sheet`

**Purpose.** The overlay container for SC-02, SC-03 and the collection.
**Used by.** SC-02 (all three states); SC-03 (all eight states); the `CollectionCarousel` (§6.26) on SC-01 and SC-04.
**Anatomy.** A `role="dialog"` `aria-modal="true"` panel, `--radius-lg`, `max-width: 30rem`, anchored to the bottom of the viewport with `padding-bottom: env(safe-area-inset-bottom)`, over a scrim.
**Variants.** `sheet` (SC-02, the habit detail) · `settings` (SC-03) · `collection` (the carousel).
**Material.** A sheet is paper: `--color-surface-raised`, a 3 px wood edge in `--color-field-wood` along its top, and a short twine pull in place of a grab handle.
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
**Variants.** `default` (the link is masked) · `rotating` (the Rotate action is disabled and shows a spinner; the row dims) · `rotated` (the **new** link is shown in full, **once**, with a Copy action and, when it replaced one, the warning that the old link no longer works) · `no-copy` (this device holds no copy of the link: no masked link, the hint **"A new link replaces any earlier one."** and one action, **"Make a new link"**, which runs the rotation).
**States.** `default` · `rotating` · `rotated` · `copied` (the label reads "Copied" for 2 s).
**The link is masked by default and shown in full exactly once.** FRD FR-050b requires the link to be shown in full only when it is made, and FRD FR-053 requires the server to return it exactly once. **Copy link** still works later, because this device keeps its own copy (FRD FR-050a). The masked form shows **"…/g/••••••••••••"** — the length, so she can tell a link from a link, and not the secret.
**The hint says what the link grants and nothing more.** "Anyone with this link can see the garden." It does not say "and nothing else", it does not mention habits, and it does not warn. The warning on the **rotated** row is different and factual: **"The old link no longer works."** — one sentence, no apology.
**Accessibility.** The Copy action's accessible name is "Copy the view link"; on the rotated row it is "Copy the new view link". The Rotate action's is "Rotate the view link"; on `no-copy` the action's is "Make a new view link".

### 6.15 `ExportPanel`

**Purpose.** The export section of the settings sheet — what is written, where, and how to get it back.
**Used by.** SC-03/default (collapsed summary), SC-03/export-info (expanded).
**Anatomy.** A summary line — **"Last export 19 December · 128 plants, 412 check-ins"** — and a disclosure that expands into the full explanation.
**Variants.** `summary` · `expanded`.
**States.** `default` · `loading` (the counts are in flight) · `error` (the last export date is unknown).
**The expanded copy says what the export does *not* contain.** FRD SC-03/export-info requires it. **"The export never contains your passphrase, your tokens, or your notification address."** That is a security statement about a *positive* thing — the export is complete — and it is the honest framing. It is not phrased as a warning and it does not mention loss.

### 6.16 `NotificationPermissionCard`

**Purpose.** The invitation to receive push notifications, and the way to turn them off — **on the partner's screen only**.
**Used by.** SC-04/install-prompt, SC-04/populated (when notifications are on), SC-04/push-denied.
**Anatomy.** A strip above the garden: a small bell glyph, one line, and one action. The line and the action depend on the variant.
**Variants.** `install` (a browser tab that cannot receive push until the app is installed, as on iOS): **"Add this to your Home Screen to get notified when something blooms."** with **"Add to Home Screen"**, only where the platform offers it · `subscribe` (push works here, the installed app included): **"Get notified when something blooms."** with **"Notify me"**, the `PushManager.subscribe()` call, which FRD FR-076b requires to be inside a direct user gesture · `on` (this phone is signed up with the current link): **"Notifications are on."** with **"Turn off"**, which brings back `subscribe` · `push-denied` (the partner declined) · `hidden` (push unavailable even when installed).
**States.** `default` · `dismissed` (the partner dismissed it; it does not return for the session) · `denied`.
**The ordering is the design.** FRD FR-075 requires the install prompt to precede the push-subscribe control, because on iOS web push requires the app to be on the Home Screen **[SOURCED 10]**. The `install` variant therefore comes first there, and `subscribe` appears when he opens the garden from the Home Screen icon. Both belong to SC-04/install-prompt.
**A save or a "Turn off" that does not go through** keeps the variant and adds one line: **"Notifications couldn't be changed just now."**
**The denied state is one line and no more.** **"Notifications are off."** FRD FR-113 requires no repeat request and no degradation of the garden. The card does not disappear in a way that reads as the garden being wrong; it stays, saying one neutral thing.
**Accessibility.** The strip is `role="region"` with `aria-label="Notifications"`. The install action's accessible name is "Add Dogwood Grove to your Home Screen"; the off action's is "Turn off notifications".

### 6.17 `PartnerGardenFrame`

**Purpose.** The frame around SC-04 that makes the partner's page feel like *the same yard*, not like a dashboard.
**Used by.** SC-04 in all seven states.
**Anatomy.** The `GardenCanvas` at the same scale ladder, the same season and band and the same sprites as SC-01, with:
- **variety planks** instead of habit planks (e.g. "Purple foxglove");
- **no info affordance**, **no watered "done today" soil** and **no door** — the house's door is drawn, not a button;
- **no tap targets** — the plots are `<div>`s, because the partner writes nothing to the garden (FRD FR-084);
- **no rolling window, no count, no habit name** anywhere (FRD FR-085, NFR-011);
- **both figures**: he sits on the porch and she walks the path, following his scroll the same way she follows hers.

**Variants.** `loading` · `populated` · `empty`.
**States.** `default` · `error` · `offline`.

**What makes it not a dashboard.** **The partner's page has fewer words than the owner's, not more.** The owner's yard shows a season word, twelve habit names and a collection with marks. The partner's shows a season word, the varieties' names and the flowers. A dashboard has more data on the second user's screen than the first's; this has less, on purpose.

**The season and the band.** FRD FR-088 requires the partner's season to be computed from the same date function as the owner's, so the season sign is identical. The lighting band follows *his* clock, because the light is the viewer's evening.

**The empty state is the owner's empty state.** FRD FR-111 requires the partner's empty garden to render exactly as the owner would see it.

**Accessibility.** The plots are `role="img"` with `aria-label` naming the plant only: **"Foxglove, in flower."** The page's tab order is: the collection note, the install card, the notification line, and nothing else. He is here to look.

### 6.18 `SettingRow`

**Purpose.** One row in the settings sheet.
**Used by.** SC-03/default, SC-03/setup, SC-03/export-info.
**Anatomy.** A `.setting-row` with a two-line label on the left and a control on the right.
**Variants.** `toggle` (a switch, for the audio toggle) · `choice` (three options, for Lighting) · `stepper` (for the evening hour) · `action` (a button, for "Change passphrase") · `select` (the timezone, at setup) · `readout` (the export's last date, the KDF identifier).
**States.** `default` · `focus-visible` · `disabled` · `loading`.
**The audio toggle defaults to off.** FRD FR-070 requires audio to be muted by default with a persistent toggle. The row's label reads **"Sound"** and its hint reads **"Off by default. Turn it on for the sound of planting."** — the hint says what she gets, not what it is.
**The Lighting row.** Label **"Lighting"**, three options: **"Follow the clock"** (the default), **"Always day"** and **"Always night"**, stored in `localStorage` like the other owner preferences (FRD FR-069). The choice takes effect on the next page load, like the clock itself (§3.2).

### 6.19 `WindDownPanel`

**Purpose.** The evening close — the day's end, as a state of the garden screen rather than an interruption.
**Used by.** SC-01/wind-down.
**Anatomy.** After the evening hour the porch's `CollectionNote` (§6.25) changes its words from "View collection" to **"Today in the garden"**, and a tap opens the `CollectionCarousel` (§6.26) filtered to today:
```
┌────────────────────────────────────────┐
│  Today in the garden                   │
│  ┌──────────┐                          │
│  │ [bloom]  │  ◀ swipe ▶   one card per │
│  │ Purple   │              plant that  │
│  │ foxglove │              grew today  │
│  └──────────┘                          │
│  … last card: See the whole collection │
└────────────────────────────────────────┘
```
**Variants.** `default` (something grew today: the note reads "Today in the garden" and the carousel holds today's plants, then, once anything has bloomed, one card linking to the full collection) · `quiet` (nothing grew today: the note stays "View collection" and nothing changes).
**States.** `default` · `hidden` (outside the evening hour).
**What it shows.** FRD FR-122 is exact: only the plants that grew today (the plant on each plot tended or crossed today), and **no counts, no totals, no progress bar, and no reference to what was not done**. The first pass had a line reading "Three plants grew today"; it was a count, so it is gone, and the cards speak for themselves.
**It does not take the screen.** The yard stays where it was, still tappable (FRD FR-121). The only change on the yard is the note's two words; the panel is something she opens, not something that opens on her.
**What it must never show.** No "2 of 6". No "3 missed". No row of absent days. No streak. The panel is a list of *plants*, and a plant is the only unit this product has.

### 6.20 `StateBanner`

**Purpose.** The one-line message strip for every non-fatal condition.
**Used by.** SC-01/offline, SC-01/error, SC-01/write-failed, SC-02/error, SC-03/setup-error, SC-03/recovery-failed, SC-03/rotating, SC-04/error, SC-04/invalid-token, SC-04/push-denied.
**Anatomy.** A paper note pinned at the top of the screen, over the yard: a leading glyph, a message, and an optional trailing action, on paper with a pin.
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
**Anatomy.** Flat blocks in the shape of the content that will arrive, in `--color-surface-sunken` on `--color-surface-page`; on the yard, untextured soil patches on the season's lawn.
**Variants.** `garden` (twelve soil-patch shapes in the plots' places, no plants, no planks) · `sheet` (the mark row's seven blocks, or the sheet's rows) · `banner` (one strip).
**States.** `default` only. A skeleton is never interactive and never focusable.
**It reserves the exact final space.** A skeleton that does not reserve the layout's space causes a shift when the content lands, and on SC-01 that shift would move the plants she just tapped.
**There is no text in a skeleton, ever.** A skeleton containing greyed-out words is a loading state that has to be read twice.

### 6.22 `Toast`

**Purpose.** The confirmation that a copy action worked.
**Used by.** SC-03/default and SC-03/link-rotated, after "Copy link".
**Anatomy.** A small pill anchored to the bottom of the sheet, above the safe-area inset: **"Link copied"**, in `--text-sm`, on `--color-surface-raised`, with `--radius-full`, and `--shadow-md` so it floats clear of the sheet's content.

**Variants.** `default` · `hidden` (not rendered).

**States.** `default` · `dismissing` (the 150 ms fade-out).

**Behaviour.** It appears on the successful clipboard write and it disappears on its own after **2 000 ms** — it is a confirmation, not a message that needs acknowledging, and it never carries an action. It is rendered in the sheet's coordinate space, not the page's, so it cannot be dismissed by tapping outside it.

**It never carries a habit name, a count, or a comparison.** "Link copied" is the whole message. FRD FR-050a requires only that the copy action exist and work; the toast is this design's addition, and it is deliberately the smallest possible sentence.

**Accessibility.** The toast is `role="status"`, so it is announced once, politely, without stealing focus. It is `aria-live="polite"` by the role's own definition, and it is **not** `aria-live="assertive"` — a copy confirmation is never an emergency. The live region's removal is deliberate: the region's *absence* is not the signal, because the signal is the announcement.

---

### 6.23 `OwnerFigure`

**Purpose.** Her own figure in the yard: the player, who walks the path and waters what she tends.
**Used by.** SC-01 in every state but `loading`; SC-04 in every state but `loading` and `invalid-token`.
**Anatomy.** A `<div class="figure figure--owner" aria-hidden="true">` showing one 16 × 32 art px frame of `owner-avatar.png` (21 frames: idle, blink, walk down, walk up, walk sideways, watering, and four coming frames) or, in the night band, `owner-avatar-lantern.png` (21 frames, the same moves with a hand lantern, and the night coming frames). Long brown hair that falls past the shoulders, a raspberry sweater, dark trousers and boots, outlined in darker shades of her own colours. Her face is clear — no beard and no dark pixels along the jaw: her hair falls in strands outside the face, and her mouth is a small rose mark.

**Variants.** `day` (the morning, day and golden bands) · `lantern` (the night band: she carries a lit lantern, and the glow layer lights a small pool around her).

**States.** `idle` (standing on the path, blinking now and then) · `walking` (a four-frame walk cycle at `--duration-step` per frame, moving in whole art pixels) · `coming` (walking while off screen: see below) · `watering` (a watering-can pose held for `--duration-water`) · `placed` (reduced motion: she appears at her destination without walking).

**She follows the scroll, never in real time.** While the yard is scrolling she stands still. When scrolling stops she walks along the path to the row nearest the middle of the viewport, at a fixed walking pace, so a long scroll is a short stroll. **When she taps a plot**, the plant answers at once (§6.3, FR-021) and the figure then walks to that plot and waters it; the write does not wait for her, and her walk is never a loading indicator.

**When she is off screen, the yard shows she is coming.** If a walk starts with her above or below the viewport — a long scroll, or a tap on a plot she is far from — a small `.figure__coming` element is pinned near the viewport's top or bottom edge — inset 4 art px from it, plus the safe-area inset, so it never touches the screen's frame — on the path, on the side she is walking in from. It lies above the tint, on the path's own line. It shows a round paper bubble (`--color-sand-50` paper, a `--color-wood-700` rim) with her face in it — her hair, eyes, cheeks and rose mouth — and a short tail pointing at the edge she is coming from, plus two brown footprint dots (`--color-wood-700`) in the sand between the bubble and the middle of the screen, alternating in time with her walk cycle. It disappears the moment any of her is on screen, and when she arrives. It is drawn from her own sheet, so it is unmistakably her face; it is not an arrow, a counter or a glow, and it carries no text. Under reduced motion she is `placed`, so she is never off screen walking and the indicator never shows.

**At night the bubble carries her lantern.** In the night band the frames come from her lantern sheet: the paper is `--color-lantern-100`, warm as if lamplit; her lit hand lantern sits in the bubble's lower right beside her face; and the footprints are `--color-lantern-300` so they read on the dark path. The bubble lives outside the yard's tint layer, so it is never darkened, and her lantern lights the bubble the way a lamp lights the yard: the same core, halo and downward pool (§6.27), centred on the lantern in the bubble, on a screen-blended element laid over it. No filter touches the sprite (NFR-012).

**She never reacts to performance.** The figure has no happy, sad, tired, proud or waiting pose. She looks the same on a full day and on an empty one, after a week away and after a week of every habit. She carries no data, she is not in the projection (FRD FR-090), and nothing about her changes with a habit's state.

**On SC-04 she walks his scroll.** The partner's page shows the same figure following the partner's own scroll. She never walks to a plot there, because nothing on his page is tapped.

**Accessibility.** `aria-hidden="true"`: she is scenery, and everything she might say is already in the plots' accessible names. Under `prefers-reduced-motion` she is `placed`.

### 6.24 `PartnerFigure`

**Purpose.** The partner's figure, sitting on the porch: the person who visits the garden, drawn into it.
**Used by.** SC-01 in every state but `loading`; SC-04 in every state but `loading` and `invalid-token`.
**Anatomy.** A `<div class="figure figure--partner" aria-hidden="true">` on the porch bench, showing one 16 × 32 art px frame of `partner-avatar.png` (5 frames: seated, blink, two frames of lifting a mug, sip). Wine-red hair, a short trimmed beard, a green shirt and a mug.

**Variants.** `day` · `night` (the porch lamp is lit beside him and the glow layer lights the bench).

**States.** `idle` (seated, blinking now and then) · `sip` (he lifts the mug and drinks, now and then) · `still` (reduced motion: the seated frame only).

**He is always there and always the same.** He does not wave when she completes something, does not look away when she does not, and has no pose for a good or a bad week. He carries no data and is not in the projection (FRD FR-090). He is the person the garden is shown to, sitting where he can see it.

**Why the porch.** The owner's sketch put a notice board on the left of the house; the owner then asked for a porch there instead, with the partner on it. The porch railing also carries the `CollectionNote` (§6.25), so the one piece of information outside the plots sits next to the person who looks at the garden.

**Accessibility.** `aria-hidden="true"`. His idle animation is the slowest loop in the product (a blink every few seconds, a sip far less often) and stops entirely under `prefers-reduced-motion`.

### 6.25 `CollectionNote`

**Purpose.** The one small paper note pinned to the porch railing that opens the collection.
**Used by.** SC-01/populated, SC-01/wind-down, SC-01/offline, SC-01/error; SC-04/populated, SC-04/install-prompt, SC-04/push-denied, SC-04/error.
**Anatomy.** A `<button class="collection-note">` drawn as `collection-note.png` (32 × 32 art px: a paper slip, a pin and a short length of twine), with the words **"View collection"** in real text in `--color-sign-ink`, `--text-xs`, weight 700, and a 44 × 44 CSS px minimum hit area.

**Variants.** `collection` ("View collection") · `today` (after the evening hour on SC-01, when something grew today: "Today in the garden", §6.19) · `hidden` (while loading, and on either page until something has bloomed, unless the evening's `today` applies: nothing has bloomed, so there is nothing to collect, and no note promises a collection that is not there).

**States.** `default` · `hover` · `pressed` (the paper lifts one art pixel) · `focus-visible` · `lit` (the night band: the note stacks above the tint).

**One note replaces two.** The first pass had a season note and an "N of 7" note; the owner replaced both with this single note. The season moved to the house (§6.8). The window's seven marks moved to the collection cards, and its count to the habit sheet (§7.1).

**It carries no count.** "View collection", never "View collection (14)" or "14 found". A count on the note would be a lifetime total, which invariant 8 forbids.

**Accessibility.** The button's accessible name is its text. It opens the carousel in a `Sheet` (§6.12) and focus moves to the sheet's title.

### 6.26 `CollectionCarousel`

**Purpose.** The collection: one card for each variety she has grown to bloom, and what each one stands for.
**Used by.** SC-01/populated and SC-04/populated (opened from the `CollectionNote`, §6.25); SC-01/wind-down (filtered to today, §6.19).
**Anatomy.** A `Sheet` (§6.12) holding a horizontal list with native `scroll-snap-type: x mandatory`, one `.carousel__card` per variety found:
```
┌──────────────────────────┐
│        [ bloom ]         │  the variety's bloom sprite at 4×
│     Purple foxglove      │  --text-lg, 600
│     Read · 20 minutes    │  owner only: the habit and its target
│     ● ● ○ ● ● ○ ●        │  owner only: the habit's mark row
└──────────────────────────┘
```
**Variants.** `owner` (SC-01: bloom, variety name, the habit it stands for, the habit's seven marks as a compact `RollingWindowIndicator` (§6.5), with no written count) · `partner` (SC-04: bloom and variety name only — no habit, no marks, no count) · `today` (SC-01/wind-down: only the plants that grew today, then one last card, "See the whole collection").

**States.** `default` · `focus-visible` (the close button and the last evening card) · `empty` (never shown: the note is hidden until something has bloomed; the evening's `today` view, which shows plants at any stage, leaves out its last card until then).

**A flower counts as found once it has bloomed.** A variety joins the collection when a plant of it first reaches `bloom`, on both pages (FRD FR-087). Plants never regress and are never deleted, so a card never disappears.

**A bonus flower can stand for several habits.** Each core family belongs to one habit, so its card has one habit row. All six bonus habits grow the same `perennial` family, so a perennial card shows **one habit row — name, target and seven marks — for each habit that has grown that variety to bloom**, in plot order. A habit that has not grown it is not listed and not hinted at.

**Fixed order, nothing missing.** Cards follow the family order, then each family's variety order (FRD R-08), with each hybrid after its two parents. A new variety takes its place in that order; nothing marks it "new". There is **no counter, no empty silhouette of an undiscovered variety, and no per-card count** of how many of that variety she has. A silhouette is a gap drawn as a shape, and a "12 of 63" is a completion meter (§10).

**Swiping.** Native scroll-snap, so a swipe, a trackpad, the arrow keys and a screen reader's swipe all work without script; each card is at least the sheet's width less a peek of the next card, so the reader can see there is more.

**Accessibility.** The list is `role="list"` with `aria-label="Collection"`; each card is a `role="listitem"` with an accessible name of the variety and, on the owner's page, the habit or habits: **"Purple foxglove. Read."**, **"Lavender perennial. Stretch, Journal."** On SC-04 a card is named by the variety alone: **"Purple foxglove."**

### 6.27 `LightingLayer`

**Purpose.** The clock's light over the yard: a tint for the band and a glow for the lanterns.
**Used by.** SC-01 and SC-04 in every state.
**Anatomy.** Two sibling elements over the yard's sprite layer, both `aria-hidden="true"` and `pointer-events: none`:
- `.yard__tint` — a flat fill of `--color-band-<band>` at `--band-<band>-opacity` with `mix-blend-mode: multiply` (§3.10);
- `.yard__glow` — `--color-glow` light with `mix-blend-mode: screen` for each lit lantern, the house's windows and her hand lantern. **Each lamp's light has three parts**: a small, bright core at the flame (near-white gold, falling off within a few art pixels), a soft halo around it, and a **pool that falls mostly downward** — an ellipse centred below the flame, taller than wide, so the post, the plank and the ground beneath are lit and the sky above is not. Her hand lantern throws the same light, a little smaller.

**Variants.** `morning` · `day` (no tint, no glow) · `golden` · `night`.

**States.** `default` · `pulse` (night only: each lantern's glow alternates between two steps every `--duration-lantern`; none under reduced motion).

**Why blend layers and not filters.** NFR-012 forbids `filter`, `blur` and sub-pixel transforms on the sprite layer, because they resample pixel art. A blend layer is a separate element composited over the sprites: the sprites' pixels are never resampled, so the grid stays crisp in every band. **[INFERENCE]**

**Where it sits.** Both layers are children of `.garden-canvas`, after the yard's column, so they cover the lawn out to both edges of the viewport. The canvas is the yard's only stacking context: the column, the house, the porch and the plots create none, or their text would be trapped under the tint. The build fails if the token file gives one of them a property that does.

**What sits above it.** At night the planks, the season sign and the collection note stack above both layers (`--z-raised`), so text is never darkened (§3.10). Every other band leaves them under it, and the build checks their contrast as tinted.

**The band is chosen once.** The page reads the clock on load, picks the band and writes `data-band`; no timer moves the light while the page is open (invariant 1).

### 6.28 `DevScenePicker`

**Purpose.** A control for checking the yard in every band and season, and every plant at every stage, without changing the device clock or the garden's data.
**Used by.** SC-01 and the owner's other screens, in local and staging builds only (stack decision D16); never present in a production bundle, and never on SC-04 or any other `/g/` page.
**Anatomy.** A `Dev menu` button fixed to the bottom right corner opens a small panel, at most half the screen high, with four parts. **Pretend garden** is a switch, `Use pretend garden`: on, the app draws a second garden that starts as bare soil and lives in this page's memory. Its buttons (`− 1 day` · `+ 1 day` · `+ 7 days` · `Tap every bed` · `Back to today` · `Clear`) move its date, record its six core habits, and empty it, and a line shows its date. Off, or after a reload, the saved garden is back untouched. **Light band** is a row of pills (`as loaded` · `morning` · `day` · `golden` · `night`): a choice rewrites `data-band` and `data-theme` on `<html>`, and `as loaded` hands the page back to the app. **Season** is a row of pills (`as loaded` · `spring` · `summer` · `autumn` · `winter`) that rewrites `data-season` on the canvas, which changes the lawn and the path and nothing else. **Plant stages** shows every family and variety at `seedling`, `sprout`, `bud` and `bloom`, drawn from the shared definitions and the same sprite sheets as the yard.
**Variants.** `closed` · `open`.
**States.** `default` · `focus-visible` · `selected` (the current band or season, in `--color-brand`).
**It is not a setting.** The owner's own override is the Lighting row in Settings (§6.18), stored in `localStorage`; the picker only rewrites what the `LightingLayer` (§6.27) reads. The picker stores nothing, sends nothing and resets on reload. It never moves the date of the saved garden, fills it or clears it: those are for the pretend garden alone, whose store is given a stand-in for the network (D16). While the pretend garden is on, the button reads `Dev menu: pretend garden`, so it is never taken for the real one.
**Gated at build time.** The component is behind `VITE_IS_DEV`, which the committed `.env.staging` and `.env.development` files set to `true` and `.env.production` sets to `false`, so a production build tree-shakes it out; `scripts/check-prod-bundle.sh` checks the production bundle for its class name.
**Accessibility.** The pretend garden's part is a `group` named by its heading; the switch is a checkbox and the date line a `status`, so a move is announced. The band and season rows are each a `radiogroup` with a visible label; each pill is a `radio` at least 44 CSS px tall and wide. The button carries `aria-expanded`. The panel names plants, never habits (NFR-011).

---

## 7. Screen specifications

### 7.0 The screen map

```
  SC-03/setup  (first run)
        └──(passphrase accepted, garden created)──► SC-01/empty

   SC-01 The garden  ──┬── tap a core plot ─────────► SC-01/tapped
      (route: /)       │        └──(write confirmed)──► SC-01/populated
                       │        └──(write failed)────► SC-01/write-failed ──► SC-01/populated
                       ├── tap a bonus plot ────────► SC-01/tapped  (and the plot opens)
                       ├── tap a plot's plank ──────► SC-02/default
                       ├── tap the porch note ──────► the collection carousel (a sheet)
                       ├── tap the house door ──────► SC-03/default
                       └── after the evening hour ──► SC-01/wind-down

   SC-02 Habit detail sheet
                       ├── close ──────────────────► SC-01 (previous state)
                       └── history request fails ──► SC-02/error

   SC-03 Settings & about
                       ├── close ──────────────────► SC-01 (previous state)
                       ├── rotate the viewer link ─► SC-03/rotating ──► SC-03/link-rotated
                       └── on a new phone, no local token ─► SC-03/recovery ──► SC-01/populated

   SC-04 The partner's garden  (route: /g/:token)
                       ├── any state ──────────────► SC-04/populated  (one fetch on load)
                       └── tap the porch note ──────► the collection carousel, flowers only

   SC-01, SC-03  ──(no connection)────────► SC-01/offline
   SC-01, SC-04  ──(unexpected error)─────► SC-01/error, SC-04/error
```

**The collection is not a screen.** It is a sheet opened from SC-01/populated or SC-04/populated, carrying no state of its own, so the FRD's four screens and twenty-seven states stand unchanged.

### 7.1 SC-01 — The garden (`/`)

**Layout intent.** The farmyard, full-bleed, in one vertical scroll. The house sits at the top of the scroll with the season on its wall and Settings behind its door; the porch and the collection note are on its left, the dog house on its right; the plots run down both sides of the path, core plots first. Her figure walks to wherever she stops scrolling. The thumb reaches every plot because the yard scrolls to it, not because the plots are crammed into the first screen.

```
┌─────────────────────────────────────┐
│   ╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾╲               │
│  ╱  farmhouse  [spring] ╲  ← SeasonSign (§6.8); the door opens SC-03
│  │  ▢  [door]  ▢       │            │
│ ┌porch┐            ┌dog house┐      │  ← PartnerFigure (§6.24) on the bench,
│ │ ☺ ▭ │ [View      │   ⌂     │      │    CollectionNote (§6.25) on the railing
│ └─────┘ collection]└─────────┘      │
│   ▒▒▒ ¦ │░░░░│ ¦ ▒▒▒                │  ← Plot (§6.2) · path · Plot
│  [Read]   │░░│  [Exercise]          │    planks: PlotCaption (§6.4)
│   ▒▒▒ ¦ │░☻░│ ¦ ▒▒▒                 │  ← OwnerFigure (§6.23) on the path
│  [Hydrate]│░░│  [Cook]              │
│     …  four more rows below  …      │
└─────────────────────────────────────┘
```

**The state table.** Every row is an FRD §4.2 state.

| FRD state | Rendering |
|---|---|
| `SC-01/empty` | The house with its season sign, the porch with him on it, the dog house, and her figure on the path. The six core plots as **tilled soil** with their name planks and the six bonus plots as **wild grass with a stake** and no plank. No collection note yet. One paper note at the top, in `--text-base`: **"Tap a bed to plant something."** **No empty-state shame** — no "no habits yet", no "0 of 6", no tutorial gate, no arrow pointing at the first plot. FRD SC-01/empty requires exactly this. |
| `SC-01/loading` | The ground, the house and the season sign (the season is known from the clock, not from the projection). A `Skeleton` of twelve soil patches in the plots' places, **no plants, no planks, no figures**. FRD FR-110 forbids partial data. |
| `SC-01/populated` | **Every** plot with its plant and its stage, on soil, watered soil or lawn as its state says; every locked bonus plot as wild grass with a stake; the name planks, which are also the way to each habit's sheet (`GardenInfoAffordance`, §6.9); both figures; and the `CollectionNote` (§6.25) on the porch railing. **The window count is not on the yard**: it lives on the habit's collection card as seven marks, and in its sheet in words (FRD SC-01/populated, owner decision Q9). Any cross invitation shows as twine on the plot's lantern post and a paper note (`CrossInvitation`, §6.10); a successful cross opens with the `CrossBloom` (§6.11). |
| `SC-01/tapped` | The tapped plot shows the result **immediately**, before any network round trip (FRD FR-021, FR-022). Its soil turns to watered soil, and one of three things happens to the plant (FRD R-05): a **new seedling** is inserted with `--animate-sprout`; the plant **changes stage** with that stage's own motion (§8.3); or, on the days between two stages, the plant stays as it is and the watered soil is the visible result. The plank carries the `pending` dot. Her figure then walks over and waters it; the write never waits for her. **The rest of the yard is unchanged**, unless the date has changed since the page was opened: then every plot first returns to plain soil and the marks move along (FRD R-24), and this tap waters the first plot of the new day. |
| `SC-01/write-failed` | The affected plot shows its **prior state** — a new seedling is taken away and the plant that stood there before is back, or a plant that had grown returns to its earlier stage, and the soil returns to its previous frame (FRD FR-025, FRD SC-01/write-failed). Her figure, if still walking there, stops and stands; she does not react. A `StateBanner` variant `alert`: **"The garden couldn't be updated just now."** with a single **"Try again"** action. **No apology, no "you failed", no red.** |
| `SC-01/offline` | The yard still renders from the cached shell and the last known projection. A `StateBanner` variant `quiet`: **"You're offline. The garden can't be updated right now."** The plots are **disabled** — `aria-disabled="true"`, the tap does nothing — because a tap cannot be recorded (FRD FR-124, FR-027). The figures stay; the collection still opens. |
| `SC-01/error` | An inline `StateBanner` variant `alert`: **"Something went wrong loading the garden."** with **"Try again"**, which refetches the projection. **The yard's last known content is retained** beneath the note (FRD FR-107). Per FRD FR-109, this is never rendered as "the garden is empty": a network failure must never look like a lost garden. |
| `SC-01/wind-down` | The yard is unchanged and still tappable (FRD FR-121). The porch note reads **"Today in the garden"** when something grew today, and opens the carousel filtered to today's plants (`WindDownPanel`, §6.19), ending, once anything has bloomed, in a card linking to the full collection. If nothing grew today the note stays "View collection". **No counts of habits, no totals, no "what was missed"** (FRD FR-122). |

### 7.2 SC-02 — Habit detail sheet (the `Sheet` (§6.12) over SC-01)

**Layout intent.** One job: the history of one habit. The paper sheet rises over the yard, which stays visible and dimmed behind it. It opens from the habit's plank.

```
┌─────────────────────────────────────┐
│            ~~~~ twine ~~~~          │  ← the pull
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
│  Lighting   Follow the clock    [▾]  │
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
| `SC-03/default` | The five sections, including the `LinkRow` (§6.14), the `ExportPanel` (§6.15) and the `SettingRow` (§6.18): **Passphrase** (the current passphrase's KDF identifier, and a "Change passphrase" action — the *change* action itself is a proposed addition per FRD §11, so the row shows the identifier and a disabled-looking "Change passphrase" that is honest about being unavailable); **Sharing** (the viewer's capability link, a "Copy link" action, a "Rotate link" action, and a "Revoke link" action; on a device with no copy of the link, the `no-copy` variant); **Export** (the export's last date and row counts); **Preferences** (the Lighting choice; the evening wind-down hour; the audio toggle); **About** (the product name, the version, and the stack summary). |
| `SC-03/setup` | The `PassphraseField` (§6.13); **the strength requirement stated in plain words**; **the statement that the passphrase is the only way back in**; the timezone selector, defaulting to the device's timezone. The "Create my garden" action is **disabled** until the passphrase meets the minimum. |
| `SC-03/passphrase-weak` | A plain message from the `PassphraseField` (§6.13) naming the specific shortfall: **"Use at least 12 characters, or a phrase of 20."** and, when the length is there but the classes are not, **"Use three of: lowercase, capitals, digits, a symbol."** The "Create my garden" action remains disabled. The field keeps its value. |
| `SC-03/setup-error` | An inline `StateBanner` variant `alert`: **"The garden couldn't be created just now."** with **"Try again"**. **The `PassphraseField` retains its value** (FRD FR-115). |
| `SC-03/recovery` | A `PassphraseField` (§6.13); the statement that **this passphrase is the only way back in**; the statement that **the garden's data is safe and only the access is not**. On success the owner enters SC-01. |
| `SC-03/recovery-failed` | The `PassphraseField` shows **"That passphrase doesn't match."** with no further detail — FRD FR-059 requires a generic message. The field retains its value. |
| `SC-03/rotating` | The `LinkRow` (§6.14)'s Rotate action in a **loading** state (a spinner in place of its label); **the link row dimmed**. FRD FR-116 requires the action to be disabled for the duration and re-enabled if the rotation fails. |
| `SC-03/link-rotated` | The `LinkRow` (§6.14) shows the **new** capability link, shown **once**, in full, with a "Copy link" action (which confirms with the `Toast`, §6.22) and, when it replaced one, the warning that the old link no longer works: **"The old link no longer works."** FRD FR-053 requires the new link to be returned exactly once, and FRD FR-050b requires the plaintext to be shown only here. |
| `SC-03/export-info` | The `ExportPanel` (§6.15) expanded: the export's path, format, schedule, **and what the export does *not* contain** — the passphrase and the tokens — plus the restore procedure: **"To restore, create the tables from the DDL in manifest.json, then load the CSVs."** FRD SC-03/export-info requires all four. |

**The passphrase statements, verbatim.** FRD FR-048 requires the setup and recovery screens to say plainly that the passphrase is the only way back in, that there is no email, no reset link and no recovery code, and that the garden's data is safe but its access is not. The copy is:

> **"Your passphrase is the only way back into this garden. There is no email, no reset link, and no recovery code. The garden's data stays safe; access to it does not."**

That sentence is the reason SC-03 exists in its own right. It is the least pleasant screen in the product and it is also the most honest one.

### 7.4 SC-04 — The partner's garden (`/g/:token`)

A notification opens the same screen at `/g/`, which uses the token stored on his phone (FRD R-20).

**Layout intent.** The same farmyard, in the same scroll: the same house and season sign, him on the porch, her on the path, the same plots — and **almost no words**. The planks name the flowers, not the habits.

```
┌─────────────────────────────────────┐
│  🔔 Add this to your Home Screen to  │  ← NotificationPermissionCard (§6.16)
│     get notified when something      │
│     blooms.        [ Add to Home ]  │
│   ╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾╲               │
│  ╱  farmhouse  [spring] ╲  ← the same SeasonSign, the same word
│ ┌porch┐            ┌dog house┐      │
│ │ ☺ ▭ │ [View      │   ⌂     │      │  ← PartnerGardenFrame (§6.17)
│ └─────┘ collection]└─────────┘      │
│   ▒▒▒ ¦ │░░░░│ ¦ ▒▒▒                │    plots are pictures, not buttons
│ [Purple   │░☻░│ [Giant              │    planks name the variety
│ foxglove] │░░│  sunflower]          │
└─────────────────────────────────────┘
```

| FRD state | Rendering |
|---|---|
| `SC-04/loading` | A `Skeleton` of the yard with the season sign. The season is known from the clock, so the sign is real immediately; the plots are soil-patch skeletons until the projection lands. |
| `SC-04/populated` | The season sign; every plot with its plant, its stage, and **whether it is in flower**, with a variety plank; both figures; the varieties found, behind the porch's "View collection" note as a carousel of blooms and names; any cross invitations, **as information only**. When notifications are on, the `NotificationPermissionCard` (§6.16) shows its `on` variant. **No counts, no windows, no habit names, no per-habit anything** (FRD FR-085). |
| `SC-04/empty` | The season sign, both figures and the empty plots, **rendered exactly as the owner would see them** (FRD FR-111), with no collection note. One neutral line: **"Nothing's growing yet."** — never "the garden is empty", never "there's nothing here". |
| `SC-04/install-prompt` | The `NotificationPermissionCard` (§6.16), a plain, non-nagging line above the garden. Before the app is installed, where push needs that: **"Add this to your Home Screen to get notified when something blooms."**, with an install action where the platform offers one. Where push works: **"Get notified when something blooms."** and **"Notify me"** (FRD FR-075, FRD FR-076b). |
| `SC-04/push-denied` | The `NotificationPermissionCard` (§6.16) in its denied variant: a single line: **"Notifications are off."** With **no further prompting and no repeat request** (FRD FR-113). The garden is unaffected — every plant, every stage, every wildflower ring is exactly as it was. |
| `SC-04/invalid-token` | **"This garden link doesn't work any more."** + a plain line: **"Ask for a new link."** **No hint about whether the garden exists** (FRD FR-108, FRD FR-103 — the 401 body and the 404 body are identical). |
| `SC-04/error` | An inline `StateBanner` variant `alert`: **"Something went wrong loading the garden."** with **"Try again"**. **The last successfully loaded projection is not discarded** (FRD FR-112) — on a transient failure the garden he was already looking at stays on screen under the message. |

**What SC-04 does not contain, and the rule behind each absence.**

| Absent | Rule |
|---|---|
| Any habit name | NFR-011, FRD FR-085. The projection has no field that could carry one. |
| Any window, count or number | FRD FR-085, FRD FR-040. The projection has no field that could carry one. |
| Any tap target inside the garden | FRD FR-084 — the partner writes nothing to the garden, so nothing in it is a button. |
| Any "N of the last 7" | The `RollingWindowIndicator` is never rendered on SC-04. |
| Any "done today" | FRD R-19 excludes the flag from the projection, so no plot on SC-04 ever shows watered soil. |
| Any comparison, and any second person | FRD FR-019, research §8.2. There is no "you" and no "she" anywhere in the partner's build. |

**The partner's page is fetch-on-load and never updates.** FRD FR-083 and stack D-13 require it, and the design honours it by having **no refresh affordance at all** — not even a "reload" button, because a reload button invites the reader to expect a live page. His garden is a photograph of a moment.

### 7.5 The copy, collected

Every user-visible string this design ships, in one place. **The build asserts that the FRD's NFR-010 regex matches none of them**, and that no string in the SC-04 column names a habit.

| Surface | String | Screen |
|---|---|---|
| Season sign | `spring` / `summer` / `autumn` / `winter` | SC-01, SC-04 |
| Name plank | the habit's name, e.g. `Read` | SC-01 |
| Name plank (partner) | the variety, e.g. `Purple foxglove` | SC-04 |
| Collection note | `View collection` | SC-01, SC-04 |
| Collection note, evening | `Today in the garden` | SC-01/wind-down |
| Collection card | `Purple foxglove` · `Read · 20 minutes` | SC-01 |
| Collection card (partner) | `Purple foxglove` | SC-04 |
| Collection, last card | `See the whole collection` | SC-01/wind-down |
| Garden, empty | `Tap a bed to plant something.` | SC-01/empty |
| Window, in the sheet | `4 of the last 7` | SC-02 |
| Habit target | `20 minutes` / `6 glasses` / `1 meal` / `1 task` / `15 minutes`; bonus: `1 session` / `1 new recipe` / `1 call` / `15 minutes` / `10 minutes` / `1 entry` | SC-02, SC-03/setup |
| Cross invitation | `A purple foxglove and a white foxglove could cross.` | SC-01 |
| Cross action | `Cross` | SC-01 |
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
| Action | `Copy link` / `Copy the new view link` / `Make a new link` | SC-03 |
| Action | `Rotate link` | SC-03 |
| Action | `Revoke link` | SC-03 |
| Action | `Create my garden` | SC-03/setup |
| Action | `Open my garden` | SC-03/recovery |
| Action | `Add to Home Screen` | SC-04 |
| Action | `Notify me` / `Turn off` | SC-04 |
| Action | `Cross` | SC-01 |
| Action | `Close` | SC-02 |
| Plant list, before the first plant | `no plants yet` | SC-02 |
| Heading, plant list | `Plants` | SC-02 |
| Setup | `Your passphrase is the only way back into this garden. There is no email, no reset link, and no recovery code. The garden's data stays safe; access to it does not.` | SC-03/setup, SC-03/recovery |
| Setup | `Use at least 12 characters, or a phrase of 20.` | SC-03/passphrase-weak |
| Setup | `Use three of: lowercase, capitals, digits, a symbol.` | SC-03/passphrase-weak |
| Setup | `Dogwood Grove` (the screen title) | SC-03/setup, SC-03/recovery |
| Setup | `Passphrase` (the field label) | SC-03/setup, SC-03/recovery |
| Setup | `Show passphrase` / `Hide passphrase` (the reveal toggle's accessible name) | SC-03/setup, SC-03/recovery |
| Setup | `Time zone` (the selector label) | SC-03/setup |
| Sharing | `Anyone with this link can see the garden.` | SC-03 |
| Sharing | `A new link replaces any earlier one.` | SC-03 |
| Preferences | `Off by default. Turn it on for the sound of planting.` | SC-03 |
| Preferences | `Lighting` · `Follow the clock` · `Always day` · `Always night` | SC-03 |
| Dev mode | `Dev menu` · `Dev menu: pretend garden` · `Pretend garden` · `Lives in this page only. Nothing is saved.` · `Use pretend garden` · `− 1 day` · `+ 1 day` · `+ 7 days` · `Tap every bed` · `Back to today` · `Clear` · `(today)` · `(+N d)` · `(−N d)` · `Developer menu` · `Light band` · `Season` · `as loaded` · `morning` · `day` · `golden` · `night` · `spring` · `summer` · `autumn` · `winter` | SC-01 and the owner's other screens (local and staging builds) |
| Dev mode | `Plant stages` · `foxglove, purple` (each family and variety) · `seedling` · `sprout` · `bud` · `bloom` | SC-01 and the owner's other screens (local and staging builds) |
| Export | `Last export 19 December` · `128 plants, 412 check-ins` | SC-03 |
| Export, expanded | `The export never contains your passphrase, your tokens, or your notification address.` | SC-03/export-info |
| Export, expanded | `To restore, create the tables from the DDL in manifest.json, then load the CSVs.` | SC-03/export-info |
| About | `Dogwood Grove 1.0.0` | SC-03 |
| Partner, empty | `Nothing's growing yet.` | SC-04/empty |
| Partner, install | `Add this to your Home Screen to get notified when something blooms.` | SC-04/install-prompt |
| Partner, notify | `Get notified when something blooms.` | SC-04/install-prompt |
| Partner, notify | `Notifications are on.` | SC-04/populated |
| Partner, notify | `Notifications couldn't be changed just now.` | SC-04/install-prompt, SC-04/populated |
| Partner, cross | `A purple foxglove and a white foxglove could cross.` | SC-04/populated |
| Accessible name, bed | `Read. Foxglove, bud. Today is done.` | SC-01 |
| Accessible name, bed, before today's tap | `Read. Foxglove, bud. Not yet today.` | SC-01 |
| Accessible name, bed, nothing planted yet | `Read. Tilled soil. Not yet today.` | SC-01 |
| Accessible name, bed (partner) | `Foxglove, in flower.` | SC-04 |
| Accessible name, mark row | `4 of the last 7 days` | SC-01, SC-02 |
| Accessible name, action | `Cross the purple foxglove and the white foxglove` | SC-01 |
| Accessible name, plank | `Read. Details.` | SC-01 |
| Accessible name, door | `Settings` | SC-01 |
| Accessible name, link | `Copy the view link` · `Rotate the view link` · `Make a new view link` | SC-03 |
| Accessible name, notifications | `Add Dogwood Grove to your Home Screen` · `Turn off notifications` | SC-04 |
| Accessible name, collection card | `Purple foxglove. Read.` | SC-01 |
| Accessible name, collection card (partner) | `Purple foxglove.` | SC-04 |
| Accessible name, collection | `Collection` | SC-01, SC-04 |
| Announcement | `Spring now.` | SC-01, SC-04 |
| Announcement | `A purple-white foxglove opened.` | SC-01 |
| Announcement | `A purple foxglove and a white foxglove could cross.` | SC-01 |

---

## 8. Motion specification

### 8.1 The governing rule

**Nothing in this product animates to celebrate, and nothing animates to hurry.** The garden's motion vocabulary is four verbs: **rise** (something grew), **open** (something bloomed), **drift** (the season turned), and **walk** (her figure goes to where she is looking, or to what she tapped). There is no fifth verb, and in particular there is no verb for "you achieved something", because the product has no achievement state — it has a plant.

**The corollary, which is the rule that does the most work: no single motion runs longer than 900 ms except a walk, her watering pose (1000 ms) and the season's slow drift (1200 ms), and nothing loops except the idle life of the scene.** The loops are the pending marker (6 s), the busy spinner while something loads, the night lanterns (4 s, two steps) and the figures' idles — a blink every few seconds, a sip far less often. Each is slow and small enough to be ambient rather than attention-seeking, and every one stops under reduced motion. A walk is as long as the path it covers, at a fixed pace, and it never blocks a tap. **[INFERENCE]** A cozy game's failure mode is a screen that is always moving; a garden that never settles is a garden she cannot look at.

### 8.2 The motion table

| Interaction | Property animated | Duration | Easing | Reduced-motion fallback |
|---|---|---|---|---|
| **Tap → sprout** (the reward moment) | `opacity` 0→1 and `transform: translateY(4px) scaleY(0.4)` → `translateY(0) scaleY(1)` | **420 ms** | `--ease-emphasized` | **The plant appears immediately, at its final size, with no movement.** The sprout's *end state* is the information; the movement is not. This is the one animation with a documented exception in the token file (EXCEPTION 2) |
| Tap → sound | — | 0 ms (synchronous) | — | The sound is muted by default (FR-070); under reduced motion the audio toggle is unaffected, because audio is not motion |
| Tap → watered, no stage change | the soil frame swaps to watered soil | 0 ms (synchronous) | — | Unchanged: it is a swap, not a movement |
| Stage advance: seedling → sprout | `transform: scale(0.6)` → `scale(1)`, the seedling fading out beneath over 300 ms | 420 ms | `--ease-emphasized` | **Instant swap.** The stage change is a *fact*, not an event |
| Stage advance: sprout → bud | `opacity` cross-fade between the two sprites | 300 ms | `--ease-standard` | **Instant swap.** No cross-fade — the plant changes, it does not dissolve |
| Stage advance: bud → bloom | `opacity` 0→1 and `transform: scale(0.72)` → `scale(1)`, the bud fading out beneath over 300 ms | **900 ms** | `--ease-emphasized` | **Instant.** The bloom is the only long animation and it is still under a second |
| The cross-bloom | the bloom's scale | 900 ms | `--ease-emphasized` | **Instant.** The hybrid appears at full size |
| The season change | the ground layer's `opacity`, cross-fading two tile sets | 1200 ms | `--ease-linear` | **Instant.** The season's colours change at once (EXCEPTION 3) |
| Her walk after a scroll | `top` and `left` in whole art pixels, and a four-frame walk cycle | `--duration-step` per frame; about 40 art px per second | `steps()` | **She is placed.** She appears at her destination, standing, with no walk |
| Her walk to a tapped plot, and watering | the same walk, then the watering pose | the walk, then `--duration-water` | `steps()` | **She is placed beside the plot, in the watering pose for one frame, then idle.** The plant's own change has already happened |
| The "she is coming" peek, while she walks off screen | the peek's visibility, and her two footprint frames swapping with her walk cycle | `--duration-step` per frame, for as long as she is off screen | `steps()` | **Never shown.** She is placed, so she is never walking off screen |
| A plant's sway as she passes | `translate` by one whole art pixel and back | `--duration-sway` | `steps(1, end)` | **Removed.** The plant stands still |
| The figures' idle: a blink, his sip | a sprite-frame swap | one frame (~160 ms) every few seconds | `steps()` | **Removed.** Each figure holds its idle frame |
| The night lanterns | the glow disc's opacity between two steps | `--duration-lantern`, infinite | `steps(2, jump-none)` | **Removed.** The lanterns stay lit at the brighter step |
| The pending marker | `opacity` 1 → 0.85 → 1 | 6000 ms, infinite | `--ease-linear` | **Removed.** The marker is a solid dot at full opacity |
| The write-failed rollback | a cross-fade from the plant shown to the one that stood there before the tap, or to bare soil if there was none; the soil frame swaps back | 200 ms | `--ease-standard-accelerate` | **Instant swap** to how the plot looked before the tap |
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

**The stage transitions are cross-fades, and there is no "while you were away" reveal.** FRD R-04 makes a plant's stage **monotone** — it advances and never regresses — so a stage change happens at most once per day per plant and the plant's *old* state is always wrong. Two options: a one-shot "while you were away" reveal that plays once when the app opens, or a gentle cross-fade at the moment of the change. **The cross-fade wins**, for a reason that is about the product's voice rather than about taste: a "while you were away" reveal is a *summary of her absence*, and the product's whole position is that absence is not an event. **[INFERENCE]** A stage changes with a tap, with one exception: a plant that finished growing in winter opens when spring comes (FRD R-14). The design renders that as *the garden being slightly further along this morning* — it is simply in bloom when the app opens, with no reveal, which is exactly what a fanfare would not be.

**The season change is a slow, ambient drift.** FRD R-13 makes the season change the seasonal backdrop, and the research wants a "slow seasonal cycle" that gives a rhythm novelty cannot **[SOURCED 1]**. 1200 ms with a linear easing and no other motion is the whole treatment: the old ground cross-fades into the new over a second and a bit, the sign's word changes, and nothing else happens. **[INFERENCE]** There is no falling-leaf animation, no snowfall, no "summer is here" message. The season's arrival is carried by **the fact that the yard looks different**, which is the way a real season arrives. In practice she sees it once, on the first open of a new season.

**Why the number in "N of the last 7" never animates.** This is the rule from the sibling design that carries over most directly: *nothing that represents an authoritative value may be animated*. A tween between two window values shows a number that is not the number, in order to show it more prettily. The window is a fact about the last seven days, and the only honest way to show a fact is to show it.

### 8.4 The forbidden list

**These animations are forbidden anywhere in this product, with no exceptions:**

1. **Bouncing, elastic overshoot, or any spring curve.** The sprout settles; it does not bounce. A plant that bounces is a cartoon of a plant, and the whole aesthetic is that the pixel art is *made*, not animated. **[INFERENCE]**
2. **Confetti, streamers, particle bursts, or a sparkle.** A cross-bloom gets a new colour opening and nothing else. The watered soil's glints are drawn pixels in the soil frame, not a sparkle effect: they do not move. Research §6.2 forbids variable-ratio reward theatrics and §7's cozy principles forbid the shiny-and-jingly register **[SOURCED 1]**. **[INFERENCE]** The cross is the rarest event in the game; a fireworks display for it would be the single loudest thing in a product whose thesis is that nothing needs to be loud.
3. **A shake, a flash, or a red flash on an error.** The write-failed state is a banner and a plot that quietly goes back to how it was. **[INFERENCE]** A shake on a failure is the interaction's way of saying *this is your fault*, and the product has already decided that it is not.
4. **A count-up, count-down, or odometer tween on any number.** §8.3.
5. **A streak flame, a progress ring, a percentage sweep, or a fill animation on a bar.** These are not merely unused; they are the vocabulary of the product this one refuses to be.
6. **A looping animation anywhere except the pending marker, the busy spinner, the night lanterns and the figures' idles.** Each is slow, small and on one element; there is no looping ambient particle, no drifting cloud, no swaying field. **[INFERENCE]** A busier loop would be the point at which the garden becomes a screensaver.
7. **Any animation that implies a value is settling.** The same rule as the sibling: if the server's value changes, it changes *immediately*. There is no "correcting" animation, because a correcting animation tells the user the previous value was a guess.
8. **Any animation on the plant's *colour*.** A plant does not change colour because it grew; it changes *species* or it changes *size*, and both happen in one frame.
9. **A rotate, a spin-in, an animated flip, or a 3-D transform on any sprite.** The sprites are placed in a flat garden. A rotation would break the pixel grid and would read as a sticker. The one mirror allowed is her side walk: it is drawn facing one way and set to `scale(-1, 1)` for the other, a whole-pixel mirror that never animates.
10. **A figure that reacts to a habit.** No cheer when she taps, no slump when she does not, no wave from him when something blooms. The figures walk, water, blink and sip, and those are the same every day.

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

**Every animation has a non-motion equivalent.** This is the table's fourth column, and it is the one that matters: under reduced motion the sprout still *appears*, the stage still *changes*, the season still *changes*, the banner still *appears*, the sheet still *opens*, the spinner still *spins*, the pending marker still *marks*, her figure still *stands where she is looking*, and the lanterns still *shine*. **Nothing is communicated by motion alone.**

### 8.6 Audio and haptics

**Audio is muted by default** (FRD FR-070) and is a `SettingRow` in SC-03. The sound design principle this product takes from Stardew Valley is that "when routine actions sound good, players stop noticing the repetition and start enjoying the ritual" **[SOURCED 1]**. There are therefore exactly **three** sounds in the MVP, all short, all wood- or soil-flavoured, and none of them a "reward jingle":

| Sound | Trigger | Character |
|---|---|---|
| **Planting** | A tap that starts a new plant | A soft soil press and a single short wooden knock. ~180 ms |
| **Watering** | A tap that grows the plant already there | A short high patter. ~220 ms |
| **Blooming** | The tap that opens a bloom, in place of watering; and a cross | A soft chime, one note, no reverb tail. ~400 ms |

**There is no sound for a cross** beyond the ordinary blooming sound. **[INFERENCE]** A special sound for the rarest event would make it a *reward tier*, which is the thing the whole design refuses.

**Haptics.** The Vibration API is "Limited availability" on MDN and "does nothing if the device doesn't support it" **[SOURCED 13]**, and iOS Safari does not support it, so haptics are an Android-only enhancement and the design must be complete without them. The MVP ships **no haptics**: FRD §1.2 lists sound effects and audio cues as out of scope for the MVP, and the FRD's own §11 is a list of things that are out of scope. **[INFERENCE]** Adding haptics would be a second reward channel for the same event, and the product already has exactly one: the plant.

**The rule.** No sound and no haptic is ever the only channel for an event. The tap's feedback is the watered soil, with the plant's own change on the days it has one. It is visible and is what the FRD's NFR-001 measures.

---

## 9. Accessibility

**The bar: WCAG 2.1 Level AA** (the FRD's NFR-023), met for the criteria it enumerates, and **stated honestly where it is not met.** This is a pixel-art, mostly-visual game with a scrolling farmyard, and there are real costs. §9.8 says what they are.

### 9.1 Contrast

**NFR-008 sets the floor: text ≥ 4.5 : 1 against its background; non-text indicators ≥ 3 : 1.** Every pair is measured at build time from the token file, in both themes, against the *specific* surface it actually sits on (§3.6). **There are no documented deviations in this design.** The build asserts that all 29 claimed pairs still pass, and that the sign text clears 4.5 : 1 in all four lighting bands (§3.10).

**The non-text indicators, and what each one is.** NFR-008 names three: the focus ring, the mark row, and the in-flower treatment. A plot has no outline of its own (§6.2); the ring outlines it under the keyboard, and rises above the tint with the control it surrounds. In the yard the ring has **two bands, `--color-sand-50` inside and `--color-wood-950` outside**, because no single colour clears 3 : 1 on lawn, snow, sand and night grass alike. The two are far enough apart that any ground at all is at least 4 : 1 from one of them **[MEASURED]**; the build checks it. On paper surfaces the ring is `--color-brand`, as in the table.

| Indicator | Token | Against | Light | Dark | Required |
|---|---|---|---|---|---|
| A control's border | `--color-border-default` | `--color-surface-sunken` | 4.18 : 1 | 4.35 : 1 | 3.0 |
| The mark row, present | `--color-mark-present` | `--color-surface-raised` | 5.64 : 1 | 5.83 : 1 | 3.0 |
| The mark row, absent | `--color-mark-absent` | `--color-surface-raised` | 6.01 : 1 | 5.46 : 1 | 3.0 |
| The in-flower ring | `--color-in-flower` | `--color-surface-sunken` | 3.95 : 1 | 4.60 : 1 | 3.0 |
| The focus ring | `--color-brand` | `--color-surface-page` | 4.84 : 1 | 6.62 : 1 | 3.0 |

**The wildflower ring is drawn in the sprite palette**, and the 3 : 1 figure above is the `--color-in-flower` token's ratio against the sunken surface — the reference the sprite's flower colours are checked against. The ring is **not** the sole carrier of the in-flower state: the plant's own bloom sprite and the plot's accessible name carry it too. **[INFERENCE]**

### 9.2 What a plant announces

**The design has three announcement surfaces, and each has one job.**

1. **The plot.** A `<button>` whose accessible name is built from the habit's name, the plant's stage, and whether today is done: **"Read. Foxglove, bud. Today is done."** This is what FRD's NFR-024 requires ("each plot's state SHALL be exposed to assistive technology as a button whose accessible name names the habit and whether today is done") and it satisfies it exactly.
2. **The mark row.** A single `role="img"` with `aria-label="4 of the last 7 days"`, so a screen reader hears one sentence rather than seven mark names. The visible "4 of the last 7" line beneath it repeats the same fact in words.
3. **The event region.** A visually-hidden `role="status"` region that announces discrete events once: the season turning ("Spring now."), a cross invitation appearing, a hybrid opening, a write failing. Each is announced **once**, politely.

**What is never announced.** Nothing is announced on a timer or on a per-frame basis. There is no `aria-live="assertive"` anywhere in the product — an interruption would be wrong for every event this product has, because none of them is an emergency. **[INFERENCE]** This is the one place the design departs from the sibling project's pattern, and it departs deliberately: there is no countdown here, so there is no threshold worth interrupting for.

**On SC-04, specifically.** The partner's plots are `role="img"` with `aria-label` naming the plant only — **"Foxglove, in flower."** NFR-011 forbids naming a habit on any viewer-token-reachable surface, and the projection carries no field that could hold one, so the announcement is *structurally* different, not a reduced version of the owner's. **[INFERENCE]** This is the one place where an accessibility feature and a privacy constraint pull against each other, and privacy wins: a screen-reader user who is the partner gets less information than one who is the owner, and that asymmetry is the correct outcome because the habit log is not his to hear.

### 9.3 Tap targets

**Minimum: 44 × 44 CSS px, on every interactive control, in every screen and state** (NFR-007). This is measured on the *rendered box*, so the measurement has to include things that are not `<button>`s.

| Control | Rendered box | How it meets the floor |
|---|---|---|
| A plot on SC-01 at 2× (below 360 px) | 80 × 64 | The 40 × 32 art px frame is the button |
| A plot on SC-01 at 3× | 120 × 96 | The same frame, more than twice the floor |
| A plot on SC-01 at 4× (768 px and up) | 160 × 128 | The same frame |
| A plot's name plank (the info affordance) | 52 × 18 at 2×, 78 × 27 at 3× | A transparent hit area extends it to at least 44 px tall, over the bottom of the plot's frame and the lawn below it, never into the next row |
| The house door (Settings) | 44 × 44 minimum | A transparent hit area over the door sprite |
| The collection note | 44 × 44 minimum | The note's paper is 32 art px square: 64 px at 2× and larger above |
| A collection card | the sheet's width, at least 240 px tall | **Not interactive.** The card is a list item; the last evening card, "See the whole collection", is a button at least 44 px tall |
| The mark row's marks | 20 × 20 | **Not interactive.** The mark row is a readout, not a control |
| Every button in SC-02 and SC-03 | 48 px tall minimum | `--spacing-touch-min` is 44 px; the buttons are 48 px because they carry a label |
| The passphrase reveal toggle | 44 × 44 | A 20 px glyph in a 44 px target |
| The partner's plots | n/a | **Not interactive.** FRD FR-084: the partner writes nothing to the garden |

**The plot no longer needs a hit-area extension to reach 44 px.** The first pass drew 32 px beds and extended them with a pseudo-element to reach 44 px. The plot frame is now 40 art px wide at a minimum of 2×, so the drawn plot is itself bigger than the floor at every rung. The cost is that not all twelve plots fit on one screen, which the owner accepted: the yard scrolls (§7.1).

### 9.4 Focus and the keyboard model

**Keyboard navigation through a picture is a genuine problem, and here is the model.**

- **The plots are real buttons.** They are in the DOM, in the DOM's order (core plots first, then bonus plots, in the order FRD R-07 fixes), and they are focusable. There is no canvas, no `<canvas>` element and no drawing context: the garden is **DOM elements with background images**, so the browser's own focus and hit-testing work for free.
- **Focus order follows the yard's reading order**: the house door, the collection note, then the plots from the top row down, left before right, each plot followed by its plank. FRD R-07's plot order *is* that order. Focusing an off-screen plot scrolls it into view with the browser's own `scrollIntoView` behaviour, and her figure walks there once the scroll settles.
- **The focus indicator is always visible** (SC 2.4.7): in the yard, the two-band ring of §9.1; on sheets and paper, a 2 px `--color-brand` outline at 2 px offset. **[MEASURED]** `--color-brand` against `--color-surface-page` is 4.84 : 1 in light and 6.62 : 1 in dark — comfortably past SC 2.4.13's 3 : 1.
- **Focusing a bed never changes context** (SC 3.2.1): focusing does not plant anything, and does not open the sheet; the only side effect is the browser scrolling it into view. `Enter` and `Space` activate it; `Enter` on the plank opens the sheet.
- **The sheet traps focus while open and releases it on close** (SC 2.1.2), and `Escape` closes it, with focus returning to the plank that opened it.
- **There is no keyboard shortcut that fires a habit.** The only keys with meaning are `Enter`, `Space` and `Escape`. There is no `R` to record, no number key to plant, no arrow-key roving tabindex. **[INFERENCE]** A shortcut that plants a habit is a shortcut that plants the *wrong* habit, and the product's whole thesis is that a tap is a deliberate act.

**What the keyboard model does not give.** It does not give a screen-reader user a *summary* of the garden — they must walk the twelve plots one at a time. §9.8 says what that costs.

### 9.5 Colour independence

SC 1.4.1 requires that colour not be the only visual means of conveying information **[SOURCED 5]**. This matters more here than in a typical app, because **the plant-family colours are the game's main visual signal.**

**The growth stages are distinguished by shape and height, not colour.** A seedling is 8 px tall, a sprout 14 px, a bud 20 px, a bloom 26 px, and each has a different silhouette. **[INFERENCE]** A user who cannot distinguish a purple foxglove from a pink one can still see at a glance that one plant is further along than another, because the plant's own silhouette changed. The height difference is the load-bearing channel and the colour is decoration on top of it.

**The variety is distinguished by colour, and that is a real limit.** A variety *is* a colour — FRD R-08's whole mechanic is that a different completion produces a different plant, and the only way to show which plant is which is to colour it. The mitigation is that no variety is more valuable than another (§3.8), so a user who cannot distinguish two varieties has not lost any information that the game's rules make load-bearing. **[INFERENCE]** This is the correct trade: the colour is carrying a fact that carries no consequence.

**The rolling-window indicator is distinguished by fill and outline, not by hue** (§6.5): a present mark is filled, an absent mark is hollow, and they are the same size and shape. A user who cannot see the teal still sees which days have marks.

**The in-flower state is distinguished by the presence of a wildflower ring at the plant's base**, a change of shape on the ground, not a recolouring of the plant — the plant's pixels never change (§6.3).

**The table of independent channels** is in §3.6, and it is the check that satisfies SC 1.4.1.

### 9.6 Reduced motion

Every animation has a non-motion equivalent (§8.2's fourth column, and §8.5's three exceptions). The rule the design follows is that the *state* must be visible without the movement; the movement is what makes it pleasant.

### 9.7 Error identification

SC 3.3.1 requires that "if an input error is automatically detected, the item that is in error is identified and the error is described to the user in text" **[SOURCED 5]**. Every error state in this design: (a) **identifies the item** — the passphrase field keeps its value and carries the message beneath it, the affected plot visibly returns to its prior state; (b) **describes it in text** — every error carries a sentence, never a colour alone; (c) **is announced** — `role="alert"` for the input errors, `role="status"` for the informational ones.

**The passphrase strength messages name what to do, not what went wrong.** "Use at least 12 characters, or a phrase of 20." is an instruction; "Your passphrase is too weak" is a verdict, and a verdict about a passphrase is exactly the scolding this product does not do.

### 9.8 What this design does not achieve — stated plainly

**This is the section that makes the rest of §9 credible.** Four real costs.

**1. A screen-reader user has no summary of the garden.** The garden is a picture, and the design's answer is twelve focusable buttons whose accessible names read "Read. Foxglove, bud. Today is done." A screen-reader user who wants to know "what does my garden look like today?" must step through twelve buttons. **There is no summary region.** *What the mitigation would cost:* a `role="status"` region that announced the garden's state on load — "Twelve plants. Three in flower. Four planted today." **But that sentence contains counts**, and counts of habits are what FRD FR-040 forbids, and "four planted today" is the exact shape of a daily score. **The design chooses the counts-free version, and the cost is that a screen-reader user must walk the plots.** This is a deliberate trade, made knowingly, in favour of the product's central promise. It is the most serious accessibility cost in this document.

**2. A low-vision user gets no free magnification of the pixel art.** The yard is drawn at integer scales only — 2×, 3× and 4×, chosen by viewport width — and `image-rendering: pixelated` keeps the pixels *sharp*, not *scalable*. Browser zoom moves the viewport across the ladder's rungs, so a user at 200 % gets the next rung up; the art does not scale smoothly between rungs. **[INFERENCE]** Smooth scaling would resample the pixel grid and make the art look like a photograph of a pixel drawing. The text in the yard is real text (§11.4), so it stays sharp at any zoom. The sign, the note and every sheet follow the reader's text-size setting. **The planks do not**: they are sized in art pixels, 11 to 16 CSS px, so that a name always fits its row. A reader who needs larger text gets each habit's name at full size as its sheet's title, or pinch-zooms the yard.

**3. The yard has to be scrolled to be seen whole.** At 390 × 844 the house and the first two rows of plots are on screen; the last rows need a scroll. A user with a motor impairment has further to travel to reach a bonus plot than in the first pass's single-screen grid. **[INFERENCE]** This is the trade the owner made for plots large enough to read as soil in grass and large enough to tap without a hit-area extension (§9.3). The scroll is vertical only, there is no horizontal travel, and focus order scrolls each plot into view.

**4. Colour is the only way to tell two varieties of the same family apart.** §9.5. The mitigation is that variety carries no consequence, so nothing is lost that the rules make load-bearing.

**And the constraint that makes all of this harder than usual:** NFR-009 forbids pure black, pure white and pure red anywhere in the rendered output, **including the sprites' own palettes**. So the extremes of the palette are constrained: the darkest thing on screen is `#190e03` and the lightest is `#f4f0e6`, and the system has **no red at all**. **[INFERENCE]** A low-vision user who benefits from maximum contrast is being asked to work with a 16.7 : 1 dynamic range rather than the 21 : 1 that pure black on pure white would give. The difference is small. The red ban costs more, and it is the right trade: the product has no red because a red anything in this product would read as an alarm, and an alarm in a garden is a lie.

### 9.9 The one criterion this design legitimately does not satisfy

**WCAG 2.1 SC 2.2.1 Timing Adjustable (Level A)** — which applies to time limits set by the content — **does not apply to this product, and the design does not pretend otherwise.** There is no timer, no deadline, and no time limit anywhere in the interface. The only time-shaped things are the **season's** 28-day year and the **evening hour**, and neither is a limit on anything she can do: the season changes what is in flower, and it never withholds a plant or a plot (FRD R-13, FRD FR-017); the evening hour changes the porch note's words, and the plots remain tappable throughout (FRD FR-121). **The design satisfies the underlying intent anyway** — the evening hour is adjustable between 18:00 and 23:00 in the settings sheet, and the season is derived from a date rather than from play, so it can never be the consequence of how much she used the app (FRD R-15).

### 9.10 The partner's page and NFR-011

**NFR-011 forbids naming a habit in any surface reachable with a viewer token.** The design satisfies this at three levels, because a UI convention alone is not enough — the research is explicit that "a UI convention leaks through a shared URL" **[SOURCED 1]**:

1. **Data.** The garden projection has no field that could carry a habit id or a habit name (FRD FR-079).
2. **Build.** The partner's route bundle is a separate client build, and the build script asserts that no habit display name appears in it (FRD FR-076).
3. **Design.** In this document, **no string in the SC-04 column of §7.5's copy table names a habit, and the plot's accessible name on SC-04 is the plant only.** The build asserts this too, by checking the copy table's SC-04 rows against the twelve habit names.

---

## 10. Anti-patterns

**Specific to this product.** Each is a thing that could plausibly be built here, and each is forbidden.

1. **A streak counter of any kind.** "Day 12", "12-day streak", a flame, a best-ever line. Habit research §6.4 forbids rigid streaks outright: one missed day does not materially disrupt habit formation, and a rigid counter is the documented what-the-hell effect **[SOURCED 1]**. FRD R-06 makes the 7-day rolling window the only measure. **A streak is also structurally different from a window**, and the difference is the whole reason the product survives a bad week.
2. **A progress bar, a percentage, or a fraction anywhere.** "3/7", "43 %", a bar toward the target. FRD FR-039 forbids a quota bar and a countdown to a target; FRD FR-040 forbids any per-habit count that is not the rolling window. A bar toward a target is a **deficit drawn as a shape**, whatever the label says.
3. **A "behind schedule" state of any kind.** No dimmed row, no greyed-out bed, no "you have 2 left", no evening nag. Habit research §6.5: "Do not make 'you are behind schedule' a state" **[SOURCED 1]**. FRD R-25 forbids the wind-down from mentioning what was not done.
4. **Any string that expresses a deficit, a failure or a comparison.** NFR-010's regex covers `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed`. **The design's copy table in §7.5 is the thing the gate is checked against**, and the build runs the regex over it. This includes the *button labels*: "Try again" is allowed; "Retry failed" is not.
5. **A plant that dies, wilts, withers, or turns brown.** FRD FR-006 requires that no plant be deleted, withheld or reset as a consequence of a missed day. Habit research §6.3: "The garden never dies" **[SOURCED 1]**. There is no dead sprite in the asset budget (§11.6) — not because it is hidden, but because **it does not exist**.
6. **An empty plot that reads as a failure.** The `empty` variant is *tilled soil* with its name plank. Never a dashed grey rectangle, never a hollow circle, never a "no plant yet" in the negative. A plot with nothing in it is a plot with room in it.
7. **A locked plot that reads as a failure or a punishment.** The `locked` variant is lawn with a stake. Never a padlock, never a fence, never "LOCKED" in capitals, never a counter of how many are left to unlock. FRD R-16's rule is one tap, no threshold; the plot's look must say the same.
8. **Any rarity tier, "rare" banner, sparkle, or loot-box shimmer on a variety.** FRD R-08's anti-pattern check is explicit that a random *colour* is not a variable *payoff* — but that check only holds if the UI also refuses to **imply** rarity. A "NEW!" badge, a glow, a different border, or a sound that fires only for an unseen variety would each turn the sequential variety cycle into a loot box with extra steps.
9. **A comparison between two people.** No "she is ahead of you", no side-by-side, no "your partner's garden", no second person's presence in the UI at all. FRD FR-019 and research §8.2: the partner sees the garden, never the habits, and the interface must not make him a comparator **[SOURCED 1]**.
10. **A countdown, a timer, or a "time remaining".** The evening wind-down shows what grew, not how long is left. The season shows its name, not how many days remain. Habit research §6.5 forbids deadlines.
11. **A notification badge with a count.** A red dot, a number on the settings icon, a "3" on the garden. A badge is a score attached to an icon; the product has no scores, and there is nothing she is supposed to be catching up on.
12. **A "you did it!" moment.** No confetti, no bounce, no achievement fanfare, no toast that says "Nice!" — the tap's feedback is the sprout. **[INFERENCE]** The temptation here is strongest at the cross, which is the rarest event; §8.4's forbidden list is the answer.
13. **Any habit name, target or count on SC-04.** NFR-011, FRD FR-085. The partner's page has *fewer* words than the owner's, not more.
14. **A habit checklist, a to-do list, or a "log" tab.** FRD R-23 chose the garden over the list explicitly: "A checklist list of habits with checkboxes reads as a to-do list, which is the ledger the design refuses."
15. **A hue that means two different things.** `--color-brand` means *the thing you can act on, and a day with a mark* — buttons, the focus ring, a present mark; it is never the reward and never decoration. `--color-alert` means *something did not go through, here is the retry*. `--color-quiet` means *not yet, not in season*. No token is reused across meanings, because a token that means two things makes the interface ambiguous.
16. **Pure black, pure white or pure red anywhere.** NFR-009, absolute, including the sprites' own palettes (§3.3). The build scans the token file, every sprite PNG's palette, and the emitted document.
17. **A colour-mix or gradient that puts text on an unmeasurable background.** The yard's ground is *behind* nothing that is text — the words on the yard sit on their own flat boards (`--color-sign-plank`), and every other piece of text sits on a **flat** surface, so every contrast ratio in §3.6 and §3.10 is a real, computable number.
18. **A `filter`, a `blur`, or a sub-pixel transform on the sprite layer.** NFR-012 forbids them, and the build asserts their absence on `.garden-sprite`. A blur on pixel art is a lie about the medium; a drop-shadow on a sprite is a sticker.
19. **An unreadable empty state.** The empty garden's one line — "Tap a bed to plant something." — is an invitation. FRD SC-01/empty requires "no empty-state shame", and this is the specific line that discharges it.
20. **A UI that implies the garden can be lost.** No "your garden will be deleted", no countdown on a plant's life, no "this plant expires". Nothing in this product has a lifespan.
21. **A box around a plot.** A border, a card, a dashed outline, a halo or a raised tile behind a plot makes it a form field laid on the lawn. The owner's first correction: plots are soil cut into grass, and every state is a change of ground (§6.2).
22. **A collection meter.** "12 of 63 found", empty silhouettes of undiscovered varieties, a progress bar across the carousel, a count on the note. Each is a completion target drawn over the collection; the carousel shows only what she has (§6.26).
23. **A figure that reacts to a habit.** Her figure cheering a tap, slumping on an empty day, his figure waving at a bloom or turning away. The figures carry no data and never react to performance (FRD FR-090); a figure with moods would be a streak with a face.
24. **Anything at the dog house that implies a missing dog.** No bowl, no name board, no lead, no empty bed inside. The dog house is scenery with a flower box; the dog is a later feature, and a waiting bowl would be a loss drawn into the yard.
25. **A notice board or a dashboard panel in the scene.** Information lives in the things a farm would have: the season on the house, a name on each plank, one note on the porch. A board of stats in the yard would be a dashboard in costume.

**A note on destructive-action confirmation.** The only destructive action in the product is **"Revoke link"** in the settings sheet, which ends the partner's access. It is destructive, it is not easily undone (the link is gone and must be rotated), and it affects *another person*, so it carries a confirmation. **"Rotate link"** does not: it issues a new link and revokes the old, which is what the owner asked for by tapping it, and the sheet says afterwards that the old link no longer works. **[INFERENCE]** "Revoke link" is the one place where a confirmation dialog is right, and its copy is **"Revoke the link? Anyone using it will lose access to the garden."** — a statement of the consequence, in the future tense, with no alarm.

---

## 11. The sprite and canvas model

**This is the section that de-risks the project.** Habit research §11 calls the pixel art "the highest-cost risk" and advises prototyping one plant family before the app **[SOURCED 1]**. Everything below is the specification that makes that prototyping possible and bounded. `docs/SPRITE-BRIEF.md` is the art brief that implements it, and the two must agree on every count and budget figure here.

### 11.1 The tile size and the scale ladder

**The plant tile is 32 × 32 art px. The yard is 120 art px wide. The scale ladder is 2×, 3× and 4× — integer factors only, chosen by viewport width.**

| Property | Value | Why |
|---|---|---|
| `--tile` | `32px` | The author canvas for every plant sprite |
| `--scale` | `2` below 360 CSS px, `3` from 360 to 767, `4` from 768 | Integer rungs by viewport |
| `--px` | `calc(1px * var(--scale))` | One art pixel in CSS px |
| `--yard-w` | `calc(120 * var(--px))` | The yard's column: 240, 360 or 480 CSS px |
| Plot frame | 40 × 32 art px | One plant tile plus soil on both sides and a lantern post |
| Figure frame | 16 × 32 art px | Both figures |
| Rendering | `image-rendering: pixelated` | The only thing that makes the pixel grid survive scaling |
| Placement | whole art pixels only | A sprite's pixel footprint never rounds onto a neighbour |

**Why 32 for the plant.** A bud and a bloom in 16 px are two blobs; at 32 px the four stage heights are 8, 14, 20 and 26 px, each at least 6 px taller than the last. The stack research's D11 chose 32 px and the art review kept it.

**Why 120 art px for the yard.** Two plot frames (80 art px) plus a path (24) plus a margin each side (8 + 8) is 120. At 3× that is 360 CSS px, exactly the narrowest common phone in the 3× band; at 2× it is 240, inside a 320 px phone; at 4× it is 480, a centred column on a tablet. The season's ground tiles repeat to the viewport's edges, so the extra width is lawn, not a gutter.

| Viewport | Scale | Yard | Plot frame | Fits? |
|---|---|---|---|---|
| 320 px | 2 | 240 px | 80 × 64 | **yes**, 40 px of lawn each side |
| 390 px (the reference phone) | 3 | 360 px | 120 × 96 | **yes**, 15 px of lawn each side |
| 768 px | 4 | 480 px | 160 × 128 | **yes** |
| 1024 px | 4 | 480 px | 160 × 128 | **yes**, the rest is lawn |

**[MEASURED]** The yard is never wider than its viewport at any rung, so **no layout ever scrolls horizontally** (NFR-025). The yard scrolls vertically: its height is the house (80 art px) plus the porch row plus six plot rows 52 art px apart, about 450 art px — 1 350 CSS px at 3×.

**Why the ladder starts at 2×.** The first pass ran 1× at 320 px and extended 32 px beds with a pseudo-element to reach 44 px. At 2× the smallest plot frame is 80 × 64 CSS px, and every interactive thing on the yard clears NFR-007 on its own drawn size or with an extension that no other control overlaps (§9.3).

### 11.2 The sprite sheet structure

**Each plant's four growth stages are one 128 × 32 PNG, four 32 × 32 frames in a row.** The scene is a small set of sheets drawn once, with the season carried by four ground sheets, the path's four columns and a props sheet.

| Sheet | Count | Layout | Size | Notes |
|---|---|---|---|---|
| `<family>-<variety>.png` | 18 | 4 frames, 32 × 32 | 128 × 32 | Six core families × three varieties; seedling, sprout, bud, bloom |
| `<family>-hybrid-<pair>.png` | 36 | 4 frames, 32 × 32 | 128 × 32 | The 36 unordered variety pairs, generated from the family art (§11.5) |
| `perennial-<variety>.png` | 3 | 4 frames, 32 × 32 | 128 × 32 | The bonus family |
| `plot-soil.png` | 1 | 4 frames × 6 rows, 40 × 32 | 160 × 192 | One row per bed, so no two ragged edges match. In order: tilled, watered with glints, wild grass and stake (locked), the wildflower ring (an overlay for in flower) |
| `ground-<season>.png` | 4 | 1 tile | 64 × 64 each | One seamless lawn tile per season |
| `path.png` | 1 | 4 columns, 22 × 72 | 88 × 72 | The sand path, one column per season, repeating downward |
| `house.png` | 1 | 2 frames | 256 × 80 | Windows dark, windows lit |
| `porch.png` | 1 | 2 frames, 52 × 52 | 104 × 52 | Porch, bench, railing; lamp dark, lamp lit |
| `doghouse.png` | 1 | 1 frame | 44 × 42 | With a flower box; no bowl, name or lead |
| `lantern-post.png` | 1 | 3 frames, 16 × 48 | 48 × 48 | Unlit, lit, lit bright (the pulse) |
| `name-plank.png` | 1 | nine-slice | 32 × 16 | The plank board behind the habit's name |
| `season-sign.png` | 1 | 1 frame | 32 × 32 | A blank board; the season's word is real text |
| `collection-note.png` | 1 | 1 frame | 32 × 32 | Paper, pin, twine |
| `season-props.png` | 1 | 8 props, 32 × 32 | 256 × 32 | Wildflowers, leaf piles, snow caps |
| `cross-ring.png` | 1 | 3 frames, 32 × 32 | 96 × 32 | The twine loop on a plot's lantern post |
| `owner-avatar.png` | 1 | 21 frames, 16 × 32 | 336 × 32 | Idle, blink, walk down, up and sideways (mirrored for the other side), watering, the four coming frames (bubble and footprints: tail up on either foot, tail down on either foot) |
| `owner-avatar-lantern.png` | 1 | 21 frames, 16 × 32 | 336 × 32 | The same moves with a hand lantern, watering included, and the four night coming frames |
| `partner-avatar.png` | 1 | 5 frames, 16 × 32 | 80 × 32 | Seated, blink, mug lift, sip |

**Total: 75 sprite sheets** (57 plant sheets and 18 scene sheets). Each is a palette-indexed PNG and each plant sheet is loaded **lazily** — the owner never downloads a perennial sheet until she has a bonus plant, and never a hybrid's sheet until the hybrid exists. The scene sheets load with the yard.

**The frame order within a plant sheet is fixed**: `seedling`, `sprout`, `bud`, `bloom`, left to right. FRD R-01 fixes the four names and their order, so the sprite frame index *is* the stage index.

**The base line.** Every plant sprite stands on a soil mound in the **bottom 2 px** of the tile, its stem in the middle, so placing it on a soil patch needs no per-sprite offsets: one position serves them all (§6.3). **[INFERENCE]** The stem's base must be the same pixel row in all 57 plant sheets, or the plants will look like they stand at different depths.

**Dropped from the first pass.** The pixel-font atlas (§11.4), the bordered plot-bed strip and the ground gradient strip.

### 11.3 The twelve plots

FRD R-07 fixes the plot set. The design fixes the geometry and the look. The ids are numbers, in this order, because the partner's page receives them (FRD §10 Q11).

| Plot id | Kind | Unlocked by | Family | Row, side | Sprite |
|---|---|---|---|---|---|
| `plot.01` | core | always | `foxglove` | 1, left | foxglove |
| `plot.02` | core | always | `sunflower` | 1, right | sunflower |
| `plot.03` | core | always | `bluebell` | 2, left | bluebell |
| `plot.04` | core | always | `tomato` | 2, right | tomato |
| `plot.05` | core | always | `marigold` | 3, left | marigold |
| `plot.06` | core | always | `iris` | 3, right | iris |
| `plot.07` | bonus | Tidy up | `perennial` | 4, left | perennial |
| `plot.08` | bonus | Cook something new | `perennial` | 4, right | perennial |
| `plot.09` | bonus | Call a friend | `perennial` | 5, left | perennial |
| `plot.10` | bonus | Music practice | `perennial` | 5, right | perennial |
| `plot.11` | bonus | Stretch | `perennial` | 6, left | perennial |
| `plot.12` | bonus | Journal | `perennial` | 6, right | perennial |

**Six rows of two, either side of the path, in plot-id order.** The core plots fill the three rows nearest the house and the bonus plots the three rows below. Her yard therefore reads from the house outward: the plots she tends every day are at the front door, and each bonus plot she opens is a new patch further down the path — the Valheim biome-unlock rhythm the research asks for, "each new plot is a new visual region of the same world" **[SOURCED 1]**.

**The layout is by plot id, not by unlock order.** A plot's *position* never changes when it unlocks; only its ground changes, from lawn to tilled soil. **[INFERENCE]** A yard whose layout reshuffles is a yard she has to re-learn.

**How the plot states differ.** They must be distinguishable at a glance, without colour, and without any of them looking like a failure:

| State | Ground | Plank | Sprite |
|---|---|---|---|
| `locked` | **wild grass and a wooden stake** | none | none |
| `empty` | freshly tilled soil, furrowed | the habit's name | none |
| `planted` | soil | the habit's name | the plant's sprite |
| `done-today` | **watered soil**, darker, with light glints | the habit's name | the plant's sprite |
| `in-flower` | soil **with a ring of small wildflowers** | the habit's name | the plant's sprite |

**The `locked` plot must look like *the rest of the lawn*, not like a failure.** It is the season's grass, a little wilder, with one wooden stake where the plot will be — a place that exists and is simply not dug yet. **There is no padlock and no fence**, because a padlock means *denied* and a fence means *kept out*. **[INFERENCE]** The absence of soil and of a plank is the second channel: an unopened plot has no name yet.

**The pending dot is drawn in the DOM, not in the sheet.** An in-flight write shows the `watered` soil frame with the small breathing dot on the plank (§6.4), so `plot-soil.png` needs no `pending` frame.

### 11.4 No pixel text

**Every word in the product is real text.** The first pass drew two strings in a bitmap face — the season word and the variety names — on the reasoning that words inside the picture should be part of the drawing. The owner's review reversed that: the planks, the season sign and the collection note are drawn in pixels, and the words on them are DOM text in `--font-sans`, `ui-rounded` first (§5.1).

**What real text buys.** It stays sharp at any browser zoom, and all of it but the planks follows the reader's text-size setting (§9.8); it is announced by a screen reader without an `aria-hidden` twin; it is selectable and translatable; it stays crisp at every rung of the scale ladder and at any device pixel ratio; and it costs no atlas and no string-to-glyph map.

**How it is made to belong to the picture.** The board under each word is a pixel sprite, drawn in the shared palette with a colour outline and the yard's top-left light. The text sits on that board in `--color-sign-ink`, at the plank's size (`max(11px, 4 art px)`) on the planks and at a type-scale size on the season sign and the note, and at night the boards stack above the tint so their words stay at full contrast (§3.10). A rounded system face at weight 700 reads as painted lettering on a board. **[INFERENCE]**

**The rule for the art.** No sheet in §11.2 contains a letter, a digit or a glyph that stands for a word. The build cannot read a sprite's meaning, so this is an art-review rule, recorded in the sprite brief's do-not-draw list.

### 11.5 The variety order and the cross-colour derivation

**The variety order** is FRD R-08's, reproduced exactly (§3.8): foxglove → purple, white, pink; sunflower → giant, dwarf, chocolate; bluebell → english, spanish, hybrid; tomato → beefsteak, cherry, brandywine; marigold → french, african, signet; iris → violet, yellow, white; perennial → lavender, foxglove, cosmos.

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

**Why the midpoint, and why the chroma bump.** A hybrid must be **visibly distinct from both parents** — the whole point of the mechanic is that a cross gives you a plant you have never had. A midpoint in lightness and hue is distinct from two different parents by construction, and the **+0.045 chroma bump** — which alone separates a same-variety hybrid from its parent — is what makes it read as *new* rather than as *between*: a hybrid is the only plant in the game whose colour is deliberately more saturated than its parents'. **[INFERENCE]** And the bump is bounded — `min(C_MAX, …)`, with `C_MAX` one bump above the loudest variety (below) — so a hybrid is at most one bump more vivid than the most vivid plant in the yard, never more. **A hybrid is new, and only a little louder.**

**`C_MAX` is the chroma of the most saturated variety colour plus one bump** — today `tomato` cherry `#c9543f`, OKLCH C ≈ 0.154, so `C_MAX` ≈ 0.199 — computed from the variety table above, never typed in. Every hybrid keeps its full +0.045, so no hybrid ever matches a parent (a cap at the loudest variety would erase the bump for the cherry and beefsteak same-variety pairs), and no hybrid is more than one bump louder than the loudest plant already in the garden. If a variety colour changes, `C_MAX` follows it.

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
| Family × variety sheets | 21 | ~3.5 KB | **74 KB** | — |
| Hybrid sheets | 36 | ~3.5 KB | **126 KB** | — |
| Ground sheets | 4 | ~6 KB | **24 KB** | — |
| `path.png` | 1 | ~1 KB | **1 KB** | — |
| `house.png` | 1 | ~10 KB | **10 KB** | — |
| Figure sheets (owner, owner with lantern, partner) | 3 | 5.5 + 5.5 + 2 KB | **13 KB** | — |
| `plot-soil.png`, `porch.png`, `season-props.png` | 3 | 3 + 3 + 4 KB | **10 KB** | — |
| Small props (dog house, lantern post, plank, sign, note, cross ring) | 6 | ~0.6 – 1.5 KB | **6.6 KB** | — |
| **Sprite subtotal** | **75** | — | **≈ 265 KB** | **12.9 % of 2 MB** |
| Audio: planting, watering, blooming | 3 | ~4 KB | **12 KB** | — |
| **Total sprites + audio** | **78** | — | **≈ 277 KB** | **13.5 % of 2 MB** |
| Largest single asset | — | — | **`house.png`, ~10 KB** | **5 % of the 200 KB per-file cap** |

**Projected total: 277 KB**

**[INFERENCE]** The estimates are computed from pixel counts, and the build checks the sum and the ceiling:

```
A palette-indexed PNG of hand-drawn pixel art with large flat regions
compresses to roughly 0.7 bytes/pixel at the shared 64-colour palette.

  plant sheet   128 × 32 =  4 096 px  →  ~3.5 KB   × 57  = 200 KB
  ground sheet   64 × 64 =  4 096 px  →  ~6 KB     ×  4  =  24 KB
  path           88 × 72 =  6 336 px  →  ~1 KB     ×  1  =   1 KB
  house         256 × 80 = 20 480 px  →  ~10 KB    ×  1  =  10 KB
  figures       336/336/80 × 32       →  13 KB     ×  3  =  13 KB
  soil, porch, props                  →  10 KB     ×  3  =  10 KB
  six small props                     →  6.6 KB    ×  6  =   6.6 KB
  ─────────────────────────────────────────────────────────────
  75 sheets                                              ≈ 265 KB
  3 sounds × 4 KB                                        =  12 KB
  ─────────────────────────────────────────────────────────────
  TOTAL                               ≈ 277 KB of 2 048 KB → 13.5 %
```

**The headroom is still large, and the redesign spent some of it.** The first pass projected 152 KB; the farmyard's house, ground sets, figures and props roughly double that, and it is still under a seventh of the ceiling. **[INFERENCE]** Habit research §11 calls the pixel art the highest-cost risk **[SOURCED 1]**, and the arithmetic says again that the *budget* is not the risk; **the risk is that the art is not charming enough**. Spend any further headroom on frames and detail, not on a bigger canvas.

**The sprite palette constraint (NFR-009).** Every sheet is palette-indexed and draws from **one shared master palette of at most 64 colours**, plus the 36 computed hybrid petal colours (§11.5) — the eight ramp families' steps, the variety colours, her and his clothing and hair, and the near-blacks and near-whites used for outlines and highlights. **The build decodes every PNG and scans its palette for `#000000`, `#FFFFFF` and `#FF0000`, and fails if any is present.** One shared palette keeps the whole yard in one hand: every plant, wall and figure is drawn from the same crayons. **Exception for the placeholders (owner decision, 2026-12-23):** they carry the loop prototype's art, whose petal shades are computed from each variety's colour, so as a set they hold more than 64 colours. The ban on the three pure colours still applies to them, and the real art keeps the limit.

**NFR-005's JavaScript budget is not touched by any of this.** The sheets are fetched by a fixed URL pattern, decoded by the browser, and positioned by CSS. There is no canvas, no sprite-atlas packer and no runtime image compositing in the client (§11.7). The figure's walk is the one per-frame script: while she walks, and only then, one `requestAnimationFrame` callback writes her whole-pixel position and her frame. Standing still, nothing runs.

### 11.7 The canvas architecture, under NFR-013

**NFR-013: no main-thread task longer than 50 ms while rendering the plant set at the reference garden size (120 plants, 30 hybrids).**

**The architecture decision: the yard is DOM elements with background images, not a `<canvas>`.**

| Option | Verdict |
|---|---|
| One `<canvas>` with a drawn sprite atlas | **Rejected.** Every plant, tile and figure frame is a draw call on the main thread, redrawn whenever anything changes or the figure walks. It makes the plots inaccessible by construction, and NFR-007's tap target a manual hit-test |
| A single composited layer with a CSS `background-position` sprite | **Rejected.** One element is one hit target, so twelve plots are not twelve targets |
| **DOM elements, one per plot and per scene piece, each holding a positioned sprite** | **Adopted.** About 100 DOM nodes; the browser composites them; its own hit-testing and focus order do the accessibility work |

**Why DOM wins here.** The reference garden size is 120 plants and 30 hybrids — but the yard has **twelve plots** (FRD R-07), one plant each, so the screen renders **twelve plants**, not 150. The reference size is the data, not the view.

| Quantity | Count | Cost |
|---|---|---|
| Plants on screen at once | 12 | 12 sprite elements |
| DOM nodes per plot | 7 (slot, plot button, soil, plant, plank, plank button, lantern) | 84 nodes at 12 plots |
| Scene nodes | about 12 (ground, house, sign, porch, note, dog house, two figures, two lighting layers) | — |
| The full plant set, if all were rendered | 150 | 1,050 nodes, a case the view never reaches |

**[INFERENCE]** A full re-layout of about 100 nodes is far inside 16 ms on the reference phone, and the 150-plant case at 1,050 nodes is still inside 50 ms. **There is no worker and no virtualised list**: twelve fixed plots, one short vertical scroll, no atlas maths, and no per-frame script except her walk.

**The figure's walk is a small amount of main-thread work, only while she walks.** One `requestAnimationFrame` callback writes her whole-pixel position and her frame as custom properties on her own element, and it stops the moment she arrives. A walk starts 160 ms after the last `scroll` event, because Safari only gained `scrollend` recently; the listener is registered in a ref callback (no effect hook, invariant 14). **No interval** runs, and nothing runs while she stands still.

**The season and the band are set once per page load.** Each is one attribute on the canvas and one style recalculation of the yard; the plant sprites do not change with either.

**No CSS filter, no blur, no sub-pixel transform on the sprite layer.** NFR-012 forbids them, and the token file's `.garden-sprite` rule declares `filter: none` explicitly; the build asserts that **no `filter`, `blur` or `backdrop-filter` declaration appears in any rule that matches `.garden-sprite`**. The lighting is a *sibling* blend layer (§6.27), not a filter on the sprites, and the name plank is centred with auto margins, not a translate, so nothing lands between device pixels.

**DPR.** A sprite is drawn at its art size and scaled by an integer factor, so on a DPR-3 phone at 3× each art pixel is a crisp 9 × 9 block of device pixels. There is no sub-pixel resampling anywhere in the chain, which is what NFR-012's "renders at a device-pixel-ratio of at least 2 without smoothing" requires.

### 11.8 The cross-bloom moment

**The rarest and most delightful event in the game, and the one that triggers the partner's notification (FRD R-12, FRD FR-071).**

**What the owner sees.** The hybrid is created by the cross write (FRD FR-019c). FRD R-11 keeps both parents and *adds* the hybrid, so it opens on its parents' own plot and takes the place of the plant on show there, as any new plant does (FRD R-10, FR-009). The invitation is never offered while a plant on that plot is still growing (FRD R-09), so a hybrid never takes the place of a half-grown one. Her next tap on that plot starts a new plant; the hybrid keeps its card in the collection. The `CrossBloom` (§6.11) plays: the hybrid's `PlantSprite` (§6.3) opens with `--animate-bloom` over 900 ms, and her figure walks over and waters it.

**What it is not.** No confetti, no sparkle, no burst, no shake, no sound sting beyond the ordinary blooming sound, no banner, no "Achievement unlocked". (§8.4, §10.)

**What makes it feel rare without being a rarity tier.** Three things, and only three:

1. **It is the only plant whose colour is more saturated than its parents'** (§11.5). A new colour opens in the yard, in the same hand.
2. **It is the only plant that appears without a tap.** Every other plant was planted by a tap on a plot. **[INFERENCE]** The cross is the only thing in the product that is *caused by something other than a tap today*.
3. **It gets a card in the collection** in its fixed place after its parents, like every variety — and no "new" marker.

**What the partner sees.** The hybrid is simply there, on its plot, with its wildflower ring if its family is in flower, and its card is in his collection. **No animation and no notification on the page** — his page is fetch-on-load (FRD FR-083, stack D-13). He finds out through the **push notification**: FRD R-22 fixes its title as **"A new hybrid: purple-white foxglove"** and its body as **"A purple foxglove and a white foxglove made a new one."** — the two parents named, no habit, no count, no date. It names no habit because the projection has no field that could carry one (NFR-011), and the push payload is built from the plant row and the projection's display names only (FRD FR-073).

---

## 12. FRD conflicts

**Four genuine findings.** One is a conflict of *emphasis* that this design resolves by following the FRD. Two are gaps in the FRD that the design fills in a way consistent with it. The fourth arose from the art-direction review of 21 December 2026 and was resolved by **amending the FRD in the same change**, with the owner's decision recorded in FRD §10. **No FRD requirement is relaxed or contradicted by this document**: where the art review needed a different rule, the FRD now states it.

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

**The conflict.** FRD FR-041 requires the habit detail sheet to show "the plants this habit has produced, listed by variety". FRD FR-040 requires that the owner-facing surfaces show **no per-habit count other than the 7-day rolling window**. A list of the plants a habit has produced is, unavoidably, a list whose *length* counts that habit's completions, seven to a plant. Showing three chips beside a mark row of seven is showing "3", in a different visual language.

**The resolution.** The FRD's two requirements are read together, and the FRD's own wording resolves them: FRD FR-041 says **"listed by variety"**, not "listed by date" or "listed in order". The design therefore shows the plants **by variety — one chip per distinct variety, with duplicates collapsed** — and never a number. The `PlantList` (§6.7) renders one chip per *distinct* variety the habit has produced, each chip being a thumbnail of the plant at its current stage.

**Cost of the difference.** The owner cannot tell from the sheet how many times she has completed a habit. **That is the point** — the rolling window is the only measure the product has (FRD FR-040, research §6.4), and a list of three purple foxgloves is exactly the lifetime counter the FRD forbids. The varieties themselves carry the collecting pleasure: seeing a new chip appear is the reward, and its *arrival* is the event.

### FRD-CONFLICT-3 — NFR-013's "rendering its plant set" vs. the garden's actual view

**The conflict.** NFR-013 says "the main thread SHALL NOT perform a task longer than 50 ms while **the garden is rendering its plant set**", and the FRD's reference garden is "120 plants and 30 hybrids". FRD R-07 fixes the plot set at **twelve** plots, one plant each, and FRD FR-009 says a new plant takes the place of the finished one in its plot. So the plant set in the *database* is 150 at the reference size, while the plant set *on the garden screen* is twelve.

**The resolution.** The requirement is read in the sense that makes it meaningful, and both readings are satisfied: **the garden screen renders twelve plants, and the design is also budgeted for the case where all 150 are rendered at once.** §11.7 gives the arithmetic for both and shows the 50 ms budget is met with a factor of three to spare in the larger case, because the architecture is twelve (or 150) DOM nodes rather than a canvas draw loop.

**Cost of the difference.** The design commits to a **DOM-element canvas, not a `<canvas>`**, which is a real architectural decision (§11.7) and it is made *because* of this requirement rather than in spite of it. The cost of the DOM approach is that the plant count is bounded by what the browser will lay out — which at 150 nodes is nothing — and the benefit is that the tap targets, the focus order and the accessible names come for free rather than being re-implemented.

### FRD-CONFLICT-4 — the art review's farmyard vs. FR-090, SC-01/populated and the single-screen garden

**The conflict.** The owner's art direction puts two figures in the yard, takes the window count off the yard, and makes the yard scroll. The FRD as it stood forbade all three: FR-090 admitted no figure but the deferred dog, SC-01/populated required "the habit's window count ('4 of the last 7')" on the core plots, and the first design pass held that all twelve plots must be on one screen.

**The resolution.** The FRD was amended alongside this document, with the owner's decisions recorded as FRD §10 Q8–Q10 (21 December 2026). **Q8:** FR-090 and R-28 now admit exactly two avatars — the owner's figure and the partner's — which are always present, never react to performance, carry no data, are not in the projection and are not per-habit; the dog and every other figure stay deferred. **Q9:** the window count leaves SC-01's yard: its seven marks are on the habit's collection card and its words in SC-02; FR-038 and FR-039 were adjusted to match, and the count's wording is unchanged. **Q10:** the yard scrolls vertically and never horizontally. The collection carousel is a sheet inside SC-01/populated and SC-04/populated, not a new screen or state, so the four screens and twenty-seven states stand.

**Cost of the difference.** Three FRD edits and a new owner-decision block, and a projection rule (FR-090) that now has to be checked against two drawn people rather than none. The figures are the risk: a figure is the most natural place for a future change to smuggle in a mood. §6.23, §6.24 and §10's anti-pattern 23 are the guard, and FR-090's verification adds a manual check that neither figure changes with habit data.

### What is *not* a conflict, but was checked

- **The 7-day window vs. the "N of the last 7" wording.** Not a conflict: FRD FR-038 fixes the wording verbatim and the design uses it verbatim.
- **The season's effect vs. NFR-009's colour ban.** Not a conflict: the season changes the ground's hues and props, not the extremes, and the accent is unchanged in all four seasons (§3.7).
- **The clock lighting vs. invariant 1 (no realtime).** Not a conflict: the band is read once on page load and never re-read; there is no timer (§3.2, §6.27).
- **The bonus plots vs. the season.** Not a conflict: FRD R-13 and its CC-2 resolution say bonus plots are not season-gated, and the design does not gate them.
- **FRD FR-070's "muted by default" vs. the reward-timing requirement.** Not a conflict: the sound is muted by default and the *visual* feedback is not. NFR-001 measures the animation, not the audio, and the tap's visible result appears regardless of the audio toggle.
- **The partner's page vs. FRD FR-111's identical empty state.** Not a conflict: the `PartnerGardenFrame` (§6.17) and the `GardenCanvas` are the same component in a different variant, so the identity is structural rather than a promise.

---

## 13. Open questions for you

**These were the questions where a missing answer would have changed the design. Each carried a stated default, and all eight defaults have been confirmed — so the table below now records decisions rather than open questions. The art-direction review of 21 December 2026 then changed four of the decisions (Q1's reasoning, Q2, Q3 and Q4), and the table records the current answer.**

**The "Answered" column is the decision. The reasoning column says why that option is the right one, and what the rejected option would have cost.**

**Where an answer moved, the sections it touches were rewritten with it** (§3.2 for Q1, §7.1 and §6.25 for Q2, §6.2 and §11.3 for Q3). The build now checks that each question still carries its answer, so the decisions cannot quietly lapse back into questions.

| # | Question | Options | **Answered** | Why it matters |
|---|---|---|---|---|
| **Q1** | **Should the light theme exist at all?** | (a) Both, chosen by the clock; (b) dark-only | **(a) Both, chosen by the clock.** | The first answer kept both themes with dark as the default. The art review went further: the owner found the dark-by-default yard gloomy by day, so the theme now follows the lighting band — light in the morning and day bands, dark at golden hour and night — with a Settings override (§3.2). (b) would have kept the night look all day, which is the look the owner rejected. |
| **Q2** | **Should the "N of the last 7" number appear on the garden screen at all?** | (a) Yes, under each plot; (b) No — as marks on the habit's collection card and in words in the habit sheet | **(b) Not on the yard.** | The first answer was (a), because FRD SC-01/populated required it. The owner's art review chose (b): the number under each plot was the one place a scoreboard could start on the yard, and the information now lives on the collection card, as seven marks, and in SC-02, in words. The FRD was amended to match (FRD §10 Q9, §12 FRD-CONFLICT-4). |
| **Q3** | **Should the locked bonus plots show the caption "not yet" at all?** | (a) Yes, a caption; (b) no caption — lawn and a stake | **(b) No caption.** | The first answer was (a), because a dashed box needed a word to keep it from reading as failure. With no box at all, a locked plot is simply lawn with a stake — it reads as *somewhere not dug yet* without a word, and a plank with no habit on it would be stranger than none. The plot's accessible name still says "This bed is not open yet." |
| **Q4** | **Should the wind-down panel show "Three plants grew today."?** | (a) Yes, as specified; (b) no number at all | **(b) No number.** | The first answer was (a), on the reading that it counts additions rather than completions. It is still a count, and FRD SC-01/wind-down says "No counts". The owner's art review settled the evening view as today's plants with no counts, so the line is gone: the cards show what grew. |
| **Q5** | **Should the cross invitation's card be a note, or only the plot's twine?** | (a) A paper note pinned at the top, plus the twine; (b) only the twine | **(a) A note and the twine.** | The note is what makes the invitation *actionable* and it is where the one-tap "Cross" lives. (b) would leave a plot with a loop of twine and the user with no idea what it means. |
| **Q6** | **Should the hybrid's +0.045 chroma bump be there at all?** | (a) Yes, as specified; (b) no bump — a pure midpoint | **(a) Yes.** | The bump is what makes a hybrid read as *new* rather than as *between two colours*. Without it a hybrid could land almost exactly on one of its parents in some pairs (e.g. `purple×purple`, where the midpoint *is* the parent — in that case the bump is the **only** thing making the hybrid distinct at all). FRD R-10 requires a hybrid to be distinguishable and FRD's §10 Q6 leaves the colour to this pass. |
| **Q7** | **Should the audio toggle's hint sentence exist?** | (a) Yes — "Off by default. Turn it on for the sound of planting."; (b) no hint | **(a) Yes.** | It is the only place the product tells her what she gets by turning a setting on, and "the sound of planting" is the whole sound design in five words. (b) would leave a bare "Sound" switch. This is a copy question rather than a design one, and it is cheap to change later. |
| **Q8** | **Should the garden show the six core beds in the plot-id order (read, exercise, hydrate, cook, house, paint)?** | (a) Yes, as specified; (b) reorder by family or by unlock | **(a) Yes.** | FRD R-07 fixes the plot set but not the order, so this is the design's call. The plot-id order puts the six core habits in the FRD's own order, which matches the habit list she will see in the setup sheet and the settings sheet, so the mapping is learnable in one place. (b) would break that correspondence for no gain. |

**Questions the FRD already answered, which this document does not re-open.** FRD §10's first seven owner questions (the KDF, the passphrase strength, the export salt, the repository's visibility, the evening hour, the hybrid colour table, and the owner-token rotation) were **answered by the owner on 20 December 2026**: Q1, Q2, Q5 and Q7 as recommended; Q3 salt withheld (the export carries no KDF salt — FR-065 governs); Q4 private export repository; and **Q6, the hybrid colour table, answered by this document** (§3.8, §11.5). FRD §10's **Q5** — the evening hour, 21:00, adjustable 18:00–23:00 — is honoured exactly by §6.18's stepper row.

---

## 14. Bibliography

All URLs accessed **20 December 2026**; rechecked for the art-direction revision on **21 December 2026**.

1. **HABIT-RESEARCH.html — Habit research and game design review for a cozy garden-and-dog habit tracker.** <research/habit-research/HABIT-RESEARCH.html> — the sibling document in this repository, cited by path. Sections cited: §2 (habit formation, self-determination theory, reward timing), §3 (why the clicker loop fails), §4 (the six core habits, the six bonus habits), §5 (the reward system, cross-pollination, the dog, the figures, the seasons), §6 (the seven anti-patterns), §7 (cozy design principles, the palette and material direction), §8 (the two-player feature), §10 (the daily loop), §11 (the risk register).
2. **STACK-RECOMMENDATION.html — Dogwood Grove tech stack recommendation.** <research/stack-research/STACK-RECOMMENDATION.html> — the sibling document in this repository, cited by path. Sections cited: §2 (requirements C1–C18), §6 (the final stack), §11 (the decisions D1–D13, and D-11's explicit provisionality for the canvas).
3. **FRD.html — Dogwood Grove Functional Requirements Document (MVP).** <research/frd/FRD.html> — the sibling document in this repository, cited by path. Sections cited: §3 (the 30 product rules), §4 (the four screens and 27 states), §5 (the 121 functional requirements), §6 (the 28 non-functional requirements), §7 (the data model), §8 (the protocol), §9 (the four constraint collisions), §10 (the thirteen owner questions), §11 (the proposed additions).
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
| Every component has a purpose, a "used by", and variants or states | 28 component specs, each with a `**Purpose.**` line, a `**Used by.**` line, a states or variants block, and a minimum body length |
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
| Every contrast pair the document claims passes | 29 pairs, computed with the WCAG relative-luminance formula from the token file, in **both** themes, against the stated requirement |
| The sign text clears 4.5 : 1 in every lighting band | The plank colour under each band's multiply tint (untinted at night, where the planks stack above it) against the sign ink; the §3.10 table's numbers must agree |
| The planks, sign and note really rise above the night tint | Read from the token file: no rule for a yard container, a plot slot or a plank's button creates a stacking context, and the raised rule's z-index beats the tint's. The rendered page is checked by hand (`docs/ENGINEERING.md` §6.4) |
| The yard's focus ring is visible on any ground | The contrast between its two bands is at least 16 : 1, so one of them is at least 4 : 1 from whatever is behind it; and no other rule for the plot, the plank's button, the door or the note replaces either band |
| The plank's hit area is at least 44 × 44 at every scale | Computed from `.plot__info` at 2×, 3× and 4×, with at least 44 × 44 px of the plot left above it, and with a two-line plank's button ending above the next row |
| The band and scene tokens and selectors exist | The four band tints and opacities, the `[data-band]` rules and the night stacking rule are present in the token file |
| The sprite manifest adds up | §11.2's counts must sum to the stated total, and §11.6's projected total must sit under 2 MB |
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
