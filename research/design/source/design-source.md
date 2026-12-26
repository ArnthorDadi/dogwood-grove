# Dogwood Grove — UI/UX Design System & Specification

| | |
|---|---|
| **Document** | UI/UX Design System — MVP |
| **Scope** | MVP only. Screens SC-01 – SC-10, all 40 named render states in FRD §4.2. |
| **Status** | Specification. Token names, values, component states, screen states, motion durations and easings are **normative**. |
| **Prepared** | 20 December 2026; revised 26 December 2026 for the economy loop (FRD §10 Q17) |
| **Stack basis** | `research/stack-research/STACK-RECOMMENDATION.html` §6 — React 19.3 + Vite 8 SPA (client-rendered, no SSR) + TypeScript strict + Tailwind v4 CSS-first `@theme` + Cloudflare Workers & D1 + Web Push + PWA (app shell only) + Vitest + ESLint 9. **D11** binds the garden canvas to hand-authored CSS over plain sprite images, outside Tailwind, and is explicitly provisional for the tile size and scale ladder. |
| **Contract basis** | `research/frd/FRD.html` — 37 rules (R-01 – R-37), 182 requirements (154 functional + 28 non-functional), 10 screens, 40 states. **The FRD is the contract; this document is how it looks and feels.** |
| **Product owner** | arnthordadi |

**Reading conventions.**
- Token names are literal. `--color-brand` is a CSS custom property; `bg-brand` is the Tailwind v4 utility it generates. Every token named here exists in `research/design/design-tokens.css`.
- `SC-##/<state>` — a screen state named in FRD §4.2. Every render state in §7 of this document maps to exactly one such ID, and the build fails if the two sets differ.
- `R-##` — a product rule from FRD §3. `FR-###` / `NFR-###` — requirements from FRD §5 / §6.
- Citations are bracketed numbers linking to §14 (Bibliography). Claims marked **[SOURCED]** are quoted from a primary source. Claims marked **[INFERENCE]** are this document's reasoning. Claims marked **[MEASURED]** were computed from the token file, the generator or the PNG palettes — not estimated. The method is stated.
- **Every colour in this document is generated**, not chosen. `source/palette_gen.py` produces all 88 primitive steps, all 27 semantic values per theme and all 20 season values in OKLCH, with the chroma clamped into the sRGB gamut at every step. The build re-runs the generator and fails if `design-tokens.css` disagrees with it by a single hex.

---

## 1. Design direction

**A golden-hour farmyard.** Not a dashboard, not a checklist with a skin on it — a small hand-made farmyard in refined pixel art, the kind of place a cozy farming game opens on. A farmhouse stands at the top of the screen with its windows warm. A porch on its left-front corner has a bench, and on the bench sits her partner, the one who visits the garden and never sees the habits. A dog house with a flower box stands on the right. Down the middle runs a sand path, and on both sides of the path the plots are **cut into the lawn** — soil in grass, the way a real bed is dug, never a box laid on top of it. Each plot holds one plant, a lantern post on the path side and a small wooden plank with the plant's name. And on the path walks **her own figure**: when she scrolls, she strolls to the middle of the screen; when she waters a plant, the plot answers at once and she walks over and pours.

**The register is a Stardew-like farming game, warm and soft.** That means refined pixel art: a 32 px plant tile, colour outlines (a darker shade of the thing's own hue, never black), one fixed light from the top left, flat palette colours, and the whole scene on one integer pixel grid. The palette is warm and alive — sunlit grass, tilled soil, honey wood, a sand path, terracotta and painted-teal roofs — and the clock lights it: a pink-cool morning, a plain bright day, a golden hour, and a blue night with the lanterns lit and her figure carrying a hand lantern. The reward is not a badge on a counter; it is the bloom itself, and the darker, watered soil around a plant that has had its liter today.

**The interface lives in the picture, with two thin shelves.** The season is a word on a small sign on the house. Each plant's name is on its plank, with a drop for every liter it has had. He sits on the porch, says one short line, and is the button she taps to tell him what she did. The house door opens Settings, and the last bouquet she gave him stands on his table. What the scene cannot carry sits on two strips drawn in the yard's own wood and paper: her purse at the top — water, coins, hearts — and a bar at the bottom that opens the shop, crafting, her bag, her goals and his favours. Sheets, banners and toasts are paper and wood. Every word is real text in the platform's rounded system face; none is drawn in pixels. Nothing in this product may ever look like it is being scored, and nothing in it may ever look losable: the garden only grows, and what she has found stays found.

**The economy loop arrived on 24 December 2026** (FRD §10 Q17): each habit she tells him pays a liter of water and five coins, water grows plants, coins buy seeds and plots, blooms pay hearts, and hearts buy favours from him. This document was revised for it on 26 December 2026. The yard, the palette, the lighting and the type are unchanged; §6, §7 and §8 are where the change is.

**This direction replaces the first one.** The first pass of this document drew "a garden at dusk, seen through a lit window": a muted field on a dark page with plots as bordered beds in a grid. The owner reviewed it and redirected it on 21 December 2026 — the plots stood out from the grass instead of sitting in it, the interface had no personality, and the world was too dark and too muted. §2.5 records what changed and what did not.

---

## 2. Heritage

### 2.1 What carries over from the research document's §7.5 palette direction

Habit research §7.5 sets a working direction "to be validated in a dedicated UI/UX pass" **[SOURCED 1]**. This pass validated it, and the owner's art-direction review then moved it. The table records each research line and where it stands now:

| Research direction **[SOURCED 1]** | What this document does with it | Where it lands |
|---|---|---|
| "Muted, desaturated field palette — moss, sage, weathered wood, clay, overcast sky" | **Moved by the owner.** The field is still made of named materials, one primitive ramp family each — `--color-grass-*`, `--color-soil-*`, `--color-wood-*`, `--color-sand-*`, `--color-clay-*` — but warmer and livelier: the owner found the muted field drab. The materials are the yard's own: lawn, tilled soil, posts and planks, the path, the roofs. | §3.4 |
| "one saturated accent reserved for new growth (the moment a plant sprouts) so the reward moment is the brightest thing on screen" | **Moved.** In a warm, lit scene the brightest thing is the bloom, so the reward is the plant's own colour and the watered soil around it. The UI accent is a deep teal (`--color-brand`), the colour of the painted trim, used for buttons, the focus ring, a filled drop and a habit told — never for the reward. | §3.5 |
| "No pure black, no pure white, no pure red" | **NFR-009 made absolute.** The darkest ink is `--color-wood-950`, the lightest paper `--color-sand-50`. The build scans every hex in the token file *and* every sprite PNG's palette and fails on `#000000`, `#FFFFFF`, `#FF0000`. | §3.3, §11.6 |
| "Ambient, looping, non-intrusive audio. Muted by default with a persistent toggle" | The audio toggle is a `SettingRow` on SC-03, default off, persisted in `localStorage` per FR-070. | §6.18, §8.6 |
| "Dark theme by default" | **Moved by the owner.** The theme follows the clock: four lighting bands chosen once on page load, light chrome in the morning and day bands, dark chrome at golden hour and night. She opens the app at night, and at night it is dark — but by day the yard is daylight. A Settings row lets her pin "always day" or "always night". | §3.2, §3.10 |

### 2.2 What is derived fresh

| Element | Why it had to be derived | Where |
|---|---|---|
| The eight OKLCH ramps and their hues | The owner named the look; nothing named the hues. Grass sits at H 128°, soil at H 55°, wood at H 68°, sand at H 88°, clay at H 40°, teal at H 195°, lantern at H 82° and dusk at H 270°. | §3.4 |
| The four season palettes and ground tile sets | FRD R-13 makes the season change the world's backdrop. Each season re-steps the five field ramps, and each gets its own ground tiles and a few props. | §3.7, §11.2 |
| The four lighting bands | The owner chose clock lighting. The bands are tints over the scene, not redrawn sprites. | §3.10 |
| The plant colours | FRD R-08 fixes the seven shop families and their order; the research fixes the *names*. Unchanged by the art review. The twelve crafted plants have art of their own. | §3.8, §11.5 |
| The yard layout, the scale ladder and the plot frame | The owner sketched the layout; the numbers are this pass's work. The 32 px plant tile (stack D11) is kept. | §11.1, §11.3 |
| The two figures | FR-090 admits the owner's figure and the partner's figure; their look and behaviour are specified here. His is also the button she tells her habits to, and it speaks (FRD R-25). | §6.23, §6.24 |
| The water marks' form | FRD R-05 fixes the liters; research §6.4 and §6.5 forbid the framings; a row of drops is the form. | §6.5 |

### 2.3 What is explicitly **not** carried over

- **No separate brand identity.** There is no logo, no wordmark, no accent bar. The app's mark is the yard itself.
- **No notification-badge pattern.** A dot with a count on a corner is a pressure signal. (The one plain dot, on Goals while his bouquet is ready, is FRD FR-160's; §10.)
- **No "streak", "points", "level" or "progress" language anywhere**, including in variable names the design implies. §10 lists the prohibitions.
- **No collection meter.** The collection shows what she has found and nothing about what she has not: no "N of M", no empty silhouettes.

### 2.4 The economy revision of 26 December 2026

The owner replaced the garden-only loop with the economy loop (FRD §10 Q17) after building and testing it as a prototype (`docs/economy-prototype/`). What changed in this document, each recorded where it lands:

| Change | Where |
|---|---|
| A plot is one button: it waters, plants or gathers. The plank is a label with drops, no longer a second button | §6.2, §6.4, §6.5 |
| His figure is a button that opens "Tell him"; he says one fixed line | §6.19, §6.24, §7.2 |
| A purse strip at the top and a bar at the bottom; five sheets behind the bar, and the help sheet behind its "?" | §6.9, §6.29, §7.6 |
| Shop, craft bench, bag, goals, bouquet, favours, paint, the guide | §6.10, §6.30 – §6.42 |
| Motion answers every action; rewards travel to the purse | §8 |
| 33 plant sheets in place of 57; two roof sheets; icons | §11.2, §11.5 |
| Retired: the rolling-window marks, the habit sheet's plant list, the cross invitation and its bloom, the evening panel, the plank's info button | §6.5, §6.6, §6.7, §6.9 – §6.11, §6.19 |

The yard, the palette, the lighting, the type and the art register are as the art-direction review left them.

### 2.5 The art-direction review of 21 December 2026

The owner reviewed the first direction against two rendered mock-ups (refined pixel art and flat vector illustration) and chose refined pixel art. The decisions, each recorded where it lands:

| Decision | Where |
|---|---|
| Plots are soil cut into the lawn, one plant per plot with a little soil around it, no box, no border, no halo | §6.2, §11.3 |
| The yard follows the owner's sketch — farmhouse, porch with the partner, dog house, centre path, plots both sides — and scrolls vertically | §6.1, §7.1, §11.3 |
| Her figure is the player: walks to the middle of the screen when scrolling stops, walks over and waters a tapped plot, carries a lantern at night | §6.23, §8.2 |
| The partner's figure sits on the porch bench | §6.24 |
| Clock lighting in four bands; Settings and dev-mode overrides | §3.10, §6.18, §6.28 |
| Seasons as ground tile sets and props | §3.7, §11.2 |
| Info lives in the scene: the season sign on the house and the name planks. (The economy revision of 26 December added the purse strip and the bar, and moved the collection into her bag.) | §6.4, §6.8, §6.9, §6.29 |
| The collection carousel, one card per kind that has bloomed | §6.26 |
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

**Why a role system and not a proportion rule.** The interface has more mutually exclusive visual states than a 60/30/10 split has slots: unopened, empty, planted, thirsty, watered, in bloom, pending, rolled back, offline. A proportion model cannot express *which* of these is which; a role system can, by giving each a named token. **No percentage ratio appears anywhere in this document**, and none is used as an allocation rule. The underlying lesson — one dominant colour, one support, one small accent — survives as a review heuristic for screen composition only (§10).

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
| `dusk` | **270°** | The night sky; quiet text and the night's chrome | 0.80 |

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
| `--color-surface-sunken` | `#d7c9aa` | `#252e4d` | Inset wells: an item's well in a list, the carousel's card well. |
| `--color-border-subtle` | `#c0b088` | `#36426c` | Hairline dividers on paper. |
| `--color-border-default` | `#80500c` | `#bd894f` | Control borders at rest. |
| `--color-border-strong` | `#623b04` | `#d6a775` | Focused and high-emphasis borders. |
| `--color-text-primary` | `#190e03` | `#f4f0e6` | Body text and primary labels. |
| `--color-text-secondary` | `#452905` | `#d7c9aa` | Supporting text: the season word, hints. |
| `--color-text-tertiary` | `#623b04` | `#c0b088` | De-emphasised metadata: a found goal's hearts, a ticket that has happened. |
| `--color-text-inverse` | `#f4f0e6` | `#0c101c` | Text on the teal accent fill. |
| `--color-brand` | `#006a6a` | `#37a8a8` | THE UI ACCENT. Primary buttons, the focus ring, a habit told today. |
| `--color-brand-hover` | `#005050` | `#6ac2c2` | The accent fill, pressed. |
| `--color-brand-subtle` | `#c2e9e8` | `#001515` | The accent's tinted wash: a selected row. |
| `--color-brand-text` | `#005050` | `#6ac2c2` | Accent-coloured text on paper. |
| `--color-brand-border` | `#008989` | `#008989` | Accent-tinted border on paper. |
| `--color-field-grass` | `#4a6718` | `#82a256` | Grass: the lawn. |
| `--color-field-soil` | `#804f2c` | `#bd8864` | Soil: the tilled bed. |
| `--color-field-wood` | `#80500c` | `#bd894f` | Wood: posts and planks. |
| `--color-field-sand` | `#6c5a2e` | `#a69366` | Sand: the path. |
| `--color-field-clay` | `#8e4328` | `#ce7d60` | Clay: the roofs. |
| `--color-mark-present` | `#006a6a` | `#37a8a8` | A liter a plant has had: a filled drop. |
| `--color-mark-absent` | `#80500c` | `#bd894f` | A liter still to come: a hollow drop. Neutral, never a warning. |
| `--color-in-flower` | `#4a6718` | `#82a256` | The wildflower ring's leaf colour on a plant in bloom. |
| `--color-dormant` | `#49598e` | `#8093cc` | Reserved. It marked out-of-season plants in the earlier loop; nothing uses it since 26 December 2026, and it stays so the token set is stable. |
| `--color-alert` | `#6d311b` | `#e69d83` | The 'try again' tone. Weathered terracotta, never red. |
| `--color-alert-subtle` | `#fbd6ca` | `#1d0b05` | The alert's tinted wash. |
| `--color-quiet` | `#36426c` | `#9eafe2` | Quiet text: a price she cannot pay yet. |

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
| A liter a plant has had | teal | a filled drop beside hollow ones | the plot's accessible name says "1 of 2 liters" |
| A liter still to come | neutral | a hollow drop, same size | the same count |
| A plant in bloom | its bloom | a ring of small wildflowers at its base | the plot's accessible name says "in bloom" |
| A plant that can take a liter | dry soil | a lighter, dry soil frame | the accessible name ends "Thirsty." |
| The next plot to open | lawn | a small sign with a price | the accessible name reads "Open a new plot" and the price |
| An open, empty plot | soil | freshly tilled soil, a plank reading "Plant here" | the accessible name reads "Empty plot. Plant here." |
| A plant watered today | watered soil | darker soil with light glints; her figure waters it | the accessible name ends "Watered today." |
| A habit told today | teal | a tick in the button's well and a wash behind it | the button is `aria-pressed` |
| The three currencies | each icon's own art | a drop, a coin, a heart | each chip is named "liters of water", "coins", "hearts" |
| A pending write | teal | a small breathing dot on the plank | the accessible name ends "sending" |
| A rolled-back write | terracotta | the plant and the soil are as they were before the tap | the paper banner's text names the cause |

### 3.7 The four seasons

FRD R-13 makes the season change **one** thing: the seasonal backdrop — the yard's ground and props, and the visible season label. It changes nothing about how a plant grows (FRD R-14), and no plant is "in season" or out of it. The light follows the time of day, not the season (§3.10). The second is this section.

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

### 3.8 The plant colours

FRD R-08 fixes the seven families the shop sells and the order their kinds open in. Habit research §5.2 fixes the **names**. The colours are this document's work, and neither the art-direction review nor the economy revision changed them.

**Seven shop families, three kinds each.** In the earlier loop six of these belonged to habits and the seventh to the bonus plots. Since 24 December 2026 any plant grows in any plot and no family belongs to a habit (FRD R-07); the families are simply what the shop sells.

| Family | Kinds, in the order they open (FRD R-08) | Colours | Liters | Price |
|---|---|---|---|---|
| `marigold` | french, african, signet | `#d18a20` `#e0a52c` `#c98a2e` | 2 | 6 |
| `bluebell` | english, spanish, woodland | `#4a7fb5` `#3f96b8` `#5f86c0` | 4 | 15 |
| `foxglove` | purple, white, pink | `#7a4a86` `#e8e2d0` `#c76a92` | 4 | 15 |
| `perennial` (the border flowers) | lavender, wild foxglove, cosmos | `#8e74b4` `#7a4a86` `#a86a94` | 4 | 15 |
| `tomato` | beefsteak, cherry, brandywine | `#b8452f` `#c9543f` `#8e4a2c` | 6 | 20 |
| `iris` | violet, yellow, white | `#6e56b1` `#d1bf53` `#dddcec` | 6 | 20 |
| `sunflower` | giant, dwarf, chocolate | `#d8a328` `#c08a26` `#6b4423` | 8 | 25 |

**Three rules govern these colours, and each exists to keep the game honest.**

1. **No kind is rarer than another.** A family's three kinds cost the same, need the same liters and pay the same hearts (FRD R-08, R-18). The colours therefore run at **similar chroma and lightness within a family** — a foxglove's three colours are a purple, a near-white and a pink, all at L ≈ 0.55 – 0.70. A dearer family is a bigger plant, not a shinier one.
2. **A kind is never signalled as a prize.** No banner, no sparkle, no different border, no sound. The shop marks a kind she has not grown with the plain word "New" so she can find it (§6.30), and that is all.
3. **A crafted plant is its own plant, not a tint.** The twelve crafted plants (FRD R-10) — lantern bell, ember spire, honey pumpkin, sunset fan, moonflower, pinwheel, berry tree, peacock bloom, weeping wisteria, bubble cactus, butterfly orchid, heart vine — are drawn as twelve sheets of their own, in the shared palette, each borrowing a hue from both of the families it is made from so that it reads as their child. The earlier loop computed a hybrid's colour as an OKLCH midpoint of two parents; that derivation and its 36 tinted sheets are retired (§11.5).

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
| `--radius-xl` | 16px | The craft bench and the bouquet card |
| `--radius-2xl` | 22px | Reserved; unused since the economy revision |
| `--radius-full` | 9999px | The dev picker's pills |

### 4.5 Elevation

**Elevation is lightness-first.** In the dark theme, elevation is expressed by a *lighter* surface and a hairline; in the light theme, by a shadow over a paper surface. This follows Material 3's tonal-elevation model **[SOURCED 3]** and Apple's guidance that dark UIs separate surfaces with lightness rather than shadow **[SOURCED 9]**.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--shadow-xs` | `0 1px 2px rgb(46 40 28 / 0.06)` | `none` | Hairline lift on a raised card |
| `--shadow-sm` | `0 2px 6px -1px rgb(46 40 28 / 0.08), 0 1px 2px -1px rgb(46 40 28 / 0.05)` | `0 0 0 1px rgb(236 235 226 / 0.05)` | Cards, the sheet |
| `--shadow-md` | `0 8px 20px -6px rgb(46 40 28 / 0.12), 0 2px 6px -2px rgb(46 40 28 / 0.07)` | `0 0 0 1px rgb(236 235 226 / 0.07)` | A sheet over the garden, and the toast |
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
| `--z-toast` | 60 | The `Toast`: one line on what an action did |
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
| `--animate-bloom` | `bloom 900ms var(--ease-emphasized) both` | Reserved for a CSS-only bloom; the bloom's squash and petals are scripted (§8.2) |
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

**There is no pixel font.** The first pass drew the season word and the plant names in a bitmap face; the owner's review replaced every drawn word with real text (§11.4).

### 5.2 The scale

| Token | Size | Line height | Weight | Use |
|---|---|---|---|---|
| `--text-2xs` | 0.6875rem (11px) | 1rem (16px) | 400 | The mark row's day letters. **Never** the only carrier of a meaning |
| `--text-xs` | 0.75rem (12px) | 1rem (16px) | 400 | The collection note, helper text |
| `--text-sm` | 0.875rem (14px) | 1.25rem (20px) | 400 | The season sign, his line in the bubble |
| `--text-base` | 1rem (16px) | 1.5rem (24px) | 400 | Body: the empty state's line, the sheet's paragraphs |
| `--text-md` | 1.0625rem (17px) | 1.5rem (24px) | 500 | Button labels |
| `--text-lg` | 1.25rem (20px) | 1.75rem (28px) | 600 | Sheet titles, a collection card's plant name |
| `--text-xl` | 1.5rem (24px) | 2rem (32px) | 700 | Screen titles, the "Today in the garden" heading |

**The plank's size follows the yard.** A name plank's text is `max(11px, 4 art px)` — 12 px at 3×, 16 px at 4×, and never below 11 px at 2× — so the words grow with the picture they sit in, and the plank (a 9-slice, §6.4) grows with its words.

**Weights.** 400 for body, 500 for labels and buttons, 600 for sheet titles, 700 for screen titles and the planks. No weight above 700.

**Tracking.** `--tracking-label` (0.08em) with `--text-2xs` and uppercase on the **micro-labels** — the section labels in the settings sheet and the day letters. Uppercase and wide tracking keep an 11 px label legible and give the labels a shape difference from body text, which supports the no-colour-only rule (§3.6).

**A note on `--text-2xs` at 11 px.** It is used *only* for the mark row's day letters (a redundant secondary cue, since the marks themselves carry the state) and the section labels in the settings sheet (a redundant cue, since the row's own label carries the meaning). **No information is carried by `--text-2xs` alone.**

---

## 6. Component specifications

**42 components.** Every one is used by at least one FRD screen state; the "Used by" column is the proof.

### 6.1 `GardenCanvas`

**Purpose.** The world: the farmyard the owner looks at, and the element every other part of the product exists to grow.
**Used by.** SC-01 in all nine states; SC-04 in all seven states.
**Anatomy.**
```
<main class="garden-canvas" data-season="spring" data-band="golden">
  <div class="yard" role="group" aria-label="The grove">
    <div class="yard__house">            house.png, the SeasonSign, the door
    <div class="yard__porch">            porch.png, the PartnerFigure and his SpeechBubble, the VaseOnTable
    <div class="yard__doghouse">         doghouse.png
    <ol class="yard__plots">             twelve Plot places, six rows of two, the path between
    <div class="figure figure--owner">   the OwnerFigure
  </div>
  <div class="yard__tint">               the LightingLayer (§6.27): multiply tint
  <div class="yard__glow">               the LightingLayer (§6.27): lantern glow
</main>
```
**Geometry.** The yard is a column **120 art px wide** at an integer scale — 2× below 360 CSS px, 3× from 360 to 767, 4× from 768 (§11.1) — centred, with the season's ground tiles repeating out to both edges of the viewport so the lawn never ends in a box. From the top: the farmhouse (80 art px tall), the porch on its left-front corner and the dog house on its right, then the sand path running down the centre with **six rows of two plot places** on either side of it, in plot-number order from the house outward. A place is soil only once she has opened it; the rest is lawn. The first row starts 136 art px from the top and the rows are **52 art px apart** (`--row-step`), so a two-line plank and its button always end above the next row's plots. **The yard scrolls vertically and never horizontally.** At 390 × 844 the house and the first two rows are on screen on load; the rest is a short scroll down the path.

**Variants.** `populated` (the open plots as soil, the next one as a sign, the rest lawn) · `empty` (no plot open: lawn and the first sign) · `loading` (soil-patch skeletons, no plants) · `partner` (the SC-04 build: nothing is a button, and the purse, the bar and his bubble are absent).

**States.** `default` · `loading` · `empty` · `error` (the yard keeps its last known content) · `offline` (the yard renders; the plots are not tappable).

**The season and the band.** `data-season` selects the twenty season tokens and the season's ground tile set and props (§3.7); `data-band` selects the lighting band (§3.10). The band is set once when the page loads, from the clock; the season comes with the garden's state, counted from its first day (FRD R-15). Neither changes while the page is open.

**The house is the way to Settings.** The farmhouse's front door is a `<button>` with the accessible name "Settings", a 44 × 44 CSS px hit area over the door sprite, which opens SC-03. There is no gear icon and no chrome bar.

**Accessibility.** The yard is a `<div>` with `role="group"` and `aria-label="The grove"`. Tab order follows reading order: the door, him, then the open plots from the top row down, left before right, the plot sign, "Water all", and the bar. The figures, the dog house, the ground and the lighting layers are `aria-hidden="true"`.

**Forbidden.** The yard never carries a score, a percentage, or a progress meter, and no habit's name appears anywhere on it. The purse's three numbers are balances, shown on their own strip and never in the scene.

### 6.2 `Plot`

**Purpose.** One of the twelve plots: the place a plant stands, the tap target for watering, planting and gathering, and where a plant's state is read from.
**Used by.** SC-01 (all states), SC-04 (all states; never the `watered`, `pending` or `thirsty` variant, because the projection carries no liters and no "watered today" flag — FRD R-19).
**Anatomy.** A `<button>` (a `<div>` on SC-04) in a **40 × 32 art px frame**: a soil patch about 34 × 26 art px cut into the lawn (a frame of `plot-soil.png`), inside an `<li class="plot-slot">` that places it in the yard; the plant's `PlantSprite` (§6.3) standing near the middle of it, a lantern post on the path side. The `PlotCaption` (§6.4) plank stands in front with the plant's name and its `WaterMarks` (§6.5).

**Variants.** `unopened` · `next` · `empty` · `planted` · `thirsty` · `watered` · `pending` · `in-bloom` · `disabled`.

| Variant | The ground | The plank | Meaning |
|---|---|---|---|
| `unopened` | **lawn**, the same as the rest of the yard | none | A plot she has not bought yet, beyond the next one. Nothing marks it |
| `next` | lawn with the `PlotSign` (§6.31) standing in it | the sign carries the price | The one plot she can open next (FRD R-16) |
| `empty` | freshly tilled soil | `Plant here` | Open, nothing planted |
| `planted` | soil | the plant's name and its drops | A plant is growing and could take a liter, and the can is empty: ordinary dry soil |
| `thirsty` | soil, a shade lighter and dry | the plant's name and its drops | The plant can take a liter today and she has one |
| `watered` | **watered soil**: a darker frame with light glints | the plant's name and its drops | It had its liter today |
| `pending` | watered soil | the name, the drops and a small breathing dot | The optimistic write is in flight |
| `in-bloom` | soil with **a ring of small wildflowers** at the plant's base | the plant's name, no drops | In bloom. It stands until she gathers it (FRD R-17) |
| `disabled` | unchanged | unchanged | The offline state; nothing can be recorded |

**No box, no border, no halo.** A plot is soil in grass. There is no outline, no dashed line, no glow ring and no card behind it; every state above is a change of *ground*, not of frame. This is the owner's first correction to the earlier direction, and §10 lists the box as an anti-pattern.

**One tap, and what it does depends only on the ground.** A tap on a `thirsty` plant waters it. A tap on `empty` soil opens the planting sheet (`SeedPicker`, §6.32). A tap on a plant `in-bloom` opens the gather sheet. A tap on the `next` plot's sign opens it for its price. A tap that can do nothing — a plant already watered, an empty can — answers with one line in the `Toast` (§6.22) saying why, and never with a shake.

**States.** `default` · `hover` (pointer devices only: the lantern brightens one step) · `pressed` (the soil frame steps one shade darker) · `focus-visible` (the yard's two-band ring, §9.1, at `--radius-sm` around the whole frame — the one time a plot has an outline, because a keyboard user must see where focus is) · `disabled` (offline).

**Tap target.** The frame is 40 × 32 art px: 80 × 64 CSS px at 2×, 120 × 96 at 3×, 160 × 128 at 4×. Every rung clears NFR-007's 44 × 44 without a hit-area extension. The tap area also reaches 5 art px above the frame, as high as a bloom stands, so a tap on the flower is a tap on the plot. **[MEASURED]** The build asserts the frame size and the scale ladder (§11.1).

**Accessibility.** The button's accessible name is built from the plant, its stage, its liters and today, in this order: **"French marigold, bud. 1 of 2 liters. Watered today."** Before today's liter the last part reads **"Thirsty."** An empty plot is **"Empty plot. Plant here."**, a plant in bloom **"French marigold, in bloom. Ready to gather."**, and the next plot **"Open a new plot, 15 coins."** NFR-024 requires the name to give the plant and its stage, and this does. **[INFERENCE]** On **SC-04** the liters and today are *absent* — the projection has neither (FRD FR-077) — so the partner's plot announces **"French marigold, bud."** and nothing else. No plot on either page names a habit: no plot belongs to one (FRD R-07).

**Forbidden.** A plot never shows a percentage, a date, or a comparison. A plot never has a "withered", "dead" or "overdue" state: a plant that has not been watered for a month looks exactly as it did (FRD R-04), and the `thirsty` ground is an offer, not a warning. An `unopened` plot is *lawn*, which looks like nothing at all.

### 6.3 `PlantSprite`

**Purpose.** The plant itself: the sprite, its four growth stages, and its state treatment.
**Used by.** `Plot` (§6.2) in every state; the collection carousel (§6.26); the lists of seeds and flowers (§6.7); the shop, the craft bench and the bouquet card (§6.30, §6.10, §6.37).
**Anatomy.** An `<img>` with `class="garden-sprite plot__plant"`, `width` and `height` equal to `--tile` (32), placed near the middle of the soil patch, with `alt=""` because the plot's accessible name carries the meaning.

**Placement.** The tile is centred across the plot, and its bottom edge sits **9 art px above the bottom of the 40 × 32 frame**. The plant's base is then just below the middle of the soil, with soil showing in front of it. A seedling and a sprout stand inside the patch; a bud's tip stands 2 art px above the soil's top edge, still inside the frame, and a bloom rises 5 art px above the frame. **The owner chose this on 2026-12-22**, after seeing the plants lower down in the loop prototype. The position is the same for every family and stage, so a plant grows upward from one fixed spot.

**Variants — the four growth stages (FRD R-01).** `seedling` · `sprout` · `bud` · `bloom`. Each stage is a distinct frame of the plant's 128 × 32 sheet, and every one of the 33 kinds has all four, the twelve crafted ones included. The stage follows the liters: a seedling at none, a sprout from the first, a bud from half, a bloom at all of them.

| Stage | What it looks like | Height in the tile |
|---|---|---|
| `seedling` | Two cotyledon leaves, no stem, sitting on the soil | 8 px |
| `sprout` | A stem with two leaves, slightly taller | 14 px |
| `bud` | A stem with a closed bud at the top | 20 px |
| `bloom` | The flower open, with the stem and leaves | 26 px |

**The height is the stage's real signal.** The four stages differ in *height within the tile* and in *silhouette*, not only in colour. A user who cannot tell the colours apart can still tell the stages apart, because the plant is standing up more (§9.5).

**States.** `default` · `planted` (the seedling's drop into the soil) · `answering` (the small pop when a liter lands) · `growing` (the pop onto a new stage's frame) · `blooming` (the held squash and the opening, with its petals) · `swaying` (a one-art-pixel lean as her figure walks past) — each timed in §8.2.

**A plant that is waiting looks exactly like a plant that is not.** A plant she has not watered for a week is drawn in the same pixels as on the day of its last liter. Only the soil under it differs, dry or watered, and that is today's fact and not a verdict. **[INFERENCE]** FRD R-04 forbids decay, and a drooping sprite would be decay drawn as a mood.

**The season never touches the plant.** Winter frosts the lawn and snows on the roofs; the plant is the same plant. The lighting band tints it like everything else in the yard, but no sheet has a winter, wilted or night variant.

**Accessibility.** The sprite is `alt=""` and `aria-hidden="true"`. The plot's accessible name carries the stage ("bud", "in bloom").

### 6.4 `PlotCaption`

**Purpose.** The plot's name plank: a low wooden board in front of the plot with the plant's name on it and its liters as drops, in the picture's own register.
**Used by.** `Plot` (§6.2) in every open state, on SC-01 and SC-04.
**Anatomy.** A `<span class="plot__plank">` drawn as a nine-slice of `name-plank.png` (§11.2) in `--color-sign-plank`, with the plant's name in real text in `--color-sign-ink`, `max(11px, 4 art px)`, weight 700. The plank sits at the front of the frame, centred on the soil, and grows sideways with its text up to 48 art px, 4 past the plot on each side (56 and 8 at 2×, where the 11 px floor makes the text larger in art pixels); a longer name wraps to a second line and the plank grows downwards.

**Variants.** `plant` (the plant's name, e.g. "French marigold", with its `WaterMarks` (§6.5) beneath on SC-01 and without them on SC-04) · `plant-here` (SC-01, an empty open plot: "Plant here") · `none` (an unopened plot, and an empty plot on SC-04, have no plank).

**States.** `default` · `pending` (a small dot in `--color-teal-600` breathes at the plank's right end, §8.2; the wood is the same in both themes, so the dot is too, at 3.9 : 1, and never under 3 : 1 as it breathes) · `lit` (the night band: the plank stacks above the tint layer, §3.10).

**The plank is a label, not a sentence.** It never says "LOCKED", "thirsty", "today" or a date. The plot's ground says the state; the plank says what grows there.

**Real text, always.** The plank's words are DOM text in `--font-sans`, so they stay sharp, can be read by assistive technology and are never resampled with the pixel art. Their size follows the scale ladder, not the reader's text-size setting: a plank has a fixed place in the yard's rows. The build checks the ink on the plank in all four bands (§3.10).

**Accessibility.** The plank is `aria-hidden="true"` on both pages, because the plot's accessible name already carries the plant's name, and on SC-01 its liters.

### 6.5 `WaterMarks`

**Purpose.** To show how many liters a growing plant has had and how many it needs, without a bar, a fraction or a percentage.

**Used by.** SC-01/populated and SC-01/tapped (on every growing plant's plank); the seed rows of SC-05/default and SC-01/planting (how many liters a kind needs); SC-06/picked (the liters a crafted plant will need).

**Anatomy.**
```
<span class="mark-row" role="img" aria-label="1 of 2 liters">
  <span class="mark mark--present"></span>
  <span class="mark"></span>
</span>
```
One drop per liter the kind needs: two for a marigold, eight for a sunflower, up to nine for a crafted plant. A liter the plant has had is a **filled** drop in `--color-mark-present`; a liter still to come is a **hollow** drop in `--color-mark-absent`. They are the same size and the same shape, 3 × 4 art px, in one row on the plank under the name; above six they wrap to a second row of equal length.

**Variants.** `plant` (on a plank: filled and hollow drops) · `need` (in a shop or planting row: all hollow, with the number in words beside it, "4 liters") · `none` (a plant in bloom has no drops: it needs nothing).

**States.** `default` · `landing` (the newest drop pops in when the water reaches the plant, §8.2) · `loading` (not rendered: the skeleton has no planks).

**Why drops and not a bar.** A bar has a track and a fill, and a short fill on a long track reads as a deficit. Habit research §6.5 forbids a quota bar, and FRD FR-018 asks for marks, "not a fraction or a bar". A row of drops is a count of things that have happened: each liter is a separate fact, the row never shrinks (FRD R-04), and nothing about a hollow drop is a warning. It is the calendar-of-marks form the research recommends **[SOURCED 1]**, moved from days to liters.

**Why this is not a streak.** There is no day in it. Three hollow drops do not say three days were skipped; they say three liters are still to come, whenever she likes. A plant left for a month shows the same drops it showed a month ago.

**The row never animates as a quantity.** A drop appears when its liter lands, once. No drop drains, blinks or pulses, and the row has no "full" celebration of its own: the bloom is the event (§8.3).

**Accessibility.** The row is `role="img"` with an `aria-label` of **"1 of 2 liters"**, so a screen reader hears one phrase and not a list of drops; each drop is `aria-hidden="true"`. On a plank the row is itself hidden, because the plot's accessible name already carries the liters (§6.2).

**Non-text contrast.** NFR-008 requires the marks to clear 3 : 1 against their background. **[MEASURED]** `--color-mark-present` on `--color-surface-raised` is 5.64 : 1 in light and 5.83 : 1 in dark; `--color-mark-absent` is 6.01 : 1 and 5.46 : 1 (§3.6). On the plank's wood the filled and hollow drops differ by shape — filled against outlined — and not by colour alone (§9.5).

**Never used on SC-04.** The partner's garden shows no liters. FRD FR-018 and FR-077 keep them out of the projection.

### 6.6 `HabitButton`

**Purpose.** One habit in his sheet: the thing she taps to tell him she did it, and taps again to take it back.
**Used by.** SC-02/default, SC-02/write-failed.
**Anatomy.**
```
<button class="habit" aria-pressed="true">
  <span class="tick"></span>
  <span class="habit__name">Read</span>
</button>
```
Twelve of them in a two-column grid, each at least 44 CSS px tall and as wide as its column. A round tick well on the left, the habit's name in `--text-base`, weight 600.

**Variants.** `untold` (paper, `--color-border-default`, an empty tick well) · `told` (a wash of `--color-brand-subtle` spreading from the tick well, the tick drawn in `--color-brand-text`, the border in `--color-brand-border`).

**States.** `default` · `hover` · `pressed` · `focus-visible` · `pending` (the same as `told` or `untold`: the tap is shown at once and the write is not dramatised) · `disabled` (offline).

**One tap tells, the same tap untells.** There is no separate undo control (FRD FR-027). Untelling takes back the liter and the coins; when they are already spent the button stays `told` and the `Toast` (§6.22) says so in one line.

**All twelve are equal.** The same size, the same wash, the same payment: no habit is bigger, first, starred or worth more (FRD R-06). The order is fixed and is the order of the shared definitions module.

**Only today.** A button shows whether the habit was told **today** and nothing else: no count, no row of earlier days, no "last told" (FRD FR-038). At midnight every button is `untold` again, without comment.

**Accessibility.** A real `<button>` with `aria-pressed`, named by the habit alone: **"Read"**. The state is carried by `aria-pressed`, by the tick and by the wash, so it never depends on colour alone (§9.5). His answer is announced by the sheet's polite live region.

**Forbidden.** No target, no minutes, no checkbox list styling, no strike-through, and no "all done" state when twelve are told.

### 6.7 `StockList`

**Purpose.** A list of things she has, with how many: seeds, gathered flowers, and the flowers she can mix.
**Used by.** SC-07/default (seeds, flowers); SC-06/default and SC-06/empty (the flowers that mix, as buttons); SC-01/planting (the seeds in the bag).
**Anatomy.** A wrapped grid of chips. Each chip is the kind's bloom frame (a seed packet frame for a seed) at 2× in a 44 × 44 CSS px well, its name beneath in `--text-xs`, and its count as **"× 2"** in `--text-xs`, weight 700, at the well's corner.
**Variants.** `seeds` · `flowers` · `mixable` (SC-06: each chip is a `<button>`, and one that does not mix with the first pick is disabled and says "does not mix with that") · `empty` (one line saying how the list fills, e.g. "Gather a flower in bloom and it waits here.").
**States.** `default` · `picked` (SC-06: a `--color-brand-border` ring and a `--color-brand-subtle` well) · `disabled` · `focus-visible`.
**His flowers come first.** A kind in his wish carries the `ForHimMark` (§6.33) and is listed before the others (FRD FR-137).
**The count is a count of things, not of days.** "× 2" is two flowers in a bag. It is never a total of what she has ever grown, and the list shows nothing for a kind she has none of.
**Accessibility.** Each chip's accessible name is the kind and the count: **"French marigold, 2."**, with **"For his bouquet."** appended when marked.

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

### 6.9 `ActionBar`

**Purpose.** The way to the five sheets that are not in the scene: the shop, crafting, the bag, goals and favours.
**Used by.** SC-01 in every state but `loading` (disabled in `offline` only where a sheet could write).
**Anatomy.** A `<nav class="action-bar" aria-label="Garden">` fixed to the bottom of the viewport, above the safe-area inset, on `--color-surface-raised` with a `--color-border-subtle` hairline on top. Five `<button>`s of equal width, each a 16 × 16 art px pixel icon at 2× over a one-word label in `--text-2xs`, weight 600: **Shop**, **Craft**, **Bag**, **Goals**, **Favours**. Above its right end float two round 44 × 44 CSS px buttons: **"?"** (opens SC-10) and the sound toggle.

**Variants.** `default` · `bouquet-ready` (the Goals button carries one small dot in `--color-brand`, and its accessible name becomes "Goals, his bouquet is ready").

**States.** `default` · `hover` · `pressed` · `focus-visible` · `current` (the button whose sheet is open: `--color-brand-text` and a `--color-brand-subtle` well).

**Why a bar, in a product whose interface lives in the picture.** The first direction put everything in the scene, and one note on the porch was enough. Five sheets are too many for the scene to carry: five more props to tap would be a yard of hidden buttons. The bar is the one piece of app chrome on the garden, drawn as a wooden shelf in the yard's own palette. **[INFERENCE]**

**The dot is not a badge.** It has no number, it appears for one thing only — a bouquet she can give — and it goes when she gives it or uses a flower. Nothing else in the product puts a dot on a button (§10).

**Tap target.** Each of the five is one fifth of the bar's width and 56 CSS px tall: 64 × 56 at a 320 px viewport, above NFR-007's 44 × 44.

**Accessibility.** Each button's accessible name is its label. Tab order puts the bar after the yard. An open sheet traps focus, and closing it returns focus to the button that opened it.

### 6.10 `CraftBench`

**Purpose.** The place two gathered flowers and some coins become the seed of a plant the shop never sells (FRD R-09 – R-12).
**Used by.** SC-06/empty, SC-06/default, SC-06/picked, SC-06/made.
**Anatomy.** Inside a `Sheet` (§6.12), from the top: one line of instruction; her flowers that mix, as a `StockList` (§6.7) of buttons; **the bench** — two wells joined by a plus, an arrow and a result well; the price and the **Craft** action; then "Your recipes", one `RecipeRow` (§6.34) for each recipe found.

```
  [ French marigold ] + [ English bluebell ]  →  [ ? ]
  Something new · 20 coins · 5 liters · 3 hearts
  Uses both flowers.                 [ Craft ]  [ Start again ]
```

**Variants.** `empty` (no flower mixes: one line, and the recipes) · `choosing` (none or one well filled; the bench says what to do next: "Pick the first flower.") · `picked` (both wells filled: the result, its cost, what it needs and pays, "Uses both flowers.") · `no-mix` (two that are no recipe: "Those two do not mix. You keep both flowers.") · `made` (the new plant's bloom and name, "The seed is in your bag.").

**States.** `default` · `cannot-pay` (the Craft action is disabled and the price is in `--color-quiet`) · `pending` · `focus-visible`.

**A recipe not yet found shows "Something new".** The result well holds a plain seed packet and the words, with the price, the liters and the hearts, so she knows the cost and not the answer (FRD FR-144). A found recipe shows its bloom and its name.

**Nothing is used until she presses Craft.** Picking is free and "Start again" empties the wells. The line "Uses both flowers." is always there when two are picked, and when one is the last of a kind he asked for, the bench adds **"One is from his bouquet."** or **"Both are from his bouquet."** (FRD FR-145).

**The sheet stays open after a craft**, in the `made` variant, so she can craft again or read what she made (FRD FR-147).

**Accessibility.** The bench is a `role="group"` named "Craft a new plant". The result is a polite live region: picking the second flower announces **"Something new. 20 coins."** or the plant's name. The Craft button's accessible name carries the price: **"Craft, 20 coins"**.

### 6.11 `RewardFlight`

**Purpose.** To show a reward going from where it was earned to where it is kept, so a number in the purse never changes without her seeing why (FRD R-37, FR-175).
**Used by.** SC-01/tapped (hearts from a bloom, coins and water from his gifts, coins leaving for a plot); SC-02/default (the liter and the coins of a habit, from the `HabitButton` to the `PurseBar`); SC-08/bouquet-ready (the bouquet's hearts); SC-06/made (the seed to the Bag button).
**Anatomy.** One to five small sprites from `purse-icons.png` — a drop, a coin or a heart — in a fixed-position layer above the sheet (`--z-toast`), `aria-hidden="true"`, each travelling on a shallow arc from the source's centre to its chip in the `PurseBar` (§6.29).

**Variants.** `water` · `coins` · `hearts` · `seed` (to the Bag button) · `spend` (the same sprites leaving a chip for what was bought, shorter and without the arc).

**States.** `flying` · `landed` (the sprite is removed and the chip's number goes up by that sprite's share, with the chip's pop, §8.2) · `skipped` (reduced motion: no sprite; the chip's number changes at once).

**The counter shows what has arrived.** While a reward is in flight the chip still shows the old number. The number goes up as each sprite lands, by that sprite's share, so five coins count up one by one and a larger reward in at most five steps. The purse is therefore never ahead of what she has seen, and never wrong for longer than the flight.

**Small numbers of sprites, always.** One sprite per liter or heart up to five; five coins are five sprites; a larger amount is still five. There is no fountain.

**It never waits for the server and is never the only channel.** The flight starts on the tap. The `Toast` (§6.22) says the same thing in words, and under reduced motion the words and the number are the whole of it.

**Accessibility.** The flight is decoration and hidden from assistive technology. The purse chip is a polite live region that announces its new value once: **"7 hearts."**

### 6.12 `Sheet`

**Purpose.** The overlay container for every screen that is not the yard: SC-02, SC-03, SC-05 to SC-10, the seed picker, the bloom sheet and the collection.
**Used by.** SC-01/planting and SC-01/in-bloom; SC-02 (both states); SC-03 (all nine states); SC-05 to SC-10 (all states); the `CollectionCarousel` (§6.26) on SC-07 and SC-04.
**Anatomy.** A `role="dialog"` `aria-modal="true"` panel, `--radius-lg`, `max-width: 30rem`, anchored to the bottom of the viewport with `padding-bottom: env(safe-area-inset-bottom)`, over a scrim.
**Variants.** `sheet` (SC-02, SC-05 to SC-10 and the two plot sheets) · `settings` (SC-03) · `collection` (the carousel).
**Material.** A sheet is paper: `--color-surface-raised`, a 3 px wood edge in `--color-field-wood` along its top, and a short twine pull in place of a grab handle.
**States.** `default` · `loading` · `error` · `swapping` (a bar button pressed while a sheet is open: the content is replaced and the paper's height changes over 200 ms, with no close and reopen) · `dismissing` (the 200 ms exit).
**Behaviour.** Opens with `--animate-sheet-up`; focus moves to the sheet's title (`tabindex="-1"`); `Escape` closes it; the scrim closes it; on close, focus returns to the element that opened it; `overflow-y: auto` on the body so a 320 × 640 viewport can scroll the sheet. The sheet stops below the `PurseBar` (§6.29), which stays above the scrim, and above the `ActionBar` (§6.9), whose button for the open sheet is marked `aria-current`.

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
  <button class="btn btn--ghost">Rotate link</button>
  <button class="btn btn--ghost">Revoke link</button>
</div>
```
**Variants.** `default` (the link is masked) · `rotating` (the Rotate action is disabled and shows a spinner; the row dims) · `rotated` (the **new** link is shown in full, **once**, with a Copy action and, when it replaced one, the warning that the old link no longer works) · `no-copy` (this device holds no copy of the link: no masked link, the hint **"A new link replaces any earlier one."** and one action, **"Make a new link"**, which runs the rotation).
**States.** `default` · `rotating` · `rotated` · `confirm-revoke` (Revoke asks once, §10). A copy is confirmed by the `Toast` (§6.22), and the button's label does not change.
**The link is masked by default and shown in full exactly once.** FRD FR-050b requires the link to be shown in full only when it is made, and FRD FR-053 requires the server to return it exactly once. **Copy link** still works later, because this device keeps its own copy (FRD FR-050a). The masked form shows **"…/g/••••••••••••"** — the length, so she can tell a link from a link, and not the secret.
**The hint says what the link grants and nothing more.** "Anyone with this link can see the garden." It does not say "and nothing else", it does not mention habits, and it does not warn. The warning on the **rotated** row is different and factual: **"The old link no longer works."** — one sentence, no apology.
**Accessibility.** The Copy action's accessible name is "Copy the view link"; on the rotated row it is "Copy the new view link". The Rotate action's is "Rotate the view link"; on `no-copy` the action's is "Make a new view link".

### 6.15 `ExportPanel`

**Purpose.** The export section of the settings sheet — what is written, where, and how to get it back.
**Used by.** SC-03/default (collapsed summary), SC-03/export-info (expanded).
**Anatomy.** A summary line — **"Last export 19 December · 128 plants, 412 check-ins"** — and a disclosure that expands into the full explanation, with the row count of each of the seven exported tables (FRD FR-061).
**Variants.** `summary` · `expanded`.
**States.** `default` · `loading` (the counts are in flight) · `error` (the last export date is unknown).
**The expanded copy says what the export does *not* contain.** FRD SC-03/export-info requires it. **"The export never contains your passphrase, your tokens, your notification address, or the favour list."** That is a security statement about a *positive* thing — the export is complete — and it is the honest framing. It is not phrased as a warning and it does not mention loss.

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
- **the same name planks**, without the drops (e.g. "Purple foxglove");
- **no purse, no bar, no bubble, no plot sign**, **no watered soil** and **no door** — the house's door is drawn, not a button;
- **no tap targets** — the plots are `<div>`s, because the partner writes nothing to the garden (FRD FR-084);
- **no liters, no balance, no count, no habit name** anywhere (FRD FR-077, FR-085, NFR-011);
- **both figures**: he sits on the porch and she walks the path, following his scroll the same way she follows hers;
- **the roofs in their colours and the `VaseOnTable`** (§6.42), which are the two things she does in the game that he can see besides the plants.

**Variants.** `loading` · `populated` · `empty`.
**States.** `default` · `error` · `offline`.

**What makes it not a dashboard.** **The partner's page has fewer words than the owner's, not more.** The owner's page shows a season word, the plants' names and liters, a purse, a bar and his lines. The partner's shows a season word, the plants' names and the flowers. A dashboard has more data on the second user's screen than the first's; this has less, on purpose.

**The season and the band.** FRD FR-088 requires the partner's season to be the same as the owner's; the projection carries it, so the season sign is identical. The lighting band follows *his* clock, because the light is the viewer's evening.

**The empty state is the owner's empty state.** FRD FR-111 requires the partner's empty garden to render exactly as the owner would see it.

**Accessibility.** The plots are `role="img"` with `aria-label` naming the plant only: **"Purple foxglove, in bloom."** The page's tab order is: the collection note, the install card, the notification line, and nothing else. He is here to look.

### 6.18 `SettingRow`

**Purpose.** One row in the settings sheet.
**Used by.** SC-03/default, SC-03/setup, SC-03/export-info.
**Anatomy.** A `.setting-row` with a two-line label on the left and a control on the right.
**Variants.** `toggle` (a switch, for the audio toggle) · `choice` (three options, for Lighting) · `select` (the timezone, at setup) · `readout` (the export's last date, the KDF identifier).
**States.** `default` · `focus-visible` · `disabled` · `loading`.
**The audio toggle defaults to off.** FRD FR-070 requires audio to be muted by default with a persistent toggle. The row's label reads **"Sound"** and its hint reads **"Off by default. Turn it on for the sounds of the garden."** — the hint says what she gets, not what it is.
**The Lighting row.** Label **"Lighting"**, three options: **"Follow the clock"** (the default), **"Always day"** and **"Always night"**, stored in `localStorage` like the other owner preferences (FRD FR-069). The choice takes effect on the next page load, like the clock itself (§3.2).

### 6.19 `SpeechBubble`

**Purpose.** What he says: one short fixed line over his figure on the porch, and the same voice in his sheet (FRD R-25, R-36).
**Used by.** SC-01/empty and SC-01/populated (his line of the day, or the guide's current line); SC-02/default (his answer to the habit she just told); SC-10/default (his current line, repeated).
**Anatomy.** A `<div class="bubble">` on `--color-surface-raised` with a `--color-border-default` one-art-pixel outline and a small tail towards him, holding one line of real text in `--text-sm`, weight 600, `--color-text-primary`. On the yard it sits above his head and is part of his button (§6.24). In SC-02 it is a row: his face from `partner-avatar.png` at 2× and the line beside it.

**Variants.** `greeting` (the day's line) · `guide` (the guide's line, with the `GuideArrow` (§6.36) on what it means) · `answer` (SC-02: his answer to a habit) · `tip` (a one-line copy of the bubble pinned under the `PurseBar` while he is scrolled out of view).

**States.** `default` · `speaking` (the 260 ms pop when the line changes, §8.2) · `lit` (the night band: the bubble stacks above the tint).

**Eight words or fewer, from one table.** Every line is in §7.5. The build counts the words of every line marked as his and fails on a ninth, and the NFR-010 gate reads them like any other string (FRD FR-121).

**He has no mood.** The bubble's shape, colour and size are the same for every line. There is no sad bubble, no exclamation bubble and no line about what she did not do (FRD FR-122). The line is chosen once when the garden loads for a day and does not change on a timer (FRD FR-120).

**It replaces the evening panel.** The earlier loop showed what grew today in a sheet after an evening hour. That panel and its hour are gone: the garden itself shows what grew, and he is where the warmth sits.

**Accessibility.** On the yard the bubble is `aria-hidden="true"` and his button's accessible name carries the line: **"Him: Morning. Coffee is on. Tell him about your day."** In SC-02 the answer is a `role="status"` region, announced once when it changes.

### 6.20 `StateBanner`

**Purpose.** The one-line message strip for every non-fatal condition.
**Used by.** SC-01/offline, SC-01/error, SC-01/write-failed, SC-02/write-failed, SC-03/setup-error, SC-03/link-rotated, SC-04/error, SC-04/invalid-token.
**Anatomy.** A paper note pinned at the top of the screen, over the yard: a leading glyph, a message, and an optional trailing action, on paper with a pin.
**Variants.** `info` · `quiet` · `alert`.
**States.** `default` · `dismissing` · `hidden`.

| Variant | Glyph | Background | Text | Used by |
|---|---|---|---|---|
| `info` | a small leaf | `--color-brand-subtle` | `--color-brand-text` | A plain fact: the old link no longer works |
| `quiet` | a small cloud | `--color-surface-sunken` | `--color-text-secondary` | Offline; the notification line |
| `alert` | a small open hand | `--color-alert-subtle` | `--color-alert` | Write failed; setup error; recovery failed; the partner's invalid link |

**The copy is the whole point of this component, and it is the NFR-010 gate.** FRD FR-026 requires the write-failed message to name the cause, offer one "Try again" action, and contain no apology, no scolding, and no failure framing. The specified copy for every banner in the product is:

| Screen / state | The exact copy |
|---|---|
| SC-01/write-failed | **"The garden couldn't be updated just now."** + **"Try again"** |
| SC-01/offline | **"You're offline. The garden can't be updated right now."** |
| SC-01/error | **"Something went wrong loading the garden."** + **"Try again"** |
| SC-02/write-failed | **"The garden couldn't be updated just now."** + **"Try again"**, inside the sheet |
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
**Used by.** SC-01/loading, SC-04/loading; a sheet whose list has not arrived (the favours of SC-09).
**Anatomy.** Flat blocks in the shape of the content that will arrive, in `--color-surface-sunken` on `--color-surface-page`; on the yard, untextured soil patches on the season's lawn.
**Variants.** `garden` (soil-patch shapes in the plots' places, no plants, no planks, and three blank chips in the purse) · `sheet` (the sheet's rows) · `banner` (one strip).
**States.** `default` only. A skeleton is never interactive and never focusable.
**It reserves the exact final space.** A skeleton that does not reserve the layout's space causes a shift when the content lands, and on SC-01 that shift would move the plants she just tapped.
**There is no text in a skeleton, ever.** A skeleton containing greyed-out words is a loading state that has to be read twice.

### 6.22 `Toast`

**Purpose.** One line of words saying what her last action did, or why it could not.
**Used by.** SC-01, SC-02 and SC-05 to SC-09, after every game action; SC-03/default and SC-03/link-rotated, after "Copy link".
**Anatomy.** A small pill anchored above the `ActionBar` (§6.9), or to the bottom of an open sheet, above the safe-area inset: one sentence in `--text-sm` on `--color-surface-raised`, with `--radius-full`, and `--shadow-md` so it floats clear of the content.

**Variants.** `done` ("French marigold planted.") · `cannot` (a tap that can do nothing: "The soil is still wet. More tomorrow.") · `copied` ("Link copied") · `hidden` (not rendered).

**States.** `default` · `dismissing` (the 150 ms fade-out).

**Behaviour.** It appears with the action and disappears on its own after **2 000 ms**, or **3 200 ms** for a line longer than forty characters. A new toast replaces the one showing; they never stack and never queue. It never carries an action and never needs acknowledging.

**It is the words for what the motion showed.** FRD R-37 asks that every action be answered at once on the thing she touched; the toast is the same answer in a sentence, for a reader who did not see the motion, could not, or has it switched off. Under reduced motion it is, with the changed thing itself, the whole feedback.

**A `cannot` line states a fact and the way on.** "The can is empty. Tell him about your day to fill it." It is the same pill in the same colours as a `done` line: not the alert tone, no icon, no shake. A tap that can do nothing is not a mistake.

**It never carries a habit name, a total, or a comparison.** It may carry what one action paid ("1 heart for you"), because that is the action's own fact (FRD R-31).

**Accessibility.** The toast is `role="status"`, so it is announced once, politely, without stealing focus. It is `aria-live="polite"` by the role's own definition, and it is **not** `aria-live="assertive"` — nothing a toast says is an emergency.

---

### 6.23 `OwnerFigure`

**Purpose.** Her own figure in the yard: the player, who walks the path and waters what she tends.
**Used by.** SC-01 in every state but `loading`; SC-04 in every state but `loading` and `invalid-token`.
**Anatomy.** A `<div class="figure figure--owner" aria-hidden="true">` showing one 16 × 32 art px frame of `owner-avatar.png` (21 frames: idle, blink, walk down, walk up, walk sideways, watering, and four coming frames) or, in the night band, `owner-avatar-lantern.png` (21 frames, the same moves with a hand lantern, and the night coming frames). Long brown hair that falls past the shoulders, a raspberry sweater, dark trousers and boots, outlined in darker shades of her own colours. Her face is clear — no beard and no dark pixels along the jaw: her hair falls in strands outside the face, and her mouth is a small rose mark.

**Variants.** `day` (the morning, day and golden bands) · `lantern` (the night band: she carries a lit lantern, and the glow layer lights a small pool around her).

**States.** `idle` (standing on the path, blinking now and then) · `walking` (a four-frame walk cycle at `--duration-step` per frame, moving in whole art pixels) · `coming` (walking while off screen: see below) · `watering` (a watering-can pose held for `--duration-water`) · `placed` (reduced motion: she appears at her destination without walking).

**She follows the scroll, never in real time.** While the yard is scrolling she stands still. When scrolling stops she walks along the path to the row nearest the middle of the viewport, at a fixed walking pace, so a long scroll is a short stroll. **When she waters a plant**, the plot answers at once (§6.2, FR-021) and the figure walks to that plot and pours; the write does not wait for her, and her walk is never a loading indicator. For "Water all" she pours where she stands.

**When she is off screen, the yard shows she is coming.** If a walk starts with her above or below the viewport — a long scroll, or a tap on a plot she is far from — a small `.figure__coming` element is pinned near the viewport's top or bottom edge — inset 4 art px from it, plus the safe-area inset, so it never touches the screen's frame — on the path, on the side she is walking in from. It lies above the tint, on the path's own line. It shows a round paper bubble (`--color-sand-50` paper, a `--color-wood-700` rim) with her face in it — her hair, eyes, cheeks and rose mouth — and a short tail pointing at the edge she is coming from, plus two brown footprint dots (`--color-wood-700`) in the sand between the bubble and the middle of the screen, alternating in time with her walk cycle. It disappears the moment any of her is on screen, and when she arrives. It is drawn from her own sheet, so it is unmistakably her face; it is not an arrow, a counter or a glow, and it carries no text. Under reduced motion she is `placed`, so she is never off screen walking and the indicator never shows.

**At night the bubble carries her lantern.** In the night band the frames come from her lantern sheet: the paper is `--color-lantern-100`, warm as if lamplit; her lit hand lantern sits in the bubble's lower right beside her face; and the footprints are `--color-lantern-300` so they read on the dark path. The bubble lives outside the yard's tint layer, so it is never darkened, and her lantern lights the bubble the way a lamp lights the yard: the same core, halo and downward pool (§6.27), centred on the lantern in the bubble, on a screen-blended element laid over it. No filter touches the sprite (NFR-012).

**She never reacts to performance.** The figure has no happy, sad, tired, proud or waiting pose. She looks the same on a full day and on an empty one, after a week away and after a week of every habit. Her only poses are walking and watering. She carries no data, she is not in the projection (FRD FR-090), and nothing about her changes with a habit's state.

**On SC-04 she walks his scroll.** The partner's page shows the same figure following the partner's own scroll. She never walks to a plot there, because nothing on his page is tapped.

**Accessibility.** `aria-hidden="true"`: she is scenery, and everything she might say is already in the plots' accessible names. Under `prefers-reduced-motion` she is `placed`.

### 6.24 `PartnerFigure`

**Purpose.** His figure, sitting on the porch: the person she tells her habits to, and the person the garden is shown to.
**Used by.** SC-01 in every state but `loading`; SC-04 in every state but `loading` and `invalid-token`.
**Anatomy.** On SC-01, a `<button class="figure figure--partner">` on the porch bench; on SC-04, the same element as a `<div aria-hidden="true">`. It shows one 16 × 32 art px frame of `partner-avatar.png` (5 frames: seated, blink, two frames of lifting a mug, sip). Wine-red hair, a short trimmed beard, a green shirt and a mug. On SC-01 his `SpeechBubble` (§6.19) sits over his head and is part of the button, whose hit area is at least 44 × 44 CSS px.

**Variants.** `day` · `night` (the porch lamp is lit beside him and the glow layer lights the bench) · `scenery` (SC-04: not a button, no bubble).

**States.** `idle` (seated, blinking now and then) · `sip` (he lifts the mug and drinks, now and then) · `hover` · `pressed` · `focus-visible` · `has-gift` (the guide's two moments when a tap on him gives her something: his line says so, and the `GuideArrow` (§6.36) points at him) · `still` (reduced motion: the seated frame only).

**A tap opens SC-02.** He is where she tells her day (FRD R-23). In the guide's two gift moments the same tap gives the gift instead — sixteen coins at the start, a seed after her first bloom — and the coins or the seed fly from him to where they are kept (§6.11).

**He speaks, and he is otherwise always the same.** He has one fixed line over his head (§6.19) and one answer to each habit she tells. His figure does not wave when she tells him something, does not look away when she does not, and has no pose for a good or a bad week. He is not in the projection (FRD FR-090).

**Why the porch.** The owner's sketch put a notice board on the left of the house; the owner then asked for a porch there instead, with the partner on it. The porch also carries his table, with the `VaseOnTable` (§6.42), and on his own page the `CollectionNote` (§6.25).

**Accessibility.** On SC-01 his accessible name is his line and what the tap does: **"Him: Morning. Coffee is on. Tell him about your day."** On SC-04 he is `aria-hidden="true"`. His idle animation is the slowest loop in the product (a blink every few seconds, a sip far less often) and stops entirely under `prefers-reduced-motion`.

### 6.25 `CollectionNote`

**Purpose.** The one small paper note pinned to the porch railing on his page that opens the collection.
**Used by.** SC-04/populated, SC-04/install-prompt, SC-04/push-denied, SC-04/error.
**Anatomy.** A `<button class="collection-note">` drawn as `collection-note.png` (32 × 32 art px: a paper slip, a pin and a short length of twine), with the words **"View collection"** in real text in `--color-sign-ink`, `--text-xs`, weight 700, and a 44 × 44 CSS px minimum hit area.

**Variants.** `collection` ("View collection") · `hidden` (while loading, and until something has bloomed: there is nothing to collect yet, and no note promises a collection that is not there).

**States.** `default` · `hover` · `pressed` (the paper lifts one art pixel) · `focus-visible` · `lit` (the night band: the note stacks above the tint).

**On her page the collection is in her bag.** The note used to hang on both pages. Since the economy revision her page has a Bag, and the flowers she has grown are its last part, behind "Look through them" (§7.6). His page has no bag and no bar, so the note stays there as its one button in the scene.

**It carries no count.** "View collection", never "View collection (14)" or "14 found". A count on the note would be a lifetime total (FRD R-04).

**Accessibility.** The button's accessible name is its text. It opens the carousel in a `Sheet` (§6.12) and focus moves to the sheet's title.

### 6.26 `CollectionCarousel`

**Purpose.** The collection: one card for each kind of plant that has bloomed.
**Used by.** SC-07/default (opened from the bag's "Look through them"); SC-04/populated (opened from the `CollectionNote`, §6.25).
**Anatomy.** A `Sheet` (§6.12) holding a horizontal list with native `scroll-snap-type: x mandatory`, one `.carousel__card` per kind found:
```
┌──────────────────────────┐
│        [ bloom ]         │  the kind's bloom sprite at 4×
│     Purple foxglove      │  --text-lg, 600
└──────────────────────────┘
```
**Variants.** `owner` (SC-07) · `partner` (SC-04). The two show the same cards: a bloom and a name.

**States.** `default` · `focus-visible` (the close button) · `empty` (SC-07 only: one line, "Every flower that blooms is kept here."; on SC-04 the note is hidden until something has bloomed).

**A flower counts as found once it has bloomed.** A kind joins the collection when a plant of it first reaches `bloom`, on both pages (FRD FR-087), and it stays when that plant is gathered. The collection never shrinks (FRD R-04), so a card never disappears.

**A card carries no habit and no number.** In the earlier loop a card named the habit its plant stood for and showed that habit's week. No plant stands for a habit now (FRD R-07), so the card is the flower and its name, the same for her and for him.

**Fixed order, nothing missing.** Cards follow the shop's family order, then each family's order of kinds (FRD R-08), then the crafted plants in recipe order. A new kind takes its place in that order; nothing marks it "new". There is **no counter, no empty silhouette of a kind she has not found, and no per-card count** of how many she has grown. A silhouette is a gap drawn as a shape, and a "12 of 33" over the carousel is a completion meter (§10). Her goals say in words what is still to bloom (§6.35), in the place she goes to ask.

**Swiping.** Native scroll-snap, so a swipe, a trackpad, the arrow keys and a screen reader's swipe all work without script; each card is at least the sheet's width less a peek of the next card, so the reader can see there is more.

**Accessibility.** The list is `role="list"` with `aria-label="Collection"`; each card is a `role="listitem"` named by the plant alone: **"Purple foxglove."**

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
**Anatomy.** A `Dev menu` button fixed to the bottom right corner opens a small panel, at most half the screen high, with four parts. **Pretend garden** is a switch, `Use pretend garden`: on, the app draws a second garden that starts as bare soil and lives in this page's memory. Its buttons (`− 1 day` · `+ 1 day` · `+ 7 days` · `Tap every bed` · `Back to today` · `Clear`) move its date, tell its habits, and empty it, and a line shows its date. Off, or after a reload, the saved garden is back untouched. **Light band** is a row of pills (`as loaded` · `morning` · `day` · `golden` · `night`): a choice rewrites `data-band` and `data-theme` on `<html>`, and `as loaded` hands the page back to the app. **Season** is a row of pills (`as loaded` · `spring` · `summer` · `autumn` · `winter`) that rewrites `data-season` on the canvas, which changes the lawn and the path and nothing else. **Plant stages** shows every family and variety at `seedling`, `sprout`, `bud` and `bloom`, drawn from the shared definitions and the same sprite sheets as the yard.
**Variants.** `closed` · `open`.
**States.** `default` · `focus-visible` · `selected` (the current band or season, in `--color-brand`).
**It is not a setting.** The owner's own override is the Lighting row in Settings (§6.18), stored in `localStorage`; the picker only rewrites what the `LightingLayer` (§6.27) reads. The picker stores nothing, sends nothing and resets on reload. It never moves the date of the saved garden, fills it or clears it: those are for the pretend garden alone, whose store is given a stand-in for the network (D16). While the pretend garden is on, the button reads `Dev menu: pretend garden`, so it is never taken for the real one.
**Gated at build time.** The component is behind `VITE_IS_DEV`, which the committed `.env.staging` and `.env.development` files set to `true` and `.env.production` sets to `false`, so a production build tree-shakes it out; `scripts/check-prod-bundle.sh` checks the production bundle for its class name.
**Accessibility.** The pretend garden's part is a `group` named by its heading; the switch is a checkbox and the date line a `status`, so a move is announced. The band and season rows are each a `radiogroup` with a visible label; each pill is a `radio` at least 44 CSS px tall and wide. The button carries `aria-expanded`. The panel names plants, never habits (NFR-011).

### 6.29 `PurseBar`

**Purpose.** What she has now: liters of water, coins and hearts.
**Used by.** SC-01 in every state but `loading`; it stays visible above every sheet, so a price is always read against the purse.
**Anatomy.** A strip fixed to the top of the viewport, below the safe-area inset, on `--color-surface-raised` with a `--color-border-subtle` hairline beneath. Three chips, each a 16 × 16 art px icon from `purse-icons.png` at 2× and a number in `--text-md`, weight 700, tabular figures: a **drop**, a **coin**, a **heart**. Under the strip, when he is out of view, the `SpeechBubble` (§6.19) `tip`.

**Variants.** `default` · `sheet` (above an open sheet: the same strip, above the scrim).

**States.** `default` · `arrived` (a chip pops once when a reward lands on it, §8.2) · `short` (for 1 200 ms after she taps something she cannot pay for, the chip that is short shows its number in `--color-alert`; no shake) · `offline` (unchanged: the numbers are the last known).

**Three shapes, not three colours.** The drop, the coin and the heart differ by silhouette, and each chip has a text name for assistive technology, so no currency is told apart by colour (§9.5).

**It shows a balance and nothing else.** No "+5" left standing, no total earned, no daily goal, no bar towards a price. A number goes up as each sprite of its `RewardFlight` (§6.11) lands, and goes down in one step when she spends. FRD R-31's seventh rule is that the purse shows what she has now.

**Accessibility.** The strip is a `role="group"` named "Purse". Each chip is a polite live region named with its value and unit: **"3 liters of water"**, **"25 coins"**, **"7 hearts"**. A change is announced once.

### 6.30 `ShopRow`

**Purpose.** One thing for sale: a seed, the next plot, or the paint.
**Used by.** SC-05/default; the "From the shop" part of SC-01/planting.
**Anatomy.** A row on paper: a 44 × 44 CSS px well with the kind's bloom frame at 2×; its name in `--text-base`, weight 600; a line in `--text-xs`: its `WaterMarks` (§6.5) in the `need` variant and what its bloom pays ("4 liters · 2 hearts"), and "× 1 in the bag" when she has one; and the price as the row's one action, a button with the coin icon and the number.

**Variants.** `seed` · `plot` ("A new plot", the next price) · `paint` ("Paint for the roofs", opens SC-05/paint) · `plant-now` (SC-01/planting: the action buys and plants in one tap, and reads "Plant" with the coin icon and the price).

**States.** `default` · `cannot-pay` (the action is disabled and the row stays in place and readable: FRD FR-131 forbids hiding it) · `pending` · `new` (a kind she has not grown carries the word "New" in `--text-2xs`, `--color-brand-text`) · `for-him` (the `ForHimMark`, §6.33; these rows come first).

**"New" is a word, not an effect.** It marks a kind she has not grown yet so she can find it. It has no shimmer, no badge shape and no sound, and it goes when the kind has bloomed. Every kind in the shop was always going to be there in a fixed order (FRD R-08); nothing is rare.

**No offers.** No discount, no "today only", no bundle, no crossed-out price (FRD FR-134). A price is the same every day.

**Accessibility.** The action's accessible name carries the thing and the price: **"Buy a French marigold seed, 6 coins"**. A disabled action keeps its name and adds **"Not enough coins yet."** through `aria-describedby`.

### 6.31 `PlotSign`

**Purpose.** The next plot she can open: a small painted sign standing in the lawn where the plot will be, with its price.
**Used by.** SC-01/empty, SC-01/populated (while a plot is left to open).
**Anatomy.** A `<button class="plot-sign">` in the next plot's place: a stake and board from `plot-sign.png` (24 × 24 art px) in `--color-sign-plank`, with the coin icon and the price in real text in `--color-sign-ink`, `max(11px, 4 art px)`, weight 700. Its hit area is the whole 40 × 32 art px plot frame.

**Variants.** `can-pay` (the board is the season's leaf green, from the scene tokens) · `cannot-pay` (plain wood).

**States.** `default` · `hover` · `pressed` · `focus-visible` · `pending` · `lit` (the night band) · `hidden` (all twelve plots are open).

**Only one sign.** Plots open in number order (FRD R-16), so one sign stands at a time and the plots beyond it are plain lawn. There is no row of locked plots, no padlock and no count of how many are left.

**A tap opens the plot when she can pay, and says the price when she cannot.** "The next plot costs 15 coins." in the `Toast` (§6.22). The sign is never disabled-looking: wood is just wood.

**Accessibility.** **"Open a new plot, 15 coins."** The sign follows the last open plot in the tab order.

### 6.32 `SeedPicker`

**Purpose.** The sheet that opens on an empty plot: what to plant there.
**Used by.** SC-01/planting.
**Anatomy.** A `Sheet` (§6.12) titled "Plant a seed". First **her seeds**, a list of rows like the `ShopRow` (§6.30) with a "Plant" action in place of a price. Then **"From the shop"**: the seeds on sale that are not in her bag, as `ShopRow`s in the `plant-now` variant. A kind he has asked for carries the `ForHimMark` (§6.33) and comes first in both parts.

**Variants.** `has-seeds` · `shop-only` (no seed in the bag: one line, "No seeds in the bag. The shop has some, planted right away.") · `nothing` (no seed and no coins for one: "No seeds in the bag, and the next one costs a few more coins. Tell him about your day to earn some." with one **"Tell him"** action that opens SC-02).

**States.** `default` · `pending` · `focus-visible`.

**Planting closes the sheet.** The seedling is in the soil before the sheet has finished closing (FRD FR-021). Nothing else in the sheet needs a second look.

**The `nothing` variant is the product's dead-end check.** A new player with an empty bag and too few coins must always be shown the way to coins, in words, with a button. It never says what she lacks as a failing.

**Accessibility.** Focus moves to the sheet's title. Each action names the kind: **"Plant a French marigold"**, **"Buy and plant a French marigold, 6 coins"**.

### 6.33 `ForHimMark`

**Purpose.** A small mark on a seed or flower he has asked for in his bouquet, so she does not use it up by accident.
**Used by.** SC-05/default, SC-01/planting, SC-06/default, SC-06/picked, SC-07/default, and the gather sheet of SC-01/in-bloom.
**Anatomy.** A 7 × 7 art px ribbon bow from `purse-icons.png` at the corner of the item's well, with the words **"for him"** in `--text-2xs`, `--color-text-secondary`, beside the name where there is room.

**Variants.** `seed` · `flower` · `kept` (her only one of a wished flower: a recipe row will not pick it, and reads "kept for him").

**States.** `default` only. It is never a button.

**It is a ribbon, not a heart and not a star.** Hearts are a currency here and a star reads as a rating. The ribbon is the bouquet's own tie. **[INFERENCE]**

**It appears only while he has a wish.** Giving the bouquet removes every mark. His next wish, the following day, marks three other kinds.

**Accessibility.** The mark is `aria-hidden="true"`; the item's accessible name ends **"For his bouquet."** so the mark is never colour- or shape-only.

### 6.34 `RecipeRow`

**Purpose.** A recipe she has found: what it makes and the two kinds it takes.
**Used by.** SC-06/empty, SC-06/default, SC-06/picked.
**Anatomy.** A `<button>` row: the crafted plant's bloom at 2×, its name, and the two families it takes ("Marigold + bluebell"), with a trailing line that says where she stands: **"Tap to pick its flowers."**, **"Needs a bluebell."**, or **"French marigold kept for him."**

**Variants.** `ready` (she has a flower of each kind to spare) · `needs` (one or both are not in the bag; the row is not a button) · `kept` (her only flower of a kind is one he asked for).

**States.** `default` · `hover` · `pressed` · `focus-visible`.

**A tap fills the bench, it does not craft.** The two flowers go into the `CraftBench` (§6.10) wells and the confirm step follows as for any pick.

**Only found recipes are listed.** There is no row for a recipe she has not found, no silhouette and no "3 of 12" (§10).

**Accessibility.** **"Lantern bell. Marigold and bluebell. Tap to pick its flowers."**

### 6.35 `GoalRow`

**Purpose.** One of the sixteen goals: what it is, what it pays, and how far along she is.
**Used by.** SC-08/default, SC-08/bouquet-ready.
**Anatomy.** A row on paper: the goal's name in `--text-base`, weight 600; what it asks in `--text-sm`; on the right, the heart icon and its hearts. Under an unfound goal, one line of progress in `--text-xs`, in words: **"2 of 3. Still to bloom: Signet marigold."**

**Variants.** `open` · `found` (a small tick in `--color-brand-text` in place of the progress line, and the hearts in `--color-text-tertiary`: they have been paid).

**States.** `default` only. A goal is not a button.

**Progress is words, never a bar.** "2 of 3" and what is left, by name. No bar, no ring, no percentage (§10). A goal has no date, no "new", no time taken and no order she must follow (FRD FR-152).

**Open goals first, in their fixed order; found ones below.** A found goal never leaves the list and never loses its tick (FRD R-32). The sheet opens with one line: **"No deadlines. Nothing here can be lost."**

**No fanfare at a goal.** When a goal is met its hearts fly to the purse like any others (§6.11) and the `Toast` says "First flower: 3 hearts." There is no badge art, no full-screen moment and no sound of its own.

**Accessibility.** **"First flower. Grow any plant all the way to bloom. 3 hearts. Found."**

### 6.36 `GuideArrow`

**Purpose.** A small gold arrow that shows what his current line means while he guides her first days (FRD R-36).
**Used by.** SC-01/empty, SC-01/populated, while the guide runs.
**Anatomy.** An 11 × 11 art px sprite from `guide-arrow.png`, `aria-hidden="true"`, placed above the thing he means — a plot, the `PlotSign` (§6.31), himself, or a button of the `ActionBar` (§6.9) — pointing at it.

**Variants.** `down` (above a plot or a bar button) · `left` (beside him).

**States.** `bobbing` (five slow bobs of 3 art px when it appears, then still, §8.2) · `still` (reduced motion, and after the five bobs) · `hidden` (no lesson is due, or she skipped his tips).

**It points; it never blocks.** No scrim, no spotlight cut-out, no dimmed controls and no "tap here to continue". Every control works while the arrow is showing (FRD FR-172). Doing the thing in any way removes the arrow.

**One arrow at a time, and it stops moving.** A pointer that bobs for ever is a nag. Five bobs is under three seconds; after that it stands still until she acts or the lesson passes.

**Accessibility.** The arrow is decoration. The same instruction is his line, which his button's accessible name carries (§6.19), and SC-10 repeats it.

### 6.37 `BouquetCard`

**Purpose.** His wish: the three flowers he would like, where each stands, and the way to give them.
**Used by.** SC-08/default, SC-08/bouquet-ready.
**Anatomy.** A card at the top of the Goals sheet, titled **"A bouquet for him"**: three wells with the three blooms at 2×, each with its name and one line saying where it stands — **"In your bag."**, **"In bloom. Gather it."**, **"Growing. 2 liters to go."**, **"A seed in your bag."**, **"In the shop."**, **"Craft it: marigold + bluebell."** — and one action, **"Give it to him"**, with the heart icon and its hearts.

**Variants.** `waiting` (the action is disabled) · `ready` (all three are in the bag; the action is enabled) · `none` (he has not asked yet, or she gave one today: the card is not rendered).

**States.** `default` · `pending` · `focus-visible`.

**No deadline, and it says so by having none.** No date, no "expires", no timer and no line that changes with the days. A wish she never fills stays exactly as it is (FRD FR-159).

**Accessibility.** The card is a `role="group"` named "A bouquet for him". Each well's accessible name is the flower and where it stands. The action: **"Give it to him, 4 hearts"**.

### 6.38 `FavourCard`

**Purpose.** One favour hearts can buy from him, and the step that confirms it.
**Used by.** SC-09/default, SC-09/confirm, SC-09/sent.
**Anatomy.** A row on paper: the favour's title in `--text-base`, weight 600, and its price as the row's action, a button with the heart icon and the number. The titles and prices come from the server at run time (FRD R-33); **this document, the repository and the client bundle contain none of them.**

**Variants.** `offer` · `confirm` (the row expands in place: "This uses N of your M hearts. He gets a message, and it waits in your bag.", with **"Yes, spend"** and **"Not now"**) · `sent` (**"It's yours"**, then "What his phone shows" and the favour's line in a quoted box, then "Nothing about which habits or flowers paid for it.").

**States.** `default` · `cannot-pay` (the action is disabled; the row stays) · `pending`.

**The confirm step is one of two in the game.** The other is the craft bench's (§6.10); everything else is one tap (FRD R-23). This one spends the currency that buys something real and sends a message to another person's phone, so it asks once, in plain words, with the quieter action second.

**No art, no tiers.** Every favour is the same plain row. No picture, no "premium", no sorting by price, no lock on the ones she cannot pay for yet.

**Accessibility.** The action's accessible name is the favour's title and its price. The `sent` variant moves focus to its heading and is announced once.

### 6.39 `TicketRow`

**Purpose.** A favour she has picked, waiting in her bag until it has happened.
**Used by.** SC-07/default.
**Anatomy.** A row with a torn paper edge: the favour's title, the day she picked it in words ("picked on 20 December"), and one action.

**Variants.** `waiting` (the action is **"It happened"**) · `done` (the title in `--color-text-tertiary`, the line **"A good memory."**, and the action **"Undo"**).

**States.** `default` · `pending` · `focus-visible`.

**A ticket never expires and is never chased.** No "waiting for 12 days", no reminder, no colour change with age (FRD FR-156). The date is when she picked it, as a fact, and it is the only date in her sheets.

**"Undo" unmarks; it does not refund.** Hearts spent stay spent. The word is the same one the product uses nowhere else, because a habit is untold by tapping it again.

**Accessibility.** **"[the favour's title]. Picked on 20 December. It happened."** as the action's name.

### 6.40 `PaintSwatches`

**Purpose.** Choosing a roof colour.
**Used by.** SC-05/paint.
**Anatomy.** For each of the two parts — **"House roof"** and **"Porch and shed roofs"** — a row of six round swatches, 44 × 44 CSS px each, filled from the yard's own primitive ramps (clay, teal, dusk, lantern, grass, soil) with a `--color-border-default` ring, each labelled beneath in `--text-2xs`: Brick, Sea green, Night blue, Honey, Moss, Cocoa. Above them, the price and her coins in one line; below, **"Back to the shop"**.

**Variants.** `house` · `garden`.

**States.** `default` · `in-use` (the colour now on that part: a tick inside the swatch, disabled, named "in use") · `cannot-pay` (all swatches disabled; the price line says what paint costs) · `pending` · `focus-visible`.

**Every swatch has its name under it.** Six colours are never told apart by colour alone (§9.5), and the names are the ones the `Toast` uses: "House roof in honey."

**The roof changes at once and for both of them.** The roof sprite swaps to the colour's sheet (§11.2) on the tap; his page shows the same roofs on its next load.

**Accessibility.** Each swatch is a `<button>` named **"House roof, Honey, 60 coins"**; the one in use is **"House roof, Brick, in use"**.

### 6.41 `HelpCard`

**Purpose.** How the game works, in five lines, always one tap away.
**Used by.** SC-10/default.
**Anatomy.** A `Sheet` (§6.12) titled "How it works": his current line in a `SpeechBubble` (§6.19) while the guide has one; five rows, each an icon from `purse-icons.png`, a heading and one sentence; the line **"Nothing is lost while you are away."**; and, while the guide runs, a **"Skip his tips"** action.

**Variants.** `guided` · `plain` (the guide has ended or was skipped: no bubble, no skip action).

**States.** `default` only.

**Five rows, no pages.** There is no carousel of tutorial screens, no "next", no progress dots and no quiz. It is a card to glance at, not a lesson to finish (FRD R-36).

**Accessibility.** The five rows are a list; the icons are `aria-hidden="true"`.

### 6.42 `VaseOnTable`

**Purpose.** The last bouquet she gave him, standing on the porch table beside him.
**Used by.** SC-01/populated, SC-04/populated.
**Anatomy.** A 16 × 16 art px vase from `vase.png` on the porch table, with up to three flower heads drawn from the three kinds' own bloom frames, cropped to 5 × 5 art px of the flower itself and fanned over the vase, clear of the roof and the post. `aria-hidden="true"` on SC-01; on SC-04 it is a `role="img"`.

**Variants.** `empty` (no bouquet given yet: the table has his mug and no vase) · `filled` (three flowers).

**States.** `default` · `arriving` (the flowers settle into the vase when she gives the bouquet, §8.2) · `lit` (the night band).

**It is the one thing the game keeps of a bouquet.** The flowers are used up; the vase shows them until the next bouquet replaces them. It does not wilt, fade or count the days.

**Accessibility.** On SC-04: **"A bouquet on the table: French marigold, English bluebell, Lantern bell."** The projection carries the three kinds (FRD R-19) and nothing about when or why.

---

## 7. Screen specifications

### 7.0 The screen map

```
  SC-03/setup  (first run)
        └──(passphrase accepted, garden created)──► SC-01/empty

   SC-01 The garden  ──┬── tap him ────────────────► SC-02/default
      (route: /)       ├── tap a thirsty plant ────► SC-01/tapped
                       │        └──(write confirmed)──► SC-01/populated
                       │        └──(write failed)────► SC-01/write-failed ──► SC-01/populated
                       ├── tap an empty plot ──────► SC-01/planting
                       ├── tap a plant in bloom ───► SC-01/in-bloom
                       ├── tap the next plot's sign ► SC-01/tapped  (the plot opens)
                       ├── bar: Shop ──────────────► SC-05/default ──► SC-05/paint
                       ├── bar: Craft ─────────────► SC-06/default ──► SC-06/picked ──► SC-06/made
                       ├── bar: Bag ───────────────► SC-07/default
                       ├── bar: Goals ─────────────► SC-08/default
                       ├── bar: Favours ───────────► SC-09/default ──► SC-09/confirm ──► SC-09/sent
                       ├── tap "?" ────────────────► SC-10/default
                       └── tap the house door ─────► SC-03/default

   Any sheet           └── close ──────────────────► SC-01 (previous state)

   SC-03 Settings & about
                       ├── rotate the viewer link ─► SC-03/rotating ──► SC-03/link-rotated
                       └── on a new phone, no local token ─► SC-03/recovery ──► SC-01/populated

   SC-04 The partner's garden  (route: /g/:token)
                       ├── any state ──────────────► SC-04/populated  (one fetch on load)
                       └── tap the porch note ──────► the collection carousel, flowers only

   SC-01, SC-03  ──(no connection)────────► SC-01/offline
   SC-01, SC-04  ──(unexpected error)─────► SC-01/error, SC-04/error
```

**The collection is not a screen.** It is a sheet opened from the bag on her side and from the porch note on his, carrying no state of its own, so the FRD's ten screens and forty states stand unchanged.

**Every sheet is the same `Sheet` (§6.12).** It rises over the yard, which stays visible and dimmed behind it, with the `PurseBar` (§6.29) still readable above the scrim. One sheet is open at a time: a bar button pressed while a sheet is open swaps the content and resizes the paper in place (§8.2).

### 7.1 SC-01 — The garden (`/`)

**Layout intent.** The farmyard, full-bleed, in one vertical scroll, between two thin strips of chrome: the `PurseBar` (§6.29) at the top and the `ActionBar` (§6.9) at the bottom. The house sits at the top of the scroll with the season on its wall and Settings behind its door; the porch is on its left, with him on the bench, his line over his head and the vase on his table; the dog house is on its right. The plots run down both sides of the path in number order, and only the ones she has opened are soil. Her figure walks to wherever she stops scrolling. Nothing on the garden names a habit.

```
┌─────────────────────────────────────┐
│  💧 3      🪙 25      ♥ 7           │  ← PurseBar (§6.29)
│   ╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾╲               │
│  ╱  farmhouse  [spring] ╲  ← SeasonSign (§6.8); the door opens SC-03
│ (Morning. Coffee is on.)            │  ← SpeechBubble (§6.19)
│ ┌porch┐            ┌dog house┐      │  ← PartnerFigure (§6.24): tap him
│ │ ☺ ⚱ │            │   ⌂     │      │    VaseOnTable (§6.42)
│ └─────┘            └─────────┘      │
│   ▒▒▒ ¦ │░░░░│ ¦ ▒▒▒                │  ← Plot (§6.2) · path · Plot
│ [French   │░░│  [Plant here]        │    PlotCaption (§6.4), WaterMarks (§6.5)
│ marigold  │░☻│                      │  ← OwnerFigure (§6.23) on the path
│  ● ○ ]    │░░│   ⚑ 15               │  ← PlotSign (§6.31): the next plot
│          [ Water all ]         ? ♪  │
│  Shop   Craft   Bag   Goals  Favours│  ← ActionBar (§6.9)
└─────────────────────────────────────┘
```

**The state table.** Every row is an FRD §4.2 state.

| FRD state | Rendering |
|---|---|
| `SC-01/empty` | The house with its season sign, the porch with him on it, the dog house, her figure on the path, and **no soil anywhere**: the yard is lawn, with the `PlotSign` (§6.31) standing where the first plot will be. The `PurseBar` shows one liter and no coins. His `SpeechBubble` (§6.19) reads **"Come here. I have something for you."** and the `GuideArrow` (§6.36) points at him. **No empty-state shame** — no "no plants yet", no "0 of 12" — and every control works: the bar, the "?", the door. |
| `SC-01/loading` | The ground, the house and the season sign. The season counts from the garden's first day (FRD R-15), which the page does not know until the state lands, so the sign shows the season this device saw last and a blank board on a first visit (§12, FRD-CONFLICT-3). A `Skeleton` (§6.21) of the yard, **no plants, no planks, no figures, no purse numbers**. FRD FR-110 forbids partial data. |
| `SC-01/populated` | The `PurseBar`; **every open plot** as soil with its plant at its stage, its name and its `WaterMarks` (§6.5) on the plank, or tilled soil and "Plant here"; the next plot as a `PlotSign` while one is left; the plots beyond it as lawn; the roofs in their colours; the `VaseOnTable` (§6.42) when a bouquet has been given; both figures and his line; a **"Water all"** button above the bar when more than one plant can take a liter and she has water; the `ActionBar` (§6.9) with its "?" and sound buttons. The yard scrolls vertically and never horizontally. |
| `SC-01/tapped` | The result **immediately**, before any network round trip (FRD FR-021, FR-022). Watering: her figure walks to the plot and pours, the soil turns to watered soil, a drop fills in the `WaterMarks`, and the plant answers when the water lands (§8.3). A last liter opens the bloom and its hearts fly to the purse (`RewardFlight`, §6.11). A new plot: the sign is replaced by tilled soil and the coins leave the purse. A gathered plant: the plot is tilled soil and the flower flies to the Bag button. The plot's plank shows the pending dot until the write is confirmed. One `Toast` (§6.22) says what changed. |
| `SC-01/write-failed` | The affected thing is **as it was before the tap**: the drop empties, the soil dries, a new seedling is taken away, a bought seed leaves the bag, and the purse steps back to its earlier numbers in one step (FRD FR-025). Her figure, if still walking there, stops and stands; she does not react. A `StateBanner` (§6.20) variant `alert`: **"The garden couldn't be updated just now."** with **"Try again"**. |
| `SC-01/offline` | The yard still renders from the cached shell and the last known state. A `StateBanner` variant `quiet`: **"You're offline. The garden can't be updated right now."** Every control that writes is **disabled** — plots, the sign, "Water all", the twelve habits, his gift when he has one, and the actions inside the sheets — with `aria-disabled="true"` (FRD FR-124). The sheets still open and can be read. |
| `SC-01/error` | An inline `StateBanner` variant `alert`: **"Something went wrong loading the garden."** with **"Try again"**, which refetches. **The yard's last known content is retained** beneath the note (FRD FR-107). Per FRD FR-109, this is never rendered as an empty garden: a network failure must never look like a lost garden. |
| `SC-01/planting` | The `SeedPicker` (§6.32) over the yard: her seeds, each with its liters and a "Plant" action; then "From the shop", each seed bought and planted in one tap, disabled when she cannot pay. His bouquet flowers carry the `ForHimMark` (§6.33) and come first. With no seed and no coins for one, the line about earning coins and the **"Tell him"** action. |
| `SC-01/in-bloom` | A `Sheet` (§6.12) titled with the plant's name: its bloom at 4×; the line **"In full bloom. Leave it standing as long as you like, or gather it to make room for a new seed. The flower goes in your bag."**; when he has asked for it, **"He would love this one for his bouquet."**; and three actions: **"Gather"**, **"Gather and replant"** (with the seed's price when her bag has none, disabled when she cannot pay), and **"Leave it"**. |

**"Water all" is one button and one answer.** It waters every plant that can take a liter, nearest to blooming first when the can is short (FRD FR-008). Her figure does not walk to each: she pours where she stands and the drops go out to the plots together. The `Toast` says it once: **"5 plants watered. 2 are in bloom: 3 hearts for you."**

### 7.2 SC-02 — Tell him (the `Sheet` (§6.12) over SC-01)

**Layout intent.** One job: telling him what she did today. It opens from his figure. The twelve habits are a grid of `HabitButton`s (§6.6); his face and his answer sit above them.

```
┌─────────────────────────────────────┐
│            ~~~~ twine ~~~~          │
│  What did you do today?       [×]   │
│  Tap what you did, and tap again    │
│  to undo. …                         │
│                                     │
│  ☺  “Any good? No spoilers.”        │  ← SpeechBubble (§6.19), answer
│                                     │
│  [✓ Read      ] [  Exercise  ]      │  ← HabitButton (§6.6)
│  [  Hydrate   ] [✓ Cook      ]      │
│  [  House task] [  Paint     ]      │
│        …  three more rows  …        │
└─────────────────────────────────────┘
```

| FRD state | Rendering |
|---|---|
| `SC-02/default` | The title **"What did you do today?"**; one line, **"Tap what you did, and tap again to undo. Each one fills the can with 1 liter and earns 5 coins."**; his face and his line — **"Tell me everything."** until she tells one, then his answer to the last habit told; the twelve `HabitButton`s, each `told` or `untold` for **today**. A tap tells a habit: the button fills, a drop and five coins fly to the purse (`RewardFlight`, §6.11), and he answers. A tap on a told habit untells it and he says **"No problem, forgotten."** The sheet stays open; nothing in it is older than today, and there is no count and no "all done". |
| `SC-02/write-failed` | The habit is back in its state before the tap, the purse steps back, and the `StateBanner` (§6.20) of `SC-01/write-failed` shows inside the sheet: **"The garden couldn't be updated just now."** with **"Try again"**. **The sheet stays open** (FRD FR-114). |

**His answer never grades.** The lines are the same warmth for one habit or twelve, and he says nothing when she closes the sheet without telling any. There is no line for a habit she did not do (FRD FR-122).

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
│  garden.   [Copy] [Rotate] [Revoke] │
│                                     │
│  PREFERENCES                         │
│  Sound        Off by default.        │
│               Turn it on for the     │
│               sounds of the garden.[◐]│
│  Lighting   Follow the clock    [▾]  │
│                                     │
│  PASSPHRASE                          │
│  Argon2id, 64 MiB.                  │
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
| `SC-03/default` | The five sections, including the `LinkRow` (§6.14), the `ExportPanel` (§6.15) and the `SettingRow` (§6.18): **Passphrase** (the current passphrase's KDF identifier, and no action: changing it is a proposed addition in FRD §11 and not in the MVP, so the row does not offer it); **Sharing** (the viewer's capability link, masked, with "Copy link", "Rotate link" and "Revoke link"; on a device with no copy of the link, one "Make a new link" action and a line saying it replaces any earlier link); **Export** (the last date and the row counts); **Preferences** (the audio toggle and the lighting choice). The sound toggle here and the one above the `ActionBar` are the same setting. |
| `SC-03/setup` | The `PassphraseField` (§6.13); **the strength requirement stated in plain words**; **the statement that the passphrase is the only way back in**; the timezone selector, defaulting to the device's timezone. The "Create my garden" action is **disabled** until the passphrase meets the minimum. |
| `SC-03/passphrase-weak` | A plain message from the `PassphraseField` (§6.13) naming the specific shortfall: **"Use at least 12 characters, or a phrase of 20."** and, when the length is there but the classes are not, **"Use three of: lowercase, capitals, digits, a symbol."** The "Create my garden" action remains disabled. The field keeps its value. |
| `SC-03/setup-error` | An inline `StateBanner` variant `alert`: **"The garden couldn't be created just now."** with **"Try again"**. **The `PassphraseField` retains its value** (FRD FR-115). |
| `SC-03/recovery` | A `PassphraseField` (§6.13); the statement that **this passphrase is the only way back in**; the statement that **the garden's data is safe and only the access is not**. On success the owner enters SC-01. |
| `SC-03/recovery-failed` | The `PassphraseField` shows **"That passphrase doesn't match."** with no further detail — FRD FR-059 requires a generic message. The field retains its value. |
| `SC-03/rotating` | The `LinkRow` (§6.14)'s Rotate action in a **loading** state (a spinner in place of its label); **the link row dimmed**. FRD FR-116 requires the action to be disabled for the duration and re-enabled if the rotation does not go through. |
| `SC-03/link-rotated` | The `LinkRow` (§6.14) shows the **new** capability link, shown **once**, in full, with a "Copy link" action (which confirms with the `Toast`, §6.22) and, when it replaced one, the warning that the old link no longer works: **"The old link no longer works."** FRD FR-053 requires the new link to be returned exactly once, and FRD FR-050b requires the plaintext to be shown only here. |
| `SC-03/export-info` | The `ExportPanel` (§6.15) expanded: the row count of each exported table, the export's path, format, schedule, **and what the export does *not* contain** — the passphrase, the tokens and the favour list — plus the restore procedure: **"To restore, create the tables from the DDL in manifest.json, then load the CSVs."** FRD SC-03/export-info requires all four. |

**The passphrase statements, verbatim.** FRD FR-048 requires the setup and recovery screens to say plainly that the passphrase is the only way back in, that there is no email, no reset link and no recovery code, and that the garden's data is safe but its access is not. The copy is:

> **"Your passphrase is the only way back into this garden. There is no email, no reset link, and no recovery code. The garden's data stays safe; access to it does not."**

That sentence is the reason SC-03 exists in its own right. It is the least pleasant screen in the product and it is also the most honest one.

### 7.4 SC-04 — The partner's garden (`/g/:token`)

A notification opens the same screen at `/g/`, which uses the token stored on his phone (FRD R-20).

**Layout intent.** The same farmyard, in the same scroll: the same house and season sign, the same roofs, him on the porch with the vase on his table, her on the path, the same open plots — and **almost no words**. No purse, no bar, no bubble.

```
┌─────────────────────────────────────┐
│  🔔 Add this to your Home Screen to  │  ← NotificationPermissionCard (§6.16)
│     get notified when something      │
│     blooms.        [ Add to Home ]  │
│   ╱‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾╲               │
│  ╱  farmhouse  [spring] ╲  ← the same SeasonSign, the same word
│ ┌porch┐            ┌dog house┐      │
│ │ ☺ ⚱ │ [View      │   ⌂     │      │  ← PartnerGardenFrame (§6.17)
│ └─────┘ collection]└─────────┘      │    CollectionNote (§6.25)
│   ▒▒▒ ¦ │░░░░│ ¦ ▒▒▒                │    plots are pictures, not buttons
│ [French   │░☻░│ [Giant              │    planks name the plant
│ marigold] │░░│  sunflower]          │
└─────────────────────────────────────┘
```

| FRD state | Rendering |
|---|---|
| `SC-04/loading` | A `Skeleton` of the yard with the season sign, which shows the season this phone saw last, or a blank board on a first visit. The plots are soil-patch skeletons until the projection lands. |
| `SC-04/populated` | The season sign; every open plot with its plant at its stage and a plank with the plant's name; the roofs in their colours; the `VaseOnTable` (§6.42); both figures; the kinds that have bloomed, behind the porch's "View collection" note as a carousel of blooms and names. When notifications are on, the `NotificationPermissionCard` (§6.16) shows its `on` variant. **No liters, no watered soil, no purse, no bar, no bubble, no habit, no goal, no favour, and nothing in the garden is a button.** |
| `SC-04/empty` | The season sign, both figures and the lawn, **rendered exactly as the owner would see them** (FRD FR-111), without the plot sign, the purse or the bubble. One neutral line: **"Nothing's growing yet."** — never "the garden is empty", never "there's nothing here". |
| `SC-04/install-prompt` | The `NotificationPermissionCard` (§6.16), a plain, non-nagging line above the garden. Before the app is installed, where push needs that: **"Add this to your Home Screen to get notified when something blooms."**, with an install action where the platform offers one. Where push works: **"Get notified when something blooms."** and **"Notify me"** (FRD FR-075, FRD FR-076b). |
| `SC-04/push-denied` | The `NotificationPermissionCard` (§6.16) in its denied variant: a single line: **"Notifications are off."** With **no further prompting and no repeat request** (FRD FR-113). The garden is unaffected. |
| `SC-04/invalid-token` | **"This garden link doesn't work any more."** + a plain line: **"Ask for a new link."** **No hint about whether the garden exists** (FRD FR-108, FRD FR-103 — the 401 body and the 404 body are identical). |
| `SC-04/error` | An inline `StateBanner` variant `alert`: **"Something went wrong loading the garden."** with **"Try again"**. **The last successfully loaded projection is not discarded** (FRD FR-112) — on a transient failure the garden he was already looking at stays on screen under the message. |

**What SC-04 does not contain, and the rule behind each absence.**

| Absent | Rule |
|---|---|
| Any habit name | NFR-011, FRD FR-085. The projection has no field that could carry one. |
| Any liters, balance, count or number | FRD FR-077, FR-085. The projection has no field that could carry one. |
| Any tap target inside the garden | FRD FR-084 — the partner writes nothing to the garden, so nothing in it is a button. |
| His own speech bubble | His lines are hers to read. On his page his figure is scenery. |
| Any "watered today" | FRD R-19 excludes it from the projection, so no plot on SC-04 ever shows watered soil. |
| Goals, favours, tickets, his wish | FRD FR-077. A favour reaches him as one push line (FRD R-33) and never on this page. |
| Any comparison, and any second person | Research §8.2. There is no "you" and no "she" anywhere in the partner's build. |

**The partner's page is fetch-on-load and never updates.** FRD FR-083 and stack D-13 require it, and the design honours it by having **no refresh affordance at all** — not even a "reload" button, because a reload button invites the reader to expect a live page. His garden is a photograph of a moment.

### 7.5 The copy, collected

Every user-visible string this design ships, in one place. **The build asserts that the FRD's NFR-010 regex matches none of them** — read with word boundaries, because `owe` is inside "flower" — that no string in the SC-04 column names a habit or holds a number, and that every line marked as his has eight words or fewer (FRD FR-121).

The favours are the exception: their titles and their phone lines are private data loaded at run time (FRD R-33), so they are not in this table and must never be added to it. The loader applies the same gate to them (FRD FR-157).

| Surface | String | Screen |
|---|---|---|
| Season sign | `spring` / `summer` / `autumn` / `winter` | SC-01, SC-04 |
| Name plank | the plant's name, e.g. `French marigold` | SC-01, SC-04 |
| Name plank, empty plot | `Plant here` | SC-01 |
| Collection note | `View collection` | SC-04 |
| Collection card | `French marigold` | SC-07, SC-04 |
| Yard action | `Water all` | SC-01 |
| Bar | `Shop` · `Craft` · `Bag` · `Goals` · `Favours` | SC-01 |
| His line, guide | `Come here. I have something for you.` · `Open our first plot with those coins.` · `Now a seed. Tap the soil.` · `Now water it. Just tap it.` · `It would like another liter.` · `One more liter and it blooms.` · `How was your day? Tell me.` · `The can is empty. How was your day?` · `Tell me about your day. It earns coins.` · `All done today. It grows more tomorrow.` | SC-01 |
| His line, guide | `Blooms earn hearts. They buy favours from me.` · `I saved you a seed. Come here.` · `Try mixing a marigold with a bluebell.` · `Your seed can go there. Tap the soil.` · `You have enough. Let's open another plot.` · `Gather that flower. Your seed needs room.` · `Gather that flower. We can mix it.` | SC-01 |
| His line, morning | `Morning. Sleep well?` · `Morning. Coffee is on.` · `Morning. The garden smells good today.` · `Morning, you. No rush today.` · `Morning. Come sit with me a minute.` · `Morning. Tell me later how it goes.` · `Morning. I like it out here with you.` · `Morning. What are we growing next?` | SC-01 |
| His line, morning | `Morning. I'd love a bouquet. See Goals.` · `Morning. Are those flowers for me?` · `Morning. Room for a new plot?` · `Morning. Those look ready to pick.` · `Morning. Shall we paint a roof?` | SC-01 |
| His line, sheet | `Tell me everything.` · `No problem, forgotten.` | SC-02 |
| His line, any habit | `I like hearing about it.` · `Tell me more over dinner?` · `I'm glad you told me.` · `That sounds lovely.` · `Nice one. Go see your plants.` · `And how was it?` · `You made my day better.` · `Come here, tell me properly.` · `The garden will like that.` · `I was hoping you'd say that.` · `Good. What else?` · `That made me smile.` | SC-02 |
| His line, Read | `Any good? No spoilers.` · `What happens next?` · `Read me the best line later.` | SC-02 |
| His line, Exercise | `Look at you go.` · `How do your legs feel?` · `Strong. Come sit down now.` | SC-02 |
| His line, Hydrate | `You and the plants both.` · `Good. Water for everyone.` · `Cheers to that.` | SC-02 |
| His line, Cook | `It smells great in here.` · `Did you save me some?` · `What was on the menu?` | SC-02 |
| His line, House task | `Thank you. I saw that.` · `The house looks happier.` · `One less thing for us both.` | SC-02 |
| His line, Paint | `Can I see it?` · `Which colors today?` · `I want that one on the wall.` | SC-02 |
| His line, Tidy up | `I can see the floor again.` · `It feels calmer in here.` · `Ah, so that's where it was.` | SC-02 |
| His line, Cook something new | `Brave. How did it taste?` · `Would you make it again?` · `I get to taste it, right?` | SC-02 |
| His line, Call a friend | `How are they doing?` · `Did you two laugh a lot?` · `Say hi from me next time.` | SC-02 |
| His line, Music practice | `I was listening.` · `Play me that bit again?` · `It's stuck in my head now.` | SC-02 |
| His line, Stretch | `Did your back thank you?` · `Ahh. I felt that from here.` · `Teach me that one.` | SC-02 |
| His line, Journal | `Was I in it?` · `Good to get it on paper.` · `A page for today. Nice.` | SC-02 |
| Tell him | `What did you do today?` · `Tap what you did, and tap again to undo. Each one fills the can with 1 liter and earns 5 coins.` | SC-02 |
| Habit | `Read` · `Exercise` · `Hydrate` · `Cook` · `House task` · `Paint` · `Tidy up` · `Cook something new` · `Call a friend` · `Music practice` · `Stretch` · `Journal` | SC-02 |
| Toast, plant | `French marigold planted.` · `French marigold is in bloom. 1 heart for you.` · `Lantern bell is in bloom for the first time. 6 hearts for you.` · `5 plants watered. 2 are in bloom: 3 hearts for you.` | SC-01 |
| Toast, gather | `Gathered. The flower is in your bag.` · `Gathered. The flower is in your bag, ready for crafting.` · `Gathered. That makes all three for his bouquet.` | SC-01 |
| Toast, shop | `French marigold seed is in the bag.` · `A new plot is open.` · `House roof in honey.` | SC-01, SC-05 |
| Toast, craft | `You made something new: Lantern bell.` · `Lantern bell seed is in the bag.` | SC-06 |
| Toast, hearts | `First flower: 3 hearts.` · `He put them on his table. 4 hearts for you.` | SC-01, SC-08 |
| Toast, cannot | `The soil is still wet. More tomorrow.` · `The can is empty. Tell him about your day to fill it.` · `It is in full bloom already.` · `The next plot costs 15 coins.` · `That costs 15 coins.` · `Paint costs 60 coins.` · `Crafting costs 20 coins.` · `That one is N hearts.` · `It is that color already.` · `Its water or coins are already used, so this one stays.` · `Some of its flowers are still to come.` | SC-01, SC-02, SC-05, SC-06, SC-08, SC-09 |
| Planting | `Plant a seed` · `Plant` · `From the shop` · `No seeds in the bag. The shop has some, planted right away.` · `No seeds in the bag, and the next one costs a few more coins. Tell him about your day to earn some.` · `Tell him` | SC-01/planting |
| In bloom | `In full bloom. Leave it standing as long as you like, or gather it to make room for a new seed. The flower goes in your bag.` · `He would love this one for his bouquet.` · `Gather` · `Gather and replant` · `Leave it` | SC-01/in-bloom |
| Shop | `Seed shop` · `A new plot` · `Paint for the roofs` · `New` · `for him` · `4 liters` · `2 hearts` · `× 1 in the bag` · `Bloom a flower and its next colour turns up here.` | SC-05 |
| Paint | `Paint the roofs` · `House roof` · `Porch and shed roofs` · `Brick` · `Sea green` · `Night blue` · `Honey` · `Moss` · `Cocoa` · `in use` · `Back to the shop` | SC-05/paint |
| Craft | `Craft a new plant` · `Pick two different kinds of flower you have gathered. Any colour works. They make a seed the shop never sells.` · `No flowers to mix yet. Gather one that is in bloom and it turns up here.` · `Pick the first flower.` · `French marigold, and one more kind.` · `Nothing in the bag mixes with that yet. Gather another kind.` · `does not mix with that` | SC-06 |
| Craft | `Something new` · `Uses both flowers.` · `One is from his bouquet.` · `Both are from his bouquet.` · `Those two do not mix. You keep both flowers.` · `Craft` · `Start again` · `The seed is in your bag.` | SC-06 |
| Recipes | `Your recipes` · `Tap one to pick its flowers.` · `Tap to pick its flowers.` · `Marigold + bluebell` · `Needs a bluebell.` · `French marigold kept for him.` | SC-06 |
| Bag | `Bag` · `Seeds` · `Gathered flowers` · `Flowers you have grown` · `Look through them` · `Empty. The shop has some.` · `Gather a flower in bloom and it waits here.` · `None picked yet.` · `Every flower that blooms is kept here.` | SC-07 |
| Ticket | `picked on 20 December` · `It happened` · `A good memory.` · `Undo` | SC-07 |
| Goals | `No deadlines. Nothing here can be lost.` · `2 of 3. Still to bloom: Signet marigold.` | SC-08 |
| Goal names | `First flower` · `Room to grow` · `Something new` · `A yard in flower` · `One of each` · `Every marigold` · `Every bluebell` · `Every foxglove` · `Every border flower` · `Every tomato` · `Every iris` · `Every sunflower` · `All year round` · `The whole yard` · `Seed collector` · `The whole grove` | SC-08 |
| Goal texts | `Grow any plant all the way to bloom.` · `Open a new plot.` · `Bring a plant you crafted to bloom.` · `Have five plants in bloom at the same time.` · `Bloom every kind of flower once.` · `Bloom all three marigolds from the seed shop.` · `See a plant bloom in each season.` · `Open every plot.` · `Bloom every plant from the seed shop.` · `Bloom every plant there is, crafted ones too.` | SC-08 |
| Bouquet | `A bouquet for him` · `In your bag.` · `In bloom. Gather it.` · `Growing. 2 liters to go.` · `A seed in your bag.` · `In the shop.` · `Craft it: marigold + bluebell.` · `Give it to him` | SC-08 |
| Favours | `Extras, for hearts. Hearts come from blooms and goals.` · `This uses N of your M hearts. He gets a message, and it waits in your bag.` · `Yes, spend` · `Not now` · `It's yours` · `What his phone shows` · `Nothing about which habits or flowers paid for it.` · `Back to favours` | SC-09 |
| Help | `How it works` · `Tell him about your day` · `Each thing you did gives 1 liter and 5 coins.` · `Water` · `A plant takes 1 liter a day until it blooms.` · `Coins` · `They buy seeds, new plots and paint, and pay for crafting.` · `Hearts` · `They come from blooms and goals, and buy favours from him.` · `Gather and craft` · `Gather a flower in bloom to free its plot. Two kinds of flower make a new seed.` · `Right now` · `Nothing is lost while you are away.` · `Skip his tips` | SC-10 |
| Banner | `The garden couldn't be updated just now.` | SC-01/write-failed, SC-02/write-failed |
| Banner | `You're offline. The garden can't be updated right now.` | SC-01/offline |
| Banner | `Something went wrong loading the garden.` | SC-01/error, SC-04/error |
| Banner | `The garden couldn't be created just now.` | SC-03/setup-error |
| Field message | `That passphrase doesn't match.` | SC-03/recovery-failed |
| Banner | `This garden link doesn't work any more.` | SC-04/invalid-token |
| Partner, notify | `Notifications are off.` | SC-04/push-denied |
| Banner | `The old link no longer works.` | SC-03/link-rotated |
| Banner | `Ask for a new link.` | SC-04/invalid-token |
| Action | `Try again` | every banner that can be retried |
| Action | `Copy link` / `Copy the new view link` / `Make a new link` | SC-03 |
| Action | `Rotate link` | SC-03 |
| Action | `Revoke link` | SC-03 |
| Action | `Create my garden` | SC-03/setup |
| Action | `Open my garden` | SC-03/recovery |
| Action | `Add to Home Screen` | SC-04 |
| Action | `Notify me` / `Turn off` | SC-04 |
| Action | `Close` | every sheet |
| Toast, copy | `Link copied` | SC-03 |
| Confirm | `Revoke the link? Anyone using it will lose access to the garden.` | SC-03 |
| Setup | `Your passphrase is the only way back into this garden. There is no email, no reset link, and no recovery code. The garden's data stays safe; access to it does not.` | SC-03/setup, SC-03/recovery |
| Setup | `Use at least 12 characters, or a phrase of 20.` | SC-03/passphrase-weak |
| Setup | `Use three of: lowercase, capitals, digits, a symbol.` | SC-03/passphrase-weak |
| Setup | `Dogwood Grove` (the screen title) | SC-03/setup, SC-03/recovery |
| Setup | `Passphrase` (the field label) | SC-03/setup, SC-03/recovery |
| Setup | `Show passphrase` / `Hide passphrase` (the reveal toggle's accessible name) | SC-03/setup, SC-03/recovery |
| Setup | `Time zone` (the selector label) | SC-03/setup |
| Sharing | `Anyone with this link can see the garden.` | SC-03 |
| Sharing | `A new link replaces any earlier one.` | SC-03 |
| Preferences | `Off by default. Turn it on for the sounds of the garden.` | SC-03 |
| Preferences | `Lighting` · `Follow the clock` · `Always day` · `Always night` | SC-03 |
| Dev mode | `Dev menu` · `Dev menu: pretend garden` · `Pretend garden` · `Lives in this page only. Nothing is saved.` · `Use pretend garden` · `− 1 day` · `+ 1 day` · `+ 7 days` · `Tap every bed` · `Back to today` · `Clear` · `(today)` · `(+N d)` · `(−N d)` · `Developer menu` · `Light band` · `Season` · `as loaded` · `morning` · `day` · `golden` · `night` · `spring` · `summer` · `autumn` · `winter` | SC-01 and the owner's other screens (local and staging builds) |
| Dev mode | `Plant stages` · `foxglove, purple` (each family and kind) · `seedling` · `sprout` · `bud` · `bloom` | SC-01 and the owner's other screens (local and staging builds) |
| Export | `Last export 19 December` · `128 plants, 412 check-ins` | SC-03 |
| Export, expanded | `The export never contains your passphrase, your tokens, your notification address, or the favour list.` | SC-03/export-info |
| Export, expanded | `To restore, create the tables from the DDL in manifest.json, then load the CSVs.` | SC-03/export-info |
| About | `Dogwood Grove 1.0.0` · `React` · `Vite` · `Cloudflare Workers` | SC-03 |
| Settings | `Settings` · `Sharing` · `Preferences` · `Passphrase` · `Export` · `About` · `View link` · `Sound` | SC-03 |
| Partner, empty | `Nothing's growing yet.` | SC-04/empty |
| Partner, install | `Add this to your Home Screen to get notified when something blooms.` | SC-04/install-prompt |
| Partner, notify | `Get notified when something blooms.` | SC-04/install-prompt |
| Partner, notify | `Notifications are on.` | SC-04/populated |
| Partner, notify | `Notifications couldn't be changed just now.` | SC-04/install-prompt, SC-04/populated |
| Push, bloom | `French marigold bloomed` · `Something new is in bloom.` | his phone |
| Push, bouquet | `A bouquet for you` · `It is on the table.` | his phone |
| Accessible name, plot | `French marigold, bud. 1 of 2 liters. Watered today.` · `French marigold, bud. 1 of 2 liters. Thirsty.` · `French marigold, in bloom. Ready to gather.` · `Empty plot. Plant here.` · `Open a new plot, 15 coins.` | SC-01 |
| Accessible name, plot (partner) | `French marigold, bud.` · `French marigold, in bloom.` | SC-04 |
| Accessible name, vase (partner) | `A bouquet on the table: French marigold, English bluebell, Lantern bell.` | SC-04 |
| Accessible name, liters | `1 of 2 liters` | SC-01 |
| Accessible name, purse | `Purse` · `3 liters of water` · `25 coins` · `7 hearts` | SC-01 |
| Accessible name, him | `Him: Morning. Coffee is on. Tell him about your day.` | SC-01 |
| Accessible name, bar | `Garden` · `Goals, his bouquet is ready` · `How it works` · `Sound on` · `Sound off` | SC-01 |
| Accessible name, shop | `Buy a French marigold seed, 6 coins` · `Not enough coins yet.` · `Plant a French marigold` · `Buy and plant a French marigold, 6 coins` · `House roof, Honey, 60 coins` · `House roof, Brick, in use` | SC-01/planting, SC-05 |
| Accessible name, craft | `Craft, 20 coins` · `Lantern bell. Marigold and bluebell. Tap to pick its flowers.` · `French marigold, 2.` · `For his bouquet.` | SC-06, SC-07 |
| Accessible name, goals | `First flower. Grow any plant all the way to bloom. 3 hearts. Found.` · `Give it to him, 4 hearts` | SC-08 |
| Accessible name, door | `Settings` | SC-01 |
| Accessible name, link | `Copy the view link` · `Rotate the view link` · `Make a new view link` | SC-03 |
| Accessible name, notifications | `Add Dogwood Grove to your Home Screen` · `Turn off notifications` | SC-04 |
| Accessible name, collection card | `French marigold.` | SC-07, SC-04 |
| Accessible name, collection | `Collection` | SC-07, SC-04 |
| Announcement | `Spring now.` | SC-01, SC-04 |

### 7.6 SC-05 to SC-10 — the five bar sheets and the help sheet

Each is the `Sheet` (§6.12) over SC-01, opened from the `ActionBar` (§6.9) or its "?" button. The `PurseBar` (§6.29) stays readable above every one.

| FRD state | Rendering |
|---|---|
| `SC-05/default` | Title **"Seed shop"**. `ShopRow`s (§6.30) from the top: "A new plot" with the next price, while one is left; "Paint for the roofs", once she has found a recipe; then every seed on sale — his bouquet flowers first with the `ForHimMark` (§6.33), then the rest in family order — each with its liters, the hearts its bloom pays, how many are in her bag, and its price as the action, disabled when she cannot pay. A kind she has not grown is marked "New". A last line: **"Bloom a flower and its next colour turns up here."** |
| `SC-05/paint` | Title **"Paint the roofs"**. One line with the price and her coins; the `PaintSwatches` (§6.40) for the house roof and for the porch and shed roofs, the colour in use ticked and disabled; **"Back to the shop"**. A tap paints at once and the sheet stays open. |
| `SC-06/empty` | Title **"Craft a new plant"**. The `CraftBench` (§6.10) in its `empty` variant: **"No flowers to mix yet. Gather one that is in bloom and it turns up here."**; then "Your recipes" as `RecipeRow`s (§6.34), each saying what it still needs. |
| `SC-06/default` | The instruction — **"Pick two different kinds of flower you have gathered. Any colour works. They make a seed the shop never sells."** — her flowers that mix as a `StockList` (§6.7) of buttons with counts; after the first pick, those that do not mix with it are disabled and say so; the bench says **"Pick the first flower."** or names what to pick next; "Your recipes" below, with **"Tap one to pick its flowers."** |
| `SC-06/picked` | Both wells filled. The result — its bloom and name for a known recipe, a seed packet and **"Something new"** otherwise — with the price, the liters it will need and the hearts it pays; **"Uses both flowers."**; **"One is from his bouquet."** or **"Both are from his bouquet."** when so; the **Craft** action with its price, disabled when she cannot pay; **"Start again"**. For two that are no recipe: **"Those two do not mix. You keep both flowers."** |
| `SC-06/made` | The new plant's bloom at 4× with its own short moment (§8.3), **"You made something new: Lantern bell."** for a first find or the plant's name for a known one, and **"The seed is in your bag."** The sheet stays open, with the bench empty beneath. |
| `SC-07/default` | Title **"Bag"**. Four parts, each with a heading: **Seeds** and **Gathered flowers** as `StockList`s (§6.7) with counts, his bouquet flowers marked; **Favours** as `TicketRow`s (§6.39); **Flowers you have grown**, folded away behind **"Look through them"**, which opens the `CollectionCarousel` (§6.26). An empty part says in one line how it fills. |
| `SC-08/default` | Title **"Goals"**. One line: **"No deadlines. Nothing here can be lost."** The `BouquetCard` (§6.37) when he has asked, its action disabled. The sixteen `GoalRow`s (§6.35), open ones first, each with its hearts and how far along it is in words. |
| `SC-08/bouquet-ready` | As above with the `BouquetCard` in its `ready` variant: all three flowers "In your bag." and **"Give it to him"** enabled with its hearts. The Goals button on the `ActionBar` carries its dot. Giving it puts the flowers in the `VaseOnTable` (§6.42), flies the hearts to the purse, and the card goes until his next wish. |
| `SC-09/default` | Title **"Favours"**. One line: **"Extras, for hearts. Hearts come from blooms and goals."** One `FavourCard` (§6.38) for each favour, its price as the action, disabled when she has too few hearts. The titles come from the server. |
| `SC-09/confirm` | The tapped `FavourCard` in its `confirm` variant: the favour; **"This uses N of your M hearts. He gets a message, and it waits in your bag."** with the favour's price and her hearts; **"Yes, spend"** and **"Not now"**. |
| `SC-09/sent` | Heading **"It's yours"**; that it waits in her bag; **"What his phone shows"** with the favour's line in a quoted box; **"Nothing about which habits or flowers paid for it."**; **"Back to favours"**. |
| `SC-10/default` | The `HelpCard` (§6.41): his current line while the guide has one; five short rows — telling him, water, coins, hearts, and gathering and crafting, each a heading and one sentence; **"Nothing is lost while you are away."**; **"Skip his tips"** while the guide runs. |

**A sheet never dead-ends.** Every empty list says in one line how it fills, and where the answer is another sheet the line carries the action that opens it (SC-01/planting's "Tell him"). This is the rule the prototype's test rounds kept finding the exceptions to.

---

## 8. Motion specification

### 8.1 The governing rule

**Every motion in this product answers something she just did, and then it is over.** The garden's vocabulary is six verbs: **rise** (something grew), **open** (something bloomed), **travel** (a reward goes from where it was earned to where it is kept), **settle** (a thing she touched lands with a small squash and comes to rest), **drift** (the season turned), and **walk** (her figure goes to where she is looking, or to what she tapped). There is no verb for "look at this", "come back" or "hurry": nothing moves to get her attention, and nothing moves while she is not doing anything except the idle life of the scene.

**This section was rewritten on 26 December 2026 for FRD R-37.** The first version allowed four verbs and forbade any overshoot, any particle and any reaction from a figure. The owner asked for more feedback while the economy prototype was built, the prototype has it, and R-37 adopted it with three limits that are kept here as rules: no flash, no shake of the screen, and nothing that repeats until dismissed. What was a ban on celebration is now a bound on it: **a response is small, single, tied to the thing she tapped, and over in about a second.** A bloom, with its petals, is the longest at a second and a half.

**The corollary: no single motion runs longer than 900 ms except a walk, her watering pose (1000 ms), a bloom's petals (1200 ms) and the season's slow drift (1200 ms), and nothing loops except the idle life of the scene.** The loops are the pending marker (6 s), the busy spinner while something loads, the night lanterns (4 s, two steps) and the figures' idles — a blink every few seconds, a sip far less often. Each is slow and small enough to be ambient, and every one stops under reduced motion. The `GuideArrow` (§6.36) bobs five times and stands still. A walk is as long as the distance.

### 8.2 The motion table

| Interaction | Property animated | Duration | Easing | Reduced-motion fallback |
|---|---|---|---|---|
| **Tap a plot → the liter is counted** | the newest drop of the `WaterMarks`: `scale` 0 → 1.8 → 1 | **260 ms** | `--ease-emphasized` | **The drop is filled at once.** The filled drop is the information |
| Tap → sound | — | 0 ms (synchronous) | — | The sound is muted by default (FR-070); under reduced motion the audio toggle is unaffected, because audio is not motion |
| Watering: her walk and pour | the walk, then the watering pose; three to five water sprites arc from her can to the plot, 28 art px high | the walk, then `--duration-water`; each sprite 280 ms, 42 ms apart | `steps()` for her; the arc in five whole-pixel steps | **She is placed beside the plot in the watering pose for one frame, then idle. No sprites.** The soil and the drop have already changed |
| The soil turns wet | the watered frame's `opacity` 0 → 1 over the dry one | 360 ms | `steps(4, end)` | **Instant swap** |
| A plant answers its liter, no stage change | `scale` 0.86 → 1.08 → 1 from its base | 420 ms | `ease-out` | **No movement.** The drop and the soil carry it |
| Stage advance: seedling → sprout, sprout → bud | `scale` 0.65 → 1.16 → 1 from its base, on the new stage's frame | 520 ms | `ease-out` | **Instant swap.** The stage change is a *fact*, not an event |
| **Stage advance: bud → bloom** | a held squash, `scale(1.1, 0.86)`, then a release through `scale(0.94, 1.2)` and `scale(1.04, 0.96)` to rest on the bloom frame; the wildflower ring's `opacity` 0 → 1 in four steps | 240 ms hold, then **600 ms**; ring 500 ms | `--ease-emphasized`, then `ease-out`; ring `steps(4, end)` | **Instant.** The bloom and its ring appear at full size |
| A bloom's petals | six to eight 2 × 2 art px petals in the flower's own colour fall from the bloom to the soil, each on its own short swing, and fade | 1100 – 1200 ms, once | `linear`, whole-pixel positions | **Removed.** |
| A seed is planted | the seedling drops 9 art px into the soil and settles: `scale(1.2, 0.7)` → `scale(0.96, 1.08)` → rest | 420 ms | `ease-in`, then `ease-out` | **The seedling appears in place** (EXCEPTION 2) |
| A plot opens | the sign's `opacity` 1 → 0 as the tilled soil's frame steps in | 360 ms | `steps(4, end)` | **Instant swap** |
| A plant is gathered | the bloom lifts 6 art px and fades as its flower sprite leaves for the Bag button | 300 ms, then the flight | `--ease-standard-accelerate` | **Instant.** The plot is tilled soil |
| **A reward travels** (`RewardFlight`, §6.11) | one to five sprites: `transform` from the source, up 26 px on a shallow arc, to the purse chip, shrinking to 0.8 | **620 ms** each, 60 ms apart | `--ease-emphasized` out, then a fixed ease in | **No sprites.** The chip's number changes at once and the `Toast` says it |
| A purse chip receives | `scale` 1 → 1.18 → 1; the number goes up by the landing sprite's share | 220 ms | `--ease-emphasized` | **The number changes with no movement** |
| A coin is spent | one to three coin sprites leave the chip for the thing bought | 380 ms | `--ease-standard` | **No sprites** |
| A habit is told | a wash grows from the tick well across the button (`clip-path: circle`), and the tick is drawn (`stroke-dashoffset`) | wash 350 ms; tick 220 ms after an 80 ms delay | `--ease-emphasized` | **The button is `told` at once**, tick and wash complete |
| A habit is untold | the wash shrinks back to the tick well; the tick is removed | 180 ms | `--ease-standard-accelerate` | **Instant** |
| His line changes | the bubble's `scale` 0.92 → 1.03 → 1 | 260 ms | `--ease-emphasized` | **The text changes with no movement** |
| The guide's arrow | `translateY` by 3 art px and back, in four steps | 800 ms, **five times**, then still | `steps(4, end)`, alternating | **Still.** The arrow is shown without bobbing |
| A new recipe is revealed | the result well: `scale` 0.3 → 1.25 → 0.94 → 1 on the new plant's bloom | 560 ms for a first find, 380 ms for a known one | `ease-out` | **Instant.** The bloom and its name appear |
| The bouquet is given | the three flowers travel to the `VaseOnTable` and settle; then the hearts travel to the purse | 620 ms, then the flight | as the reward flight | **The vase is filled at once** |
| A roof is painted | the roof sheet's `opacity` cross-steps to the new colour's sheet | 360 ms | `steps(4, end)` | **Instant swap** |
| The season change | the ground layer's `opacity`, cross-fading two tile sets | 1200 ms | `--ease-linear` | **Instant.** The season's colours change at once (EXCEPTION 3) |
| Her walk after a scroll | `top` and `left` in whole art pixels, and a four-frame walk cycle | `--duration-step` per frame; about 40 art px per second | `steps()` | **She is placed.** She appears at her destination, standing, with no walk |
| The "she is coming" peek, while she walks off screen | the peek's visibility, and her two footprint frames swapping with her walk cycle | `--duration-step` per frame, for as long as she is off screen | `steps()` | **Never shown.** She is placed, so she is never walking off screen |
| A plant's sway as she passes | `translate` by one whole art pixel and back | `--duration-sway` | `steps(1, end)` | **Removed.** The plant stands still |
| The figures' idle: a blink, his sip | a sprite-frame swap | one frame (~160 ms) every few seconds | `steps()` | **Removed.** Each figure holds its idle frame |
| The night lanterns | the glow disc's opacity between two steps | `--duration-lantern`, infinite | `steps(2, jump-none)` | **Removed.** The lanterns stay lit at the brighter step |
| The pending marker | `opacity` 1 → 0.85 → 1 | 6000 ms, infinite | `--ease-linear` | **Removed.** The marker is a solid dot at full opacity |
| The write-failed rollback | a cross-fade from what is shown to what stood there before the tap; the soil frame swaps back; the purse numbers are replaced in one assignment | 200 ms | `--ease-standard-accelerate` | **Instant swap** to how things were before the tap |
| The banner's entrance | `transform: translateY(-8px → 0)` + `opacity` | 200 ms | `--ease-standard` | `opacity` only, 100 ms, no travel |
| The banner's dismissal | `opacity` | 150 ms | `--ease-standard` | `opacity` only, 100 ms |
| The sheet's opening | `transform: translateY(100% → 0)`; the scrim's `opacity` | 350 ms | `--ease-emphasized` | `opacity` 0→1 over 150 ms, **no travel** |
| The sheet's closing | `transform: translateY(0 → 100%)` | 200 ms | `--ease-standard-accelerate` | `opacity` 1→0 over 100 ms, no travel |
| One sheet becomes another | the paper's `height`, as the content is swapped | 200 ms | `--ease-emphasized` | **Instant.** The content is swapped |
| The toast | `opacity` 0→1 | 150 ms | `--ease-standard` | `opacity` only |
| A button press | `background-color` | 100 ms | `--ease-standard` | No change. The press state is the background, and under reduced motion the press still shows it — the press is not motion, it is a colour |
| Hover on a pointer device | `background-color`, `border-color`, `color` | 100 ms | `--ease-standard` | No change. Hover does not exist without a pointer |
| The focus ring | `outline-color` | 100 ms | `--ease-standard` | **Instant.** A focus ring must appear immediately; a faded ring is a ring she might miss |
| The spinner | `transform: rotate(0 → 360deg)` | 1000 ms, infinite | `linear` | **Still rotates** (EXCEPTION 1). A spinner is a progress indicator, not decoration; removing it removes information |
| A purse number changing | **nothing but the chip's pop** | 0 ms per step | — | The number changes once, to its new value. **It is never tweened**: it moves only when a sprite lands (§8.3) |

### 8.3 Five motion decisions, and the reasoning

**The plant answers when the water lands, not when she taps.** The tap is answered at once by the drop on the plank, the soil and her figure setting off (FRD FR-021; NFR-001's two seconds are met in the first frame). The plant's own pop waits for the water sprites to arrive, a few hundred milliseconds later, because a plant that jumps before it is watered reads as a button, and one that answers the water reads as a plant. Nothing waits for the server.

**A bloom is the one place a squash is held.** The bud gathers for a quarter of a second and then opens with a small overshoot and a fall of petals in its own colour. It is the product's reward moment, so it is the longest and the only one with particles — and it is still one plant, on its own plot, for under a second and a half, with no sound sting beyond the bloom's note. The first bloom of a crafted kind is the same motion. There is no bigger bloom.

**A reward is shown going where it is kept.** Habit research §6.2's warning is about rewards whose size or timing is unpredictable. This reward is fixed and immediate; what the flight adds is *legibility*. A heart that appears in a counter at the top of the screen while she is looking at a flower at the bottom is easy not to see, and a number that changes for no visible reason is a ledger. The flight connects the two, once, and the chip's small pop marks the arrival. **[INFERENCE]**

**A number counts up by what has arrived, never by a timer.** FRD R-37 has the counter count up once a reward reaches it, and FR-175 forbids it to show a reward before then. So each landing sprite adds its share: five coins are five landings and the purse reads 21, 22, 23, 24, 25. Every number on the way is true — it is what has reached the purse. What stays forbidden is the odometer: a number spinning through values on a clock, tied to nothing on the screen. Under reduced motion there are no sprites and the number changes once.

**The season change is a slow, ambient drift.** 1200 ms with a linear easing and no other motion is the whole treatment: the old ground cross-fades into the new, the sign's word changes, and nothing else happens. **[INFERENCE]** There is no falling-leaf animation, no snowfall, no "summer is here" message. The season changes how the yard looks and nothing about how it plays (FRD R-13, R-14).

### 8.4 The forbidden list

**These animations are forbidden anywhere in this product, with no exceptions:**

1. **A shake, a flash, or a strobe, of the screen or of anything in it.** FRD R-37 names both. The write-failed state is a banner and a plot that quietly goes back to how it was; a tap that can do nothing gets one line of words. **[INFERENCE]** A shake on a refusal is the interaction's way of saying *this is your fault*, and the product has already decided that it is not.
2. **Confetti, streamers, fireworks, a sparkle, or any burst that is not the one plant's own petals.** Petals fall from a bloom in the bloom's colour and land on its own soil. Nothing sprays across the screen, nothing glitters, and the watered soil's glints are drawn pixels that do not move. Research §6.2 forbids variable-ratio reward theatrics and §7's cozy principles forbid the shiny-and-jingly register **[SOURCED 1]**.
3. **An overshoot larger than a quarter of the thing's size, or more than one rebound.** The squashes in §8.2 go to 1.25 at most and come to rest in one settle. Nothing wobbles, rings or bounces twice. A plant that keeps bouncing is a cartoon of a plant.
4. **An odometer: a number tweened up or down on a timer.** The purse goes up only as sprites land in it (§8.3).
5. **A streak flame, a progress ring, a percentage sweep, or a fill animation on a bar.** These are not merely unused; they are the vocabulary of the product this one refuses to be.
6. **A looping animation anywhere except the pending marker, the busy spinner, the night lanterns and the figures' idles.** Above all, nothing loops to be noticed: no pulsing button, no bobbing arrow after its five bobs, no glowing shop row, no dot that blinks. **[INFERENCE]** A loop that wants a tap is a nag.
7. **Anything that repeats until dismissed, or that must be dismissed to go on.** No modal reward card, no "tap to collect", no full-screen bloom. Every response ends on its own and leaves the yard as it was, one plant further on.
8. **Any animation that implies a value is settling.** If the server's value differs, it changes *immediately*. There is no "correcting" animation, because a correcting animation tells her the previous value was a guess.
9. **Any animation on the plant's *colour*.** A plant does not change colour because it grew; it changes *stage*, in one frame swap under its settle.
10. **A rotate, a spin-in, an animated flip, or a 3-D transform on any sprite.** The sprites are placed in a flat garden. A rotation would break the pixel grid and would read as a sticker. The one mirror allowed is her side walk: it is drawn facing one way and set to `scale(-1, 1)` for the other, a whole-pixel mirror that never animates.
11. **A figure that judges.** No slump when she tells him nothing, no turning away, no bigger cheer for twelve habits than for one. He answers each habit with a line, and his figure blinks and sips the same on every day (FRD R-25, R-28).
12. **Motion that waits for the server, or is held back to bring her back.** No reward is delayed to the next visit, no chest opens tomorrow, and no animation is gated on a response (FRD FR-022).

### 8.5 `prefers-reduced-motion`

**The rule is applied by not animating motion that is decorative, not by disabling animation wholesale.** WCAG 2.2 SC 2.3.3 (AAA, but the standard to design against) requires that "Motion animation triggered by interaction can be disabled, unless the animation is essential to the functionality or the information being conveyed" **[SOURCED 11]**. MDN's guidance is the same: the media query should be used to remove the animation, not to replace it with a different animation **[SOURCED 12]**.

**The implementation pattern.** Every CSS animation is declared once in the `--animate-*` tokens, and the reduced-motion block is centralised in the token file:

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

**The scripted motion has its own switch.** The squashes, the flights, the petals and the water sprites are started from event handlers with the Web Animations API, which the CSS block above does not reach. One function starts every one of them, and it reads `matchMedia("(prefers-reduced-motion: reduce)")` first: when it matches, the function applies the end state and starts nothing. A flight that is skipped still runs its landing — the chip's number changes — so no reward is lost with its animation.

**The build asserts that the spinner still animates under reduced motion**, because the blanket rule is the classic way this breaks.

**Every animation has a non-motion equivalent.** This is the table's fifth column, and it is the one that matters: under reduced motion the drop still *fills*, the stage still *changes*, the bloom still *opens*, the purse still *changes*, the `Toast` still *says so*, the banner still *appears*, the sheet still *opens*, the spinner still *spins*, her figure still *stands where she is looking*, and the lanterns still *shine*. **Nothing is communicated by motion alone.**

### 8.6 Audio and haptics

**Audio is muted by default** (FRD FR-070). It is a `SettingRow` in SC-03 and a round button above the `ActionBar` (§6.9); the two are one setting. The sound design principle this product takes from Stardew Valley is that "when routine actions sound good, players stop noticing the repetition and start enjoying the ritual" **[SOURCED 1]**. There are **six** sounds in the MVP, all short, all wood-, water- or soil-flavoured, and none of them a "reward jingle":

| Sound | Trigger | Character |
|---|---|---|
| **Planting** | A seed goes into the soil | A soft soil press and a single short wooden knock. ~180 ms |
| **Watering** | A plant is watered, on the tap (FRD FR-021) | A short high patter. ~220 ms |
| **Blooming** | A last liter is given, on the tap, in place of watering | A soft chime, one note, no reverb tail. ~400 ms |
| **Telling** | A habit is told | A pencil tick on paper. ~90 ms |
| **Arriving** | A coin or a heart lands in the purse | A single small wooden click, the same for one or five. ~60 ms |
| **Crafting** | A new seed is made | Two soft knocks and the planting press. ~300 ms |

**There is no sound for a goal, a bouquet or a favour** beyond the click of the hearts arriving. **[INFERENCE]** A special sound for the bigger events would make them a *reward tier*, which is the thing the whole design refuses. The arriving click does not rise in pitch with the amount.

**Haptics.** The Vibration API is "Limited availability" on MDN and "does nothing if the device doesn't support it" **[SOURCED 13]**, and iOS Safari does not support it, so haptics would be an Android-only enhancement and the design must be complete without them. The MVP ships **no haptics**. **[INFERENCE]** A buzz on every reward would be a second reward channel for the same event, and the product already has enough.

**The rule.** No sound and no haptic is ever the only channel for an event. An action's feedback is what changes on the screen and one line of words; both are what the FRD's NFR-001 and FR-177 measure.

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

### 9.2 What the garden announces

**The design has five announcement surfaces, and each has one job.**

1. **The plot.** A `<button>` whose accessible name is built from the plant's name, its stage, its liters and whether it has had today's: **"French marigold, bud. 1 of 2 liters. Watered today."** An empty plot is **"Empty plot. Plant here."** and the next one is **"Open a new plot, 15 coins."** This is what FRD's NFR-024 requires of a plot. No plot names a habit, because no plot has one (FRD R-07).
2. **The water marks.** A single `role="img"` with `aria-label="1 of 2 liters"`, so a screen reader hears one sentence and not a row of drop names. On the yard the marks are `aria-hidden`, because the plot's name already carries them.
3. **The habit buttons.** Each is a `<button>` with `aria-pressed`, named by the habit alone: "Read", pressed or not. NFR-024 asks that the button's state say whether it was told today, and `aria-pressed` is that state.
4. **The purse.** Three polite live regions — "3 liters of water", "25 coins", "7 hearts" — each announced once when its number changes (§6.29).
5. **The event region.** A visually-hidden `role="status"` region that carries the `Toast`'s sentence for each action ("French marigold is in bloom. 1 heart for you."), the season turning ("Spring now.") and a write that did not go through. Each is announced **once**, politely.

**One action, one announcement.** A habit told changes the purse twice and his answer once. The event region speaks the toast, the purse chips are debounced to one announcement each, and his answer is a `role="status"` of its own inside the sheet; nothing is announced on a timer or per frame. There is no `aria-live="assertive"` anywhere in the product — an interruption would be wrong for every event this product has, because none of them is an emergency.

**On SC-04, specifically.** The partner's plots are `role="img"` with `aria-label` naming the plant and its stage only — **"French marigold, in bloom."** NFR-011 forbids naming a habit on any viewer-token-reachable surface, and the projection carries no field that could hold one or a liter count, so the announcement is *structurally* different, not a reduced version of the owner's. **[INFERENCE]** A screen-reader user who is the partner gets less information than one who is the owner, and that asymmetry is the correct outcome because the habit log is not his to hear.

### 9.3 Tap targets

**Minimum: 44 × 44 CSS px, on every interactive control, in every screen and state** (NFR-007). This is measured on the *rendered box*, so the measurement has to include things that are not `<button>`s.

| Control | Rendered box | How it meets the floor |
|---|---|---|
| A plot on SC-01 at 2× (below 360 px) | 80 × 64 | The 40 × 32 art px frame is the button |
| A plot on SC-01 at 3× | 120 × 96 | The same frame, more than twice the floor |
| A plot on SC-01 at 4× (768 px and up) | 160 × 128 | The same frame |
| The plot sign | 80 × 64 at 2× | Its hit area is the next plot's whole frame |
| The house door (Settings) | 44 × 44 minimum | A transparent hit area over the door sprite |
| His figure on the porch | 44 × 44 minimum | The button covers his figure and his bubble |
| A button of the `ActionBar` | at least 56 × 48 | Five across a 320 px viewport is 64 px each |
| The "?" and sound buttons, "Water all" | 44 × 44 minimum | Round buttons above the bar; "Water all" is 48 px tall |
| A habit button | at least 140 × 56 | Two columns at 320 px |
| A price or "Plant" action in a row | 64 × 44 minimum | The action is the row's trailing button |
| A paint swatch | 44 × 44 | The swatch is the button; its name sits beneath |
| A flower chip on the craft bench | 44 px tall minimum | The chip is the button |
| The collection note (SC-04) | 44 × 44 minimum | The note's paper is 32 art px square: 64 px at 2× and larger above |
| A collection card | the sheet's width, at least 200 px tall | **Not interactive.** The card is a list item |
| The water marks, a purse chip, a goal row | — | **Not interactive.** Each is a readout, not a control |
| Every other button in a sheet | 48 px tall minimum | `--spacing-touch-min` is 44 px; the buttons are 48 px because they carry a label |
| The passphrase reveal toggle | 44 × 44 | A 20 px glyph in a 44 px target |
| The partner's plots | n/a | **Not interactive.** FRD FR-084: the partner writes nothing to the garden |

**The plot no longer needs a hit-area extension to reach 44 px.** The first pass drew 32 px beds and extended them with a pseudo-element to reach 44 px. The plot frame is now 40 art px wide at a minimum of 2×, so the drawn plot is itself bigger than the floor at every rung. The cost is that not all twelve plots fit on one screen, which the owner accepted: the yard scrolls (§7.1). The plank is no longer a second button inside the plot; the token file still carries its rule, unused (§12).

### 9.4 Focus and the keyboard model

**Keyboard navigation through a picture is a genuine problem, and here is the model.**

- **The plots are real buttons.** They are in the DOM, in plot-number order, and they are focusable. There is no canvas, no `<canvas>` element and no drawing context: the garden is **DOM elements with background images**, so the browser's own focus and hit-testing work for free.
- **Focus order follows the page's reading order**: the house door, him, then the open plots from the top row down, left before right, the plot sign, "Water all", and the bar from Shop to Favours with its "?" and sound buttons. The purse is not in the tab order; it is a readout. Focusing an off-screen plot scrolls it into view with the browser's own `scrollIntoView` behaviour, and her figure walks there once the scroll settles.
- **The focus indicator is always visible** (SC 2.4.7): in the yard, the two-band ring of §9.1; on sheets and paper, a 2 px `--color-brand` outline at 2 px offset. **[MEASURED]** `--color-brand` against `--color-surface-page` is 4.84 : 1 in light and 6.62 : 1 in dark — comfortably past SC 2.4.13's 3 : 1.
- **Focusing a plot never changes context** (SC 3.2.1): focusing does not water anything and does not open a sheet; the only side effect is the browser scrolling it into view. `Enter` and `Space` activate it.
- **A sheet traps focus while open and releases it on close** (SC 2.1.2), and `Escape` closes it, with focus returning to the control that opened it. The bar stays reachable from an open sheet, after the sheet's last control, so one sheet can be swapped for another without closing.
- **There is no keyboard shortcut that tells a habit or spends anything.** The only keys with meaning are `Enter`, `Space` and `Escape`. There is no `R` to record, no number key to water, no arrow-key roving tabindex. **[INFERENCE]** A shortcut that tells a habit is a shortcut that tells the *wrong* habit, and a tap here is a deliberate act.

**What the keyboard model does not give.** It does not give a screen-reader user a *summary* of the garden — they must walk the open plots one at a time. §9.8 says what that costs.

### 9.5 Colour independence

SC 1.4.1 requires that colour not be the only visual means of conveying information **[SOURCED 5]**. This matters more here than in a typical app, because **the plant-family colours are the game's main visual signal.**

**The growth stages are distinguished by shape and height, not colour.** A seedling is 8 px tall, a sprout 14 px, a bud 20 px, a bloom 26 px, and each has a different silhouette. **[INFERENCE]** A user who cannot distinguish a purple foxglove from a pink one can still see at a glance that one plant is further along than another, because the plant's own silhouette changed. The height difference is the load-bearing channel and the colour is decoration on top of it.

**Two kinds of one family are distinguished by colour and by name.** A purple foxglove and a pink one share a silhouette. Their names are on their planks, in every list and in every accessible name, so the colour is never the only channel; and the three kinds of a family cost, need and pay the same (§3.8), so mistaking one for another loses nothing the rules make load-bearing. The crafted plants each have a silhouette of their own.

**The water marks are distinguished by fill and outline, not by hue** (§6.5): a liter had is a filled drop, a liter to come is a hollow one, and they are the same size and shape. A user who cannot see the teal still sees how many are filled.

**The three currencies are distinguished by shape**: a drop, a coin and a heart, each with a text name (§6.29). **The paint colours are distinguished by name**: every swatch has its word under it (§6.40). **A habit told is distinguished by its tick**, not only by the wash behind it (§6.6).

**A plant in bloom is distinguished by its bloom frame and by a wildflower ring at its base**, a change of shape, not a recolouring. **A thirsty plant is distinguished by its soil's drawn texture**, dry furrows against wet ones with glints, and by the hollow drop on its plank.

**The table of independent channels** is in §3.6, and it is the check that satisfies SC 1.4.1.

### 9.6 Reduced motion

Every animation has a non-motion equivalent (§8.2's fifth column, and §8.5's three exceptions). The rule the design follows is that the *state* must be visible without the movement; the movement is what makes it pleasant.

### 9.7 Error identification

SC 3.3.1 requires that "if an input error is automatically detected, the item that is in error is identified and the error is described to the user in text" **[SOURCED 5]**. Every error state in this design: (a) **identifies the item** — the passphrase field keeps its value and carries the message beneath it, the affected plot visibly returns to its prior state; (b) **describes it in text** — every error carries a sentence, never a colour alone; (c) **is announced** — `role="alert"` for the input errors, `role="status"` for the informational ones.

**The passphrase strength messages name what to do, not what went wrong.** "Use at least 12 characters, or a phrase of 20." is an instruction; "Your passphrase is too weak" is a verdict, and a verdict about a passphrase is exactly the scolding this product does not do.

### 9.8 What this design does not achieve — stated plainly

**This is the section that makes the rest of §9 credible.** Four real costs.

**1. A screen-reader user has no summary of the garden.** The garden is a picture, and the design's answer is up to twelve focusable buttons whose accessible names read "French marigold, bud. 1 of 2 liters. Watered today." A screen-reader user who wants to know "what does my garden look like today?" must step through them. **There is no summary region.** *What the mitigation would cost:* a `role="status"` region that announced the garden's state on load — "Twelve plants. Three in flower. Four planted today." **But that sentence contains counts**, and counts of habits are what FRD FR-040 forbids, and "four planted today" is the exact shape of a daily score. **The design chooses the counts-free version, and the cost is that a screen-reader user must walk the plots.** This is a deliberate trade, made knowingly, in favour of the product's central promise. It is the most serious accessibility cost in this document.

**2. A low-vision user gets no free magnification of the pixel art.** The yard is drawn at integer scales only — 2×, 3× and 4×, chosen by viewport width — and `image-rendering: pixelated` keeps the pixels *sharp*, not *scalable*. Browser zoom moves the viewport across the ladder's rungs, so a user at 200 % gets the next rung up; the art does not scale smoothly between rungs. **[INFERENCE]** Smooth scaling would resample the pixel grid and make the art look like a photograph of a pixel drawing. The text in the yard is real text (§11.4), so it stays sharp at any zoom. The sign, the note and every sheet follow the reader's text-size setting. **The planks do not**: they are sized in art pixels, 11 to 16 CSS px, so that a name always fits its row. A reader who needs larger text gets each habit's name at full size as its sheet's title, or pinch-zooms the yard.

**3. The yard has to be scrolled to be seen whole.** At 390 × 844 the house and the first two rows of plots are on screen; the last rows need a scroll. A user with a motor impairment has further to travel to reach a late plot than in the first pass's single-screen grid. **[INFERENCE]** This is the trade the owner made for plots large enough to read as soil in grass and large enough to tap without a hit-area extension (§9.3). The scroll is vertical only, there is no horizontal travel, and focus order scrolls each plot into view.

**4. The feedback is richer for a sighted user with motion on.** A reward's flight, a plant's answer and a bloom's petals have no equivalent in sound or speech; a screen-reader user, and anyone with reduced motion, gets the changed number and one sentence. Nothing is *withheld* — every fact is in the toast and the accessible names — but the pleasure the motion carries is not translated. §8.6's sounds are the partial answer, and they are off by default.

**And the constraint that makes all of this harder than usual:** NFR-009 forbids pure black, pure white and pure red anywhere in the rendered output, **including the sprites' own palettes**. So the extremes of the palette are constrained: the darkest thing on screen is `#190e03` and the lightest is `#f4f0e6`, and the system has **no red at all**. **[INFERENCE]** A low-vision user who benefits from maximum contrast is being asked to work with a 16.7 : 1 dynamic range rather than the 21 : 1 that pure black on pure white would give. The difference is small. The red ban costs more, and it is the right trade: the product has no red because a red anything in this product would read as an alarm, and an alarm in a garden is a lie.

### 9.9 The one criterion this design legitimately does not satisfy

**WCAG 2.1 SC 2.2.1 Timing Adjustable (Level A)** — which applies to time limits set by the content — **does not apply to this product, and the design does not pretend otherwise.** There is no timer, no deadline, and no time limit anywhere in the interface. The time-shaped things are the **season**, 28 days long; the **day** itself — a plant takes one liter a day and a habit is told once a day; and the **toast's** two to three seconds. None is a limit she can run out of. The season changes how the yard looks and nothing about how a plant grows (FRD R-13, R-14), and it is counted from a date and never from play (FRD R-15). A day's liter not given is given tomorrow at no cost (FRD R-04). The toast's sentence is repeated by the thing it described — the drop is filled, the number has changed — and is read once by the event region.

### 9.10 The partner's page and NFR-011

**NFR-011 forbids naming a habit in any surface reachable with a viewer token.** The design satisfies this at three levels, because a UI convention alone is not enough — the research is explicit that "a UI convention leaks through a shared URL" **[SOURCED 1]**:

1. **Data.** The garden projection has no field that could carry a habit id or a habit name (FRD FR-079).
2. **Build.** The partner's route bundle is a separate client build, and the build script asserts that no habit display name appears in it (FRD FR-076).
3. **Design.** In this document, **no string in the SC-04 column of §7.5's copy table names a habit, and the plot's accessible name on SC-04 is the plant only.** The build asserts this too, by checking the copy table's SC-04 rows against the twelve habit names.

---

## 10. Anti-patterns

**Specific to this product.** Each is a thing that could plausibly be built here, and each is forbidden.

1. **A streak counter of any kind.** "Day 12", "12-day streak", a flame, a best-ever line. Habit research §6.4 forbids rigid streaks outright: one missed day does not materially disrupt habit formation, and a rigid counter is the documented what-the-hell effect **[SOURCED 1]**. Her app shows the habits told today and nothing older (FRD FR-038 – FR-040): no window, no calendar, no count of days. Nothing in the economy pays more for a second day in a row.
2. **A progress bar, a percentage, or a ring anywhere.** A bar toward a plant's bloom, a ring around a goal, "43 %" of the collection. A plant's liters are a row of drops, one per liter, read as "1 of 2 liters" (FRD FR-018); a goal's progress is a sentence naming what is left (§6.35). A bar toward a target is a **deficit drawn as a shape**, whatever the label says; a drop is a thing she gave.
3. **A "behind schedule" state of any kind.** No dimmed habit, no greyed-out plot, no "you have 2 left", no evening nag, no "9 habits to go". Habit research §6.5: "Do not make 'you are behind schedule' a state" **[SOURCED 1]**. FRD R-25 forbids his lines from mentioning what she did not do. A thirsty plant is dry soil, not a warning.
4. **Any string that expresses a deficit, a failure or a comparison.** NFR-010's regex covers `behind`, `missed`, `failed`, `streak`, `owe`, `only \d of`, `sorry`, `oops`, `you failed`. **The design's copy table in §7.5 is the thing the gate is checked against**, and the build runs the regex over it. This includes the *button labels*: "Try again" is allowed; "Retry failed" is not.
5. **A plant that dies, wilts, withers, or turns brown.** FRD FR-006 requires that no plant be deleted, withheld or reset as a consequence of a missed day. Habit research §6.3: "The garden never dies" **[SOURCED 1]**. There is no dead sprite in the asset budget (§11.6) — not because it is hidden, but because **it does not exist**.
6. **An empty plot that reads as a failure.** The `empty` variant is *tilled soil* with a plank reading "Plant here". Never a dashed grey rectangle, never a hollow circle, never a "no plant yet" in the negative. A plot with nothing in it is a plot with room in it.
7. **A locked plot.** An unopened plot is lawn, and the next one is a small sign with a price (§6.31). Never a padlock, never a fence, never a row of greyed-out plots, never "LOCKED", never a counter of how many are left. FRD R-16 opens plots in order for coins; the yard must look like there is room, not like something is being withheld.
8. **Any rarity tier, "rare" banner, sparkle, or loot-box shimmer on a plant.** Every kind is reached in a fixed order for a fixed price (FRD R-08, R-31), and a recipe always makes the same plant. The UI must not *imply* otherwise: no glow, no different border, no colour-coded tier, no sound that fires only for a new kind, no mystery box. The shop's plain word "New" and the craft bench's "Something new" say that she has not seen a thing yet; they never say it is rare.
9. **A comparison between two people.** No "she is ahead of you", no side-by-side, no "your partner's garden", no second person's presence in the UI at all. FRD R-19 and research §8.2: the partner sees the garden, never the habits, and the interface must not make him a comparator **[SOURCED 1]**.
10. **A countdown, a timer, or a "time remaining".** No "blooms in 2 days", no "shop restocks in", no "wish ends in", no clock on wet soil. The soil says "More tomorrow." and the season shows its name, not how many days remain. Habit research §6.5 forbids deadlines; FRD R-31 forbids timed and limited offers.
11. **A notification badge with a count, or a dot that nags.** No number on a bar button, no "3" on the bag, no dot on the shop when she can pay for something. The one dot in the product is on Goals while his bouquet is ready to give (FRD FR-160): it marks a thing she has finished, it does not blink, and it goes when she gives the bouquet or the flowers are used.
12. **A reward moment that takes over.** No full-screen card, no modal "You earned…", no confetti, no fanfare, no "tap to collect", no toast that says "Nice!". The answer to an action is on the thing she touched and in the purse, brief, and then it is over (§8.1, §8.4). The temptation is strongest at a first craft and at the last goal; both get the same bloom as any other.
13. **Any habit name, balance or count on SC-04.** NFR-011, FRD FR-085. The partner's page has *fewer* words than the owner's, not more.
14. **A habit checklist, a to-do list, or a "log" tab.** The twelve habits are buttons she presses to tell him, in a sheet that opens from him; they are not rows with checkboxes on the garden, they have no "0 of 12" above them, no "all done" state and no history. FRD R-23 has her tell him, not tick a list.
15. **A hue that means two different things.** `--color-brand` means *the thing you can act on, and a thing you did* — buttons, the focus ring, a habit told; it is never decoration. `--color-alert` means *something did not go through, here is the retry*, and for a moment *that number is short*. `--color-quiet` means *not yet*. No token is reused across meanings, because a token that means two things makes the interface ambiguous.
16. **Pure black, pure white or pure red anywhere.** NFR-009, absolute, including the sprites' own palettes (§3.3). The build scans the token file, every sprite PNG's palette, and the emitted document.
17. **A colour-mix or gradient that puts text on an unmeasurable background.** The yard's ground is *behind* nothing that is text — the words on the yard sit on their own flat boards (`--color-sign-plank`), and every other piece of text sits on a **flat** surface, so every contrast ratio in §3.6 and §3.10 is a real, computable number.
18. **A `filter`, a `blur`, or a sub-pixel transform on the sprite layer.** NFR-012 forbids them, and the build asserts their absence on `.garden-sprite`. A blur on pixel art is a lie about the medium; a drop-shadow on a sprite is a sticker.
19. **An empty state that explains nothing.** Every empty list says in one line how it fills (§7.6), and the empty garden has him saying where to start. FRD SC-01/empty requires "no empty-state shame"; the test is that a first-time player is never looking at a screen with nothing to tap and no sentence.
20. **A UI that implies the garden can be lost.** No "your garden will be deleted", no countdown on a plant's life, no "this plant expires". Nothing in this product has a lifespan.
21. **A box around a plot.** A border, a card, a dashed outline, a halo or a raised tile behind a plot makes it a form field laid on the lawn. The owner's first correction: plots are soil cut into grass, and every state is a change of ground (§6.2).
22. **A collection meter.** "12 of 33 found", empty silhouettes of kinds she has not grown, a progress bar across the carousel, a count on the note, a list of unfound recipes as question marks. Each is a completion target drawn over the collection; the carousel and the recipe list show only what she has (§6.26, §6.34). The goals sheet is where "2 of 3" lives, in words, for the goals she chose to look at.
23. **A figure that judges.** Her figure cheering a tap, slumping on an empty day; his figure waving at a bloom, turning away, or saying anything about a day she told him nothing. He speaks fixed lines that are the same warmth for one habit or twelve (FRD R-25, R-28); a figure with moods would be a streak with a face.
24. **Anything at the dog house that implies a missing dog.** No bowl, no name board, no lead, no empty bed inside. The dog house is scenery with a flower box; the dog is a later feature, and a waiting bowl would be a loss drawn into the yard.
25. **A notice board or a dashboard panel in the scene.** Information lives in the things a farm would have: the season on the house, a name on each plank, a vase on his table. The purse and the bar are two plain strips at the edges, and neither grows a second row, a chart or a "today" summary.
26. **A price that moves, an offer, or a second way to pay.** No sale, no bundle, no "today only", no crossed-out price, no ad, no real money, no way to buy water or hearts with coins. FRD R-31 and FR-134. The tuning numbers are fixed, and the shop is the same shop every day.
27. **A total earned, a best day, or a history.** The purse shows what she has now. There is no "coins earned this week", no lifetime hearts, no chart, and no list of past days (FRD R-31, FR-040). Spending is never shown as a loss, and a balance is never compared with yesterday's.
28. **A tutorial that blocks.** No scrim with a cut-out, no forced tap, no "next" button, no disabled controls while he explains. He says one line and an arrow points; she can do anything else, and can skip his tips (FRD R-36).
29. **Any favour's words in the design, the code or the bundle.** The titles, prices and phone lines of the favours are private and are loaded at run time (FRD R-33). No mock-up, fixture, screenshot or copy table may contain one; this document writes "the favour's title" wherever one would appear.
30. **Anything that ages.** A wish that expires, a ticket that changes colour after a week, a flower in the bag that wilts, a bouquet in the vase that droops, a seed that must be planted by a date. Nothing in her bag or her yard has a lifespan (FRD R-04).

**A note on destructive-action confirmation.** The only destructive action outside the game is **"Revoke link"** in the settings sheet, which ends the partner's access. It is destructive, it is not easily undone (the link is gone and must be rotated), and it affects *another person*, so it carries a confirmation. **"Rotate link"** does not: it issues a new link and revokes the old, which is what the owner asked for by tapping it, and the sheet says afterwards that the old link no longer works. **[INFERENCE]** "Revoke link" is the one place where a separate confirmation dialog is right, and its copy is **"Revoke the link? Anyone using it will lose access to the garden."** — a statement of the consequence, in the future tense, with no alarm.

**And one confirmation that is not about destruction.** Picking a favour asks once (§6.38), because it spends hearts on something real and sends a message to another person's phone. The craft bench has the game's other confirm step: two picked flowers show what they make and what it costs, and nothing is used until she presses Craft (FRD R-09, FR-144). Nothing else confirms (FRD R-23): buying, planting, watering, gathering and painting are one tap each, and a habit told by mistake is untold by the same tap.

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
| `<family>-<kind>.png` | 21 | 4 frames, 32 × 32 | 128 × 32 | Seven shop families × three kinds; seedling, sprout, bud, bloom |
| `<crafted-kind>.png` | 12 | 4 frames, 32 × 32 | 128 × 32 | The twelve crafted plants, e.g. `lantern-bell.png`; hand-drawn, one silhouette each (§11.5) |
| `plot-soil.png` | 1 | 4 frames × 6 rows, 40 × 32 | 160 × 192 | One row per bed, so no two ragged edges match. In order: tilled and dry, watered with glints, the wildflower ring (an overlay for a plant in bloom), and one spare frame |
| `ground-<season>.png` | 4 | 1 tile | 64 × 64 each | One seamless lawn tile per season |
| `path.png` | 1 | 4 columns, 22 × 72 | 88 × 72 | The sand path, one column per season, repeating downward |
| `house.png` | 1 | 2 frames | 256 × 80 | Walls and door, without the roof; windows dark, windows lit |
| `roof-house.png` | 1 | 6 frames, 128 × 36 | 768 × 36 | The house roof in the six paint colours |
| `roof-garden.png` | 1 | 6 frames, 96 × 20 | 576 × 20 | The porch roof and the dog house roof, drawn together, in the six paint colours |
| `porch.png` | 1 | 2 frames, 52 × 52 | 104 × 52 | Porch, bench, table, railing; lamp dark, lamp lit |
| `doghouse.png` | 1 | 1 frame | 44 × 42 | Without its roof; a flower box; no bowl, name or lead |
| `lantern-post.png` | 1 | 3 frames, 16 × 48 | 48 × 48 | Unlit, lit, lit bright (the pulse) |
| `name-plank.png` | 1 | nine-slice | 32 × 16 | The plank board behind a plant's name |
| `plot-sign.png` | 1 | 2 frames, 24 × 24 | 48 × 24 | The next plot's sign: plain wood, and leaf green when she can pay |
| `season-sign.png` | 1 | 1 frame | 32 × 32 | A blank board; the season's word is real text |
| `collection-note.png` | 1 | 1 frame | 32 × 32 | Paper, pin, twine; his page only |
| `season-props.png` | 1 | 8 props, 32 × 32 | 256 × 32 | Wildflowers, leaf piles, snow caps |
| `vase.png` | 1 | 2 frames, 16 × 16 | 32 × 16 | His mug alone, and the vase beside it; the flower heads come from the plants' own bloom frames |
| `purse-icons.png` | 1 | 16 icons, 16 × 16 | 256 × 16 | Drop, coin, heart; the five bar icons; help and the two sound states; the ribbon bow, a tick, a seed packet, a petal and a water sprite |
| `guide-arrow.png` | 1 | 2 frames, 12 × 12 | 24 × 12 | Pointing down, pointing left |
| `owner-avatar.png` | 1 | 21 frames, 16 × 32 | 336 × 32 | Idle, blink, walk down, up and sideways (mirrored for the other side), watering, the four coming frames (bubble and footprints: tail up on either foot, tail down on either foot) |
| `owner-avatar-lantern.png` | 1 | 21 frames, 16 × 32 | 336 × 32 | The same moves with a hand lantern, watering included, and the four night coming frames |
| `partner-avatar.png` | 1 | 5 frames, 16 × 32 | 80 × 32 | Seated, blink, mug lift, sip |

**Total: 56 sprite sheets** (33 plant sheets and 23 scene sheets). Each is a palette-indexed PNG and each plant sheet is loaded **lazily** — a kind's sheet is fetched when it first appears in her yard, her bag or the shop. The scene sheets load with the yard.

**What the economy revision changed.** The 36 tinted hybrid sheets and the twine ring of the earlier loop are gone. Twelve crafted sheets, two roof sheets, the plot sign, the vase, the icons and the guide's arrow are new. The roofs were split from the house, the porch and the dog house so that six colours cost two thin sheets and not eighteen whole buildings. `docs/SPRITE-BRIEF.md` still describes the earlier set and has to follow this table.

**The frame order within a plant sheet is fixed**: `seedling`, `sprout`, `bud`, `bloom`, left to right. FRD R-01 fixes the four names and their order, so the sprite frame index *is* the stage index.

**The base line.** Every plant sprite stands on a soil mound in the **bottom 2 px** of the tile, its stem in the middle, so placing it on a soil patch needs no per-sprite offsets: one position serves them all (§6.3). **[INFERENCE]** The stem's base must be the same pixel row in all 33 plant sheets, or the plants will look like they stand at different depths.

**Dropped from the first pass.** The pixel-font atlas (§11.4), the bordered plot-bed strip and the ground gradient strip.

### 11.3 The twelve plots

FRD R-16 fixes the plot set, the order they open in and their prices. The design fixes the geometry and the look. The ids are numbers and name nothing (FRD §10 Q11).

| Plot id | Row, side | Opens for |
|---|---|---|
| `plot.01` | 1, left | 10 coins |
| `plot.02` | 1, right | 15 coins |
| `plot.03` | 2, left | 15 coins |
| `plot.04` | 2, right | 20 coins |
| `plot.05` | 3, left | 30 coins |
| `plot.06` | 3, right | 45 coins |
| `plot.07` | 4, left | 60 coins |
| `plot.08` | 4, right | 80 coins |
| `plot.09` | 5, left | 100 coins |
| `plot.10` | 5, right | 130 coins |
| `plot.11` | 6, left | 160 coins |
| `plot.12` | 6, right | 200 coins |

**Six rows of two, either side of the path, in plot-id order.** She starts with none open and his sixteen coins (FRD R-36), so the first plot is at the front door and each one she opens is a new patch further down the path — the Valheim biome-unlock rhythm the research asks for, "each new plot is a new visual region of the same world" **[SOURCED 1]**. No plot belongs to a habit or to a plant family (FRD R-07): any seed goes in any open plot.

**A plot's place never moves.** Opening a plot changes its ground from lawn to tilled soil and nothing else. **[INFERENCE]** A yard whose layout reshuffles is a yard she has to re-learn.

**How the plot states differ.** They must be distinguishable at a glance, without colour, and without any of them looking like a failure:

| State | Ground | Plank | Sprite |
|---|---|---|---|
| `unopened` | **the season's lawn** | none | none |
| `next` | lawn | none; the `PlotSign` with its price | the sign |
| `empty` | freshly tilled soil, furrowed | "Plant here" | none |
| `thirsty` | dry soil | the plant's name and its drops | the plant's sprite |
| `watered` | **watered soil**, darker, with light glints | the plant's name and its drops | the plant's sprite |
| `in-bloom` | soil **with a ring of small wildflowers** | the plant's name | the plant's bloom |

**An unopened plot must look like *the rest of the lawn*.** It is the season's grass and nothing more; only the next one carries a sign. **There is no padlock, no fence and no stake on every future plot**, because a row of markers is a row of things she has not done yet. **[INFERENCE]** The absence of soil and of a plank is the second channel: an unopened plot has nothing in it to name.

**The pending dot is drawn in the DOM, not in the sheet.** An in-flight write shows the result's own frame with the small breathing dot on the plank (§6.4), so `plot-soil.png` needs no `pending` frame.

### 11.4 No pixel text

**Every word in the product is real text.** The first pass drew two strings in a bitmap face — the season word and the plant names — on the reasoning that words inside the picture should be part of the drawing. The owner's review reversed that: the planks, the season sign and the collection note are drawn in pixels, and the words on them are DOM text in `--font-sans`, `ui-rounded` first (§5.1).

**What real text buys.** It stays sharp at any browser zoom, and all of it but the planks follows the reader's text-size setting (§9.8); it is announced by a screen reader without an `aria-hidden` twin; it is selectable and translatable; it stays crisp at every rung of the scale ladder and at any device pixel ratio; and it costs no atlas and no string-to-glyph map.

**How it is made to belong to the picture.** The board under each word is a pixel sprite, drawn in the shared palette with a colour outline and the yard's top-left light. The text sits on that board in `--color-sign-ink`, at the plank's size (`max(11px, 4 art px)`) on the planks and at a type-scale size on the season sign and the note, and at night the boards stack above the tint so their words stay at full contrast (§3.10). A rounded system face at weight 700 reads as painted lettering on a board. **[INFERENCE]**

**The rule for the art.** No sheet in §11.2 contains a letter, a digit or a glyph that stands for a word. The build cannot read a sprite's meaning, so this is an art-review rule, recorded in the sprite brief's do-not-draw list.

### 11.5 The kinds and the crafted plants

**The order of kinds** is FRD R-08's, reproduced exactly (§3.8): marigold → french, african, signet; bluebell → english, spanish, woodland; foxglove → purple, white, pink; border flower → lavender, wild foxglove, cosmos; tomato → beefsteak, cherry, brandywine; iris → violet, yellow, white; sunflower → giant, dwarf, chocolate. A family's first kind is in the shop from the start and each next kind is on sale once the one before it has bloomed.

**The twelve crafted plants** are FRD R-10's, one per recipe. A recipe takes one gathered flower of each of two families, of any kind, and always makes the same plant:

| Crafted plant | Made from |
|---|---|
| Lantern bell | marigold + bluebell |
| Ember spire | marigold + foxglove |
| Honey pumpkin | marigold + tomato |
| Sunset fan | marigold + iris |
| Moonflower | sunflower + bluebell |
| Pinwheel | sunflower + foxglove |
| Berry tree | sunflower + tomato |
| Peacock bloom | sunflower + iris |
| Weeping wisteria | bluebell + foxglove |
| Bubble cactus | bluebell + tomato |
| Butterfly orchid | foxglove + iris |
| Heart vine | tomato + iris |

**Each crafted plant has a sheet of its own.** The earlier loop derived a hybrid's colour as an OKLCH midpoint of its two parents and tinted the family's art with it, which gave 36 sheets that differed only in hue. A crafted plant is a different plant — a pumpkin, a cactus, a small tree — so it is drawn: four frames in the shared palette, on the shared base line, with a silhouette no shop plant has. The economy prototype's twelve silhouettes are the starting point for the art.

**Two rules for the art.** A crafted plant borrows one hue from each of the two families it is made from, so that it reads as theirs without a label. And it is no bigger, brighter or more detailed than a sunflower: it is new, not better. **[INFERENCE]** The first rule is what the midpoint formula was for; the second is what keeps a recipe from reading as a rarity tier (§10).

**The border flowers do not craft.** No recipe takes a `perennial` flower (FRD R-10). The craft bench says so in the same words it uses for any pair that is not a recipe: "Those two do not mix. You keep both flowers."

**The names in the interface.** A shop kind is named kind first, family second — "French marigold", "Giant sunflower" — except where the kind is the whole name: "Lavender", "Cosmos", "Wild foxglove". A crafted plant has its one name. The same name is used on the plank, in every list, in the toast, in the accessible name and in the push.

### 11.6 The asset budget

**NFR-006: all sprite sheets and audio together ≤ 2 MB, each individual asset ≤ 200 KB.** NFR-005: the app shell's JavaScript ≤ 300 KB gzipped, excluding lazily-loaded sprite and audio assets.

**The arithmetic.**

| Asset class | Count | Bytes each | Total | Against the ceiling |
|---|---|---|---|---|
| Shop plant sheets | 21 | ~3.5 KB | **74 KB** | — |
| Crafted plant sheets | 12 | ~3.5 KB | **42 KB** | — |
| Ground sheets | 4 | ~6 KB | **24 KB** | — |
| `path.png` | 1 | ~1 KB | **1 KB** | — |
| `house.png` | 1 | ~10 KB | **10 KB** | — |
| Roof sheets (house; porch and dog house) | 2 | 8 + 4 KB | **12 KB** | — |
| Figure sheets (owner, owner with lantern, partner) | 3 | 5.5 + 5.5 + 2 KB | **13 KB** | — |
| `plot-soil.png`, `porch.png`, `season-props.png` | 3 | 3 + 3 + 4 KB | **10 KB** | — |
| Small props (dog house, lantern post, plank, season sign, note) | 5 | ~0.6 – 1.5 KB | **5.5 KB** | — |
| New small sheets (plot sign, vase, icons, guide arrow) | 4 | ~0.3 – 1.5 KB | **2.5 KB** | — |
| **Sprite subtotal** | **56** | — | **≈ 194 KB** | **9.5 % of 2 MB** |
| Audio: planting, watering, blooming, telling, arriving, crafting | 6 | ~4 KB | **24 KB** | — |
| **Total sprites + audio** | **62** | — | **≈ 218 KB** | **10.6 % of 2 MB** |
| Largest single asset | — | — | **`house.png`, ~10 KB** | **5 % of the 200 KB per-file cap** |

**Projected total: 218 KB**

**[INFERENCE]** The estimates are computed from pixel counts, and the build checks the sum and the ceiling:

```
A palette-indexed PNG of hand-drawn pixel art with large flat regions
compresses to roughly 0.7 bytes/pixel at the shared 64-colour palette.

  plant sheet   128 × 32 =  4 096 px  →  ~3.5 KB   × 33  = 116 KB
  ground sheet   64 × 64 =  4 096 px  →  ~6 KB     ×  4  =  24 KB
  path           88 × 72 =  6 336 px  →  ~1 KB     ×  1  =   1 KB
  house         256 × 80 = 20 480 px  →  ~10 KB    ×  1  =  10 KB
  roofs         768 × 36, 576 × 20    →  12 KB     ×  2  =  12 KB
  figures       336/336/80 × 32       →  13 KB     ×  3  =  13 KB
  soil, porch, props                  →  10 KB     ×  3  =  10 KB
  five small props                    →  5.5 KB    ×  5  =   5.5 KB
  four new small sheets               →  2.5 KB    ×  4  =   2.5 KB
  ─────────────────────────────────────────────────────────────
  56 sheets                                              ≈ 194 KB
  6 sounds × 4 KB                                        =  24 KB
  ─────────────────────────────────────────────────────────────
  TOTAL                               ≈ 218 KB of 2 048 KB → 10.6 %
```

**The headroom is still large, and the economy revision gave some back.** The first pass projected 152 KB and the farmyard 277 KB; dropping the 36 tinted hybrid sheets for twelve drawn ones brings it to 218 KB, about a tenth of the ceiling. **[INFERENCE]** Habit research §11 calls the pixel art the highest-cost risk **[SOURCED 1]**, and the arithmetic says again that the *budget* is not the risk; **the risk is the drawing**: twelve crafted plants are twelve new silhouettes to draw by hand, where the hybrids were computed. Spend any further headroom on frames and detail, not on a bigger canvas.

**The sprite palette constraint (NFR-009).** Every sheet is palette-indexed and draws from **one shared master palette of at most 64 colours** — the eight ramp families' steps, the plant colours, her and his clothing and hair, and the near-blacks and near-whites used for outlines and highlights. **The build decodes every PNG and scans its palette for `#000000`, `#FFFFFF` and `#FF0000`, and fails if any is present.** One shared palette keeps the whole yard in one hand: every plant, wall and figure is drawn from the same crayons. **Exception for the placeholders (owner decision, 2026-12-23):** they carry the loop prototype's art, whose petal shades are computed from each variety's colour, so as a set they hold more than 64 colours. The ban on the three pure colours still applies to them, and the real art keeps the limit.

**NFR-005's JavaScript budget is not touched by any of this.** The sheets are fetched by a fixed URL pattern, decoded by the browser, and positioned by CSS. There is no canvas, no sprite-atlas packer and no runtime image compositing in the client (§11.7). The figure's walk is the one per-frame script: while she walks, and only then, one `requestAnimationFrame` callback writes her whole-pixel position and her frame. The reward flights, squashes and petals are Web Animations started from event handlers; the browser runs them and each removes its own element when it ends. Standing still, nothing runs.

### 11.7 The canvas architecture, under NFR-013

**NFR-013: no main-thread task longer than 50 ms while rendering the plant set at the reference garden size** — 1,500 plant rows, with all twelve plots open and planted.

**The architecture decision: the yard is DOM elements with background images, not a `<canvas>`.**

| Option | Verdict |
|---|---|
| One `<canvas>` with a drawn sprite atlas | **Rejected.** Every plant, tile and figure frame is a draw call on the main thread, redrawn whenever anything changes or the figure walks. It makes the plots inaccessible by construction, and NFR-007's tap target a manual hit-test |
| A single composited layer with a CSS `background-position` sprite | **Rejected.** One element is one hit target, so twelve plots are not twelve targets |
| **DOM elements, one per plot and per scene piece, each holding a positioned sprite** | **Adopted.** About 100 DOM nodes; the browser composites them; its own hit-testing and focus order do the accessibility work |

**Why DOM wins here.** The reference garden has 1,500 plant rows — but the yard has **twelve plots** (FRD R-16), one plant each, and a gathered plant is no longer drawn. The screen renders **twelve plants**, not 1,500. The reference size is the data, not the view.

| Quantity | Count | Cost |
|---|---|---|
| Plants on screen at once | 12 | 12 sprite elements |
| DOM nodes per plot | 7 (slot, plot button, soil, plant, plank, water marks, lantern) | 84 nodes at 12 plots |
| Scene nodes | about 20 (ground, house, two roofs, sign, porch, vase, bubble, dog house, plot sign, two figures, two lighting layers, purse, bar) | — |
| Transient nodes in one answer | at most 16 (five reward sprites, five water sprites, eight petals, never all at once) | each removes itself when its animation ends |
| An open sheet | up to about 150 (the shop's 21 rows at seven nodes each) | built when the sheet opens, removed when it closes |

**[INFERENCE]** A full re-layout of about 100 nodes is far inside 16 ms on the reference phone, and a sheet's 150 more is still far inside 50 ms. **There is no worker and no virtualised list**: twelve fixed plots, one short vertical scroll, no atlas maths, and no per-frame script except her walk. The collection carousel is the longest list in the product at 33 cards.

**The figure's walk is a small amount of main-thread work, only while she walks.** One `requestAnimationFrame` callback writes her whole-pixel position and her frame as custom properties on her own element, and it stops the moment she arrives. A walk starts 160 ms after the last `scroll` event, because Safari only gained `scrollend` recently; the listener is registered in a ref callback (no effect hook, invariant 14). **No interval** runs, and nothing runs while she stands still.

**The season and the band are set once per page load.** Each is one attribute on the canvas and one style recalculation of the yard; the plant sprites do not change with either. "Water all" is the heaviest single answer: up to twelve plots change frame and up to twelve animations start in one handler, all on `transform` and `opacity`.

**No CSS filter, no blur, no sub-pixel transform on the sprite layer.** NFR-012 forbids them, and the token file's `.garden-sprite` rule declares `filter: none` explicitly; the build asserts that **no `filter`, `blur` or `backdrop-filter` declaration appears in any rule that matches `.garden-sprite`**. The lighting is a *sibling* blend layer (§6.27), not a filter on the sprites, and the name plank is centred with auto margins, not a translate, so nothing lands between device pixels.

**DPR.** A sprite is drawn at its art size and scaled by an integer factor, so on a DPR-3 phone at 3× each art pixel is a crisp 9 × 9 block of device pixels. There is no sub-pixel resampling anywhere in the chain, which is what NFR-012's "renders at a device-pixel-ratio of at least 2 without smoothing" requires.

### 11.8 The bloom, and the first of a kind

**A bloom is the game's reward moment, and the first bloom of a kind is the one that reaches him (FRD R-22, FRD FR-071).**

**What the owner sees.** The last liter lands, the bud gathers and opens (§8.2), petals in the flower's own colour fall to its soil, the wildflower ring steps in around its base, and its hearts travel to the purse. The `Toast` says it: "French marigold is in bloom. 1 heart for you." The plant then stands in bloom for as long as she likes; a tap opens the sheet to gather it (§7.1).

**The first bloom of a kind is the same motion.** What differs is words and consequences, not spectacle: the toast adds "for the first time", a crafted kind pays three more hearts (FRD R-18), the kind joins the collection, the family's next kind turns up in the shop, and any goal it completes pays its hearts by the same flight. **There is no bigger bloom, no new-kind fanfare and no card to dismiss** (§8.4, §10).

**A first craft is the bench's own moment.** The new plant's bloom is revealed in the result well with one overshoot (§8.2) and the line "You made something new: Lantern bell." It is a picture of what the seed will become; the seed still has to be grown, so the reveal promises and the bloom delivers.

**What the partner sees.** The plant is simply there, on its plot, in bloom, and its card is in his collection. **No animation and no notification on the page** — his page is fetch-on-load (FRD FR-083, stack D-13). He finds out through the **push notification**, sent for a kind's first bloom only: its title is the plant and the event — **"French marigold bloomed"** — and its body is a fixed sentence, **"Something new is in bloom."** No habit, no count, no date (FRD R-22). A bouquet sends **"A bouquet for you"**; a favour sends the app's name and the favour's own line.

---

## 12. FRD conflicts

**Four genuine findings.** One is a conflict of *emphasis* that this design resolves by following the FRD. Three are places where two FRD requirements, read literally, cannot both be met by one rendering, and the design reads them in the sense that satisfies both. **No FRD requirement is relaxed or contradicted by this document.** The four findings of the earlier loop — the plant list, the window count, the farmyard's figures — were settled by FRD amendments on 21 December 2026 or retired with the loop on 24 December; only the first survives.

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

**Cost of the difference.** One sentence pattern across the product's error banners and its "cannot" toasts, and a slightly indirect English. The alternative — asking the FRD to widen its regex — would have been a worse outcome, because the regex is the only thing standing between a well-meaning implementation and a guilt machine.

### FRD-CONFLICT-2 — FR-018's "marks, not a fraction" vs. NFR-024's accessible name

**The conflict.** FRD FR-018 requires a growing plant's liters to be shown "as marks and not as a fraction or a bar". NFR-024 requires each plot to be exposed to assistive technology with a name that gives the plant and its stage, and WCAG SC 1.1.1 requires a text alternative for the marks. A row of drops has no text alternative that is not, in words, a fraction.

**The resolution.** FR-018 is read as a rule about what is *drawn*, which is where its reasoning lives: a fraction or a bar on the yard is a quota. The visible rendering is drops only — one per liter, filled or hollow — with no digits on the plank. The text alternative is **"1 of 2 liters"**, in the plot's accessible name and nowhere on the screen. The shop and the bouquet card state a plant's need in words ("4 liters", "2 liters to go") because there they describe a thing to choose, not a plant being scored.

**Cost of the difference.** A screen-reader user hears a count that a sighted user sees as shapes. The alternative — an accessible name with no liters — would leave her unable to tell a plant one liter from bloom from one that needs six, which is the information the marks exist to give.

### FRD-CONFLICT-3 — SC-01/loading's "season label" vs. R-15's season

**The conflict.** FRD §4.2 requires SC-01/loading to render "a skeleton of the yard with the season label". FRD R-15 counts the season from the garden's first day, which the server holds. While the state is in flight the page does not know the season, so it cannot label it. The earlier loop took the season from the calendar, which the page could read by itself.

**The resolution.** The sign is drawn in both loading states, and it shows the season this device saw last: the page keeps the last season word in `localStorage` with her other display preferences and uses it for the ground and the sign until the state lands. On a first visit, or on a phone that has never loaded the garden, the sign is a blank board on spring's lawn. If the season turned since the last visit, the yard cross-fades to the new one when the state arrives (§8.2), as it would for a turn she watched.

**Cost of the difference.** One more key in `localStorage`, holding one of four words, and a loading screen that can be a season stale for under two seconds once every 28 days. The alternative — a skeleton with no ground colour — would flash a neutral yard on every load. The FRD's FR-069 lists what `localStorage` holds; the last season is a display cache and not a preference, and the FRD should name it when it is next revised.

### FRD-CONFLICT-4 — NFR-013's "rendering its plant set" vs. the garden's actual view

**The conflict.** NFR-013 says the main thread SHALL NOT perform a task longer than 50 ms "while the garden is rendering its plant set at the reference garden size", and the reference garden has 1,500 plant rows. FRD R-16 fixes the yard at **twelve** plots, one plant each, and a gathered plant is never drawn again. So the plant set in the *database* is 1,500 at the reference size, while the plant set *on the garden screen* is twelve.

**The resolution.** The requirement is read in the sense that makes it testable: **the garden screen renders twelve plants from a state that was computed from 1,500 rows**, and the 50 ms budget covers building the yard from that state and opening the largest sheet. §11.7 gives the arithmetic. The server sends the owner the open plots, the purse, the stock and what has been found, not the plant history, so the client never iterates 1,500 rows.

**Cost of the difference.** The design commits to a **DOM-element canvas, not a `<canvas>`**, which is a real architectural decision (§11.7) and it is made *because* of this requirement. The cost of the DOM approach is that the node count is bounded by what the browser will lay out — which at a few hundred nodes is nothing — and the benefit is that the tap targets, the focus order and the accessible names come for free.

### What is *not* a conflict, but was checked

- **R-37's "the counter then counts up" vs. FR-175.** Not a conflict: the counter goes up by each sprite's share as it lands (§8.3), so it counts up and never shows a reward before it has arrived.
- **R-37's feedback vs. the first version's ban on bounce and particles.** Not a conflict any more: §8 was rewritten for R-37 and keeps its three limits — no flash, no shake, nothing that repeats until dismissed (FR-176).
- **The shop's "New" vs. R-31's ban on rarity.** Not a conflict: "New" marks a kind she has not grown, every kind arrives in a fixed order for a fixed price, and the word has no effect attached (§6.30).
- **The Goals dot vs. the ban on badges.** Not a conflict: FRD FR-160 asks for it, it carries no number, and it marks something finished (§10).
- **The season's effect vs. NFR-009's colour ban.** Not a conflict: the season changes the ground's hues and props, not the extremes, and the accent is unchanged in all four seasons (§3.7).
- **The clock lighting vs. invariant 1 (no realtime).** Not a conflict: the band is read once on page load and never re-read; there is no timer (§3.2, §6.27).
- **FRD FR-070's "muted by default" vs. the feedback requirement.** Not a conflict: the sound is muted by default and the *visual* feedback is not. NFR-001 and FR-177 measure what is on the screen, and the tap's visible result appears regardless of the audio toggle.
- **The partner's page vs. FRD FR-111's identical empty state.** Not a conflict: the `PartnerGardenFrame` (§6.17) and the `GardenCanvas` are the same component in a different variant, so the identity is structural.
- **The token file's plank-button rules.** Not an FRD conflict, but a known leftover: `design-tokens.css` still carries the `.plot__info` rules of the earlier plank button, and the build still checks them. No component uses them since 26 December 2026 (§6.2: a plot is one button). They are to be removed, with their guard, when the token file is next revised.

---

## 13. Open questions for you

**These were the questions where a missing answer would have changed the design. Each carried a stated default, and all eight defaults have been confirmed — so the table below records decisions. The art-direction review of 21 December 2026 changed four of them (Q1's reasoning, Q2, Q3 and Q4). The economy loop of 24 December 2026 then retired the things five of them were about; each row says so, and keeps its answer so the record is whole.**

**The "Answered" column is the decision. The reasoning column says why that option is the right one, and what the rejected option would have cost.**

**Where an answer moved, the sections it touches were rewritten with it.** The build checks that each question still carries its answer, so the decisions cannot quietly lapse back into questions. The defaults this document set for the economy loop are listed after the table; they are **not** confirmed.

| # | Question | Options | **Answered** | Why it matters |
|---|---|---|---|---|
| **Q1** | **Should the light theme exist at all?** | (a) Both, chosen by the clock; (b) dark-only | **(a) Both, chosen by the clock.** | The first answer kept both themes with dark as the default. The art review went further: the owner found the dark-by-default yard gloomy by day, so the theme now follows the lighting band — light in the morning and day bands, dark at golden hour and night — with a Settings override (§3.2). (b) would have kept the night look all day, which is the look the owner rejected. |
| **Q2** | **Should the "N of the last 7" number appear on the garden screen at all?** | (a) Yes, under each plot; (b) No | **(b) Not on the yard.** | Retired: the rolling window left the product on 24 December 2026 (FRD FR-038 – FR-040), so the number appears nowhere. The answer's reasoning carries over to the liters: the yard shows drops, never a number (§6.5). |
| **Q3** | **Should a plot that is not open yet show a caption?** | (a) Yes, a caption; (b) no caption — plain lawn | **(b) No caption.** | Still in force, and stronger: an unopened plot is plain lawn with no stake, and only the next one carries a sign with its price (§6.31, §11.3). |
| **Q4** | **Should the wind-down panel show "Three plants grew today."?** | (a) Yes, as specified; (b) no number at all | **(b) No number.** | Retired: the evening panel and its hour left with the earlier loop (§6.19). "Water all" now reports one sentence with its own counts (FRD FR-177), which is an action's result and not a summary of her day. |
| **Q5** | **Should the cross invitation's card be a note, or only the plot's twine?** | (a) A paper note pinned at the top, plus the twine; (b) only the twine | **(a) A note and the twine.** | Retired: crossing was replaced by crafting at the bench (§6.10), which she opens herself from the bar. There is no invitation. |
| **Q6** | **Should the hybrid's +0.045 chroma bump be there at all?** | (a) Yes, as specified; (b) no bump — a pure midpoint | **(a) Yes.** | Retired: no colour is computed now. The twelve crafted plants are drawn (§11.5). |
| **Q7** | **Should the audio toggle's hint sentence exist?** | (a) Yes; (b) no hint | **(a) Yes.** | It is the only place the product tells her what she gets by turning a setting on. With six sounds the hint now reads "Off by default. Turn it on for the sounds of the garden." (b) would leave a bare "Sound" switch. |
| **Q8** | **Should the plots sit in plot-id order from the house outward?** | (a) Yes, as specified; (b) reorder by family or by what she opened | **(a) Yes.** | Still in force. The reason changed: plots now open in id order for coins (FRD R-16), so the id order is the order she meets them in. No plot belongs to a habit or a family. |

**Design defaults set in the economy revision of 26 December 2026.** The FRD fixes the rules; these are the choices of form this document made without asking. Each is cheap to change, and each should be confirmed or changed before M2.

| # | Default | The alternative |
|---|---|---|
| D1 | On her page the collection is the last part of the Bag; the porch note stays on his page only (§6.25, §6.26). | Keep the note on both pages. |
| D2 | The purse counts up in at most five steps, one for each sprite that lands (§8.3). | One step per coin or heart, however many. |
| D3 | The loading screen shows the season this device saw last (§12, FRD-CONFLICT-3). | A blank sign on every load. |
| D4 | His bouquet flowers are marked with a ribbon bow and the words "for him" (§6.33). | A heart, as the prototype has. |
| D5 | Six sounds, with one small click for any reward arriving (§8.6). | The prototype's sounds as they are, or the earlier three. |
| D6 | A tap that can do nothing gets the same plain pill as a tap that worked, for two to three seconds (§6.22). | An alert-coloured pill. |
| D7 | A chip she cannot pay from shows its number in the alert colour for about a second; nothing shakes (§6.29). | No reaction beyond the toast. |
| D8 | The bouquet's push body is "It is on the table." (§7.5). | Another fixed sentence. |
| D9 | "Water all" sits above the bar and appears only when more than one plant can take a liter (§7.1). | Always shown. |
| D10 | A favour's confirm step opens in place in its row, and the craft bench's is its Craft button; neither is a dialog (§6.10, §6.38). | A dialog for each. |
| D11 | The twelve crafted plants are hand-drawn sheets; no colour is computed (§11.5). | Tint family art, as the earlier hybrids did. |
| D12 | No haptics (§8.6). | A short buzz on a bloom, on Android only. |

**Questions the FRD already answered, which this document does not re-open.** FRD §10 holds the owner's decisions, Q1 to Q27. The earlier ones this document depended on — the KDF, the passphrase strength, the export's contents — stand as answered on 20 December 2026. Two belonged to the earlier loop and nothing here depends on them now: the evening hour, and the hybrid colour table that this document once supplied. Q17 to Q27 are the economy loop's decisions, and §6 to §8 follow them.

---

## 14. Bibliography

All URLs accessed **20 December 2026**; rechecked for the art-direction revision on **21 December 2026**.

1. **HABIT-RESEARCH.html — Habit research and game design review for a cozy garden-and-dog habit tracker.** <research/habit-research/HABIT-RESEARCH.html> — the sibling document in this repository, cited by path. Sections cited: §2 (habit formation, self-determination theory, reward timing), §3 (why the clicker loop fails), §4 (the habits), §5 (the reward system, the dog, the figures, the seasons), §6 (the seven anti-patterns), §7 (cozy design principles, the palette and material direction), §8 (the two-player feature), §10 (the daily loop), §11 (the risk register).
2. **STACK-RECOMMENDATION.html — Dogwood Grove tech stack recommendation.** <research/stack-research/STACK-RECOMMENDATION.html> — the sibling document in this repository, cited by path. Sections cited: §2 (requirements C1–C18), §6 (the final stack), §11 (the decisions D1–D13, and D-11's explicit provisionality for the canvas).
3. **FRD.html — Dogwood Grove Functional Requirements Document (MVP).** <research/frd/FRD.html> — the sibling document in this repository, cited by path. Sections cited: §3 (the 37 product rules), §4 (the ten screens and 40 states), §5 (the 154 functional requirements), §6 (the 28 non-functional requirements), §7 (the data model), §8 (the protocol), §9 (the four constraint collisions), §10 (the 27 owner decisions), §11 (the proposed additions).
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
| All 40 FRD screen states have a specified rendering | Every `SC-##/<state>` in FRD §4.2 must appear in §7 as a state-table row |
| No screen state is mentioned that the FRD does not define | The set of `SC-##/<state>` strings anywhere in the source is compared against the FRD's list |
| All 10 screens are specified | Every `SC-##` appears in §7 |
| Every component has a purpose, a "used by", and variants or states | 42 component specs, each with a `**Purpose.**` line, a `**Used by.**` line, a states or variants block, and a minimum body length |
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
| The plank's hit area is at least 44 × 44 at every scale | Computed from `.plot__info` at 2×, 3× and 4×. This guards a rule no component uses since the economy revision (§12); it stays until the token file is revised |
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
| No SC-04 string names a habit or holds a number | The SC-04 rows of the copy table are checked against all twelve habit display names and ids, and for digits |
| Every line he speaks has eight words or fewer | The rows of the copy table whose surface starts "His line" are split into lines and each is counted (FRD R-25) |
| No external resource in the output | The emitted document is scanned for a font CDN, an external stylesheet, an external script and an external image |

**The build is a guard, not a formatter.** A build that produces a plausible-looking but wrong document is worse than a build that fails.
