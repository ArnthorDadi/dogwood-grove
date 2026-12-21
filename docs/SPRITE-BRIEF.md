# Sprite brief — Dogwood Grove

The art brief for the pixel sprites, the pixel font, the bed strips and the
three sounds. This document is the production contract for whoever (or whatever)
draws them; the design document
([`research/design/UI-UX-DESIGN.html`](../research/design/UI-UX-DESIGN.html),
§11, §3.8, §8.6, §9) is the authority for the look and the numbers.

**Why this is written down.** The research calls the pixel art the highest-cost
risk in the project (habit research §11). The arithmetic in design §11.6 says
the *budget* is not the risk — 152 KB against a 2 MB ceiling — so the risk is
that the art is not charming enough, and that risk is not measurable in
kilobytes. The only way to find out cheaply is the **real-art prototype gate**
(§6). No production run of the remaining real sheets starts until that gate passes.

**Placeholders first, real art last (owner decision, 2026-12-20).** The app is
built against **programmatic placeholder sheets** (§6.0) that obey every hard rule
in §2: names, dimensions, frame order, stage heights, palette. The real art
replaces them file for file as the **last step of M4, before the reveal**
([`MILESTONES.md`](MILESTONES.md)). Because the files are drop-in replacements, no
code changes when the real art lands. Dogwood Grove is a surprise, so she never
judges a sprite before the reveal: the developer judges the gate, and her verdict
comes in M5.

---

## 1. What is being made

**61 sprite sheets and 3 sounds.** Every sheet is a palette-indexed PNG,
4-bit or 8-bit, with a transparent background, authored on a **32 × 32 px tile**.

### 1.1 Plant sheets — 57

Each plant sheet is a **4 × 1 horizontal strip**: 128 × 32 px, frames left to
right in the fixed order **`seedling`, `sprout`, `bud`, `bloom`**. The frame
index is the stage index (FRD R-01).

**18 core family-variety sheets** (six core families × three varieties):

| Family | Variety order (FRD R-08) | Files |
|---|---|---|
| `foxglove` | purple, white, pink | `foxglove-purple.png`, `foxglove-white.png`, `foxglove-pink.png` |
| `sunflower` | giant, dwarf, chocolate | `sunflower-giant.png`, `sunflower-dwarf.png`, `sunflower-chocolate.png` |
| `bluebell` | english, spanish, hybrid | `bluebell-english.png`, `bluebell-spanish.png`, `bluebell-hybrid.png` |
| `tomato` | beefsteak, cherry, brandywine | `tomato-beefsteak.png`, `tomato-cherry.png`, `tomato-brandywine.png` |
| `marigold` | french, african, signet | `marigold-french.png`, `marigold-african.png`, `marigold-signet.png` |
| `iris` | violet, yellow, white | `iris-violet.png`, `iris-yellow.png`, `iris-white.png` |

**3 perennial sheets** (the bonus family):

`perennial-lavender.png`, `perennial-foxglove.png`, `perennial-cosmos.png`

**36 hybrid sheets** — one per unordered pair of varieties within a core
family (FRD R-12), including the same-variety pairs. Naming:
`<family>-hybrid-<first>-<second>.png`, the two varieties in the family's own
order (the same order as the FRD table above).

- **foxglove** — `foxglove-hybrid-purple-purple.png`,
  `foxglove-hybrid-purple-white.png`, `foxglove-hybrid-purple-pink.png`,
  `foxglove-hybrid-white-white.png`, `foxglove-hybrid-white-pink.png`,
  `foxglove-hybrid-pink-pink.png`
- **sunflower** — `sunflower-hybrid-giant-giant.png`,
  `sunflower-hybrid-giant-dwarf.png`, `sunflower-hybrid-giant-chocolate.png`,
  `sunflower-hybrid-dwarf-dwarf.png`, `sunflower-hybrid-dwarf-chocolate.png`,
  `sunflower-hybrid-chocolate-chocolate.png`
- **bluebell** — `bluebell-hybrid-english-english.png`,
  `bluebell-hybrid-english-spanish.png`, `bluebell-hybrid-english-hybrid.png`,
  `bluebell-hybrid-spanish-spanish.png`, `bluebell-hybrid-spanish-hybrid.png`,
  `bluebell-hybrid-hybrid-hybrid.png`
- **tomato** — `tomato-hybrid-beefsteak-beefsteak.png`,
  `tomato-hybrid-beefsteak-cherry.png`,
  `tomato-hybrid-beefsteak-brandywine.png`, `tomato-hybrid-cherry-cherry.png`,
  `tomato-hybrid-cherry-brandywine.png`,
  `tomato-hybrid-brandywine-brandywine.png`
- **marigold** — `marigold-hybrid-french-french.png`,
  `marigold-hybrid-french-african.png`, `marigold-hybrid-french-signet.png`,
  `marigold-hybrid-african-african.png`,
  `marigold-hybrid-african-signet.png`, `marigold-hybrid-signet-signet.png`
- **iris** — `iris-hybrid-violet-violet.png`, `iris-hybrid-violet-yellow.png`,
  `iris-hybrid-violet-white.png`, `iris-hybrid-yellow-yellow.png`,
  `iris-hybrid-yellow-white.png`, `iris-hybrid-white-white.png`

**Hybrids are derived art, not hand-drawn art.** No hybrid is drawn separately:
each hybrid sheet applies the family's own four frames with the hybrid's colour
on the flower pixels (design §11.5). This is why the brief requires a
**colour-keyed flower region** — the petals of each family's art are a single
flat palette colour, so the build/render can remap them to the hybrid colour.
If the tint rule works, the 36 hybrid sheets are generated; see §3.4 for the
formula. The 36 files still exist in the manifest and the asset budget
(their measured size counts toward NFR-006).

### 1.2 Utility sheets — 4

| File | Size | Frames | Notes |
|---|---|---|---|
| `plot-bed.png` | 160 × 32 | 5 × 32 × 32 | The bed strip. Order: `empty`, `locked`, `done-today`, `pending`, `in-flower` (design §11.2). |
| `pixel-font.png` | atlas | 5 × 7 cells | The bitmap face: `A–Z`, `a–z`, `0–9`, space, `.`, `,` (design §11.4). |
| `ground.png` | 1 × 64 | vertical strip | The sky-to-moss ground gradient, tinted per season. |
| `cross-ring.png` | 96 × 32 | 3 × 32 × 32 | The invitation ring in its three states (design §11.2, §6.10). |

> Working filenames for the four utility sheets are fixed here; the sprite
> implementation ticket may rename them only with a matching update here and in
> the manifest.

### 1.3 Sounds — 3

Design §8.6. All short, wood/soil-flavoured, **no reward jingle**, **muted by
default** (FRD FR-070), **no haptics**.

| Sound | Trigger | Character |
|---|---|---|
| `planting` | The tap | A soft soil press and a single short wooden knock. ~180 ms |
| `watering` | A stage advance | A short high patter. ~220 ms |
| `blooming` | A plant reaching `bloom` | A soft chime, one note, no reverb tail. ~400 ms |

`public/audio/` is the eventual home; the format is chosen by the
implementation ticket. Each file ≤ 200 KB (NFR-006); target ~4 KB each. There
is **no** sound for a cross beyond the ordinary blooming sound, and no sound is
ever the only channel for an event.

---

## 2. Hard art rules — every sheet, no exceptions

1. **Tile**: 32 × 32 px. No sheet is authored at another size.
2. **Frame order**: `seedling`, `sprout`, `bud`, `bloom`, left to right. Fixed
   by FRD R-01.
3. **Stage heights** (design §11.1, measured): the four stages of a plant are
   **8, 14, 20 and 26 px tall** at 32 px — each stage at least 6 px taller than
   the last, so the stage reads as a silhouette change and not only a colour
   change.
4. **Base line**: the stem's base sits on the **bottom 2 px of the tile**
   (design §11.2). Exactly the same pixel row in every sheet and every frame —
   the plants must not look like they stand at different depths.
5. **Horizontal centre**: every plant is horizontally centred in its tile.
6. **Palette-indexed PNG, 16 colours, the same 16 for every sheet** (design
   §11.6). One shared palette is what makes the garden look like one hand.
   Colours are drawn from the eight token ramps (`research/design/design-tokens.css`).
   **No `#000000`, `#FFFFFF` or `#FF0000` anywhere in the palette or the pixels
   — NFR-009 is absolute.**
7. **Transparent background**, no anti-aliasing, no soft gradients inside a
   sprite — flat palette colours only. **No red**: the palette has none.
8. **No CSS effects restore detail**: the renderer applies `image-rendering:
   pixelated` and no filter, blur or non-integer scale (NFR-012). Art must look
   right at **1×, 2× and 3×** with crisp pixels.
9. **Lazy loading**: sheets are loaded on demand — the owner never downloads a
   hybrid's sheet until the hybrid exists, nor the perennial sheets until she
   has a bonus plant.
10. **Do not draw** a padlock, a grave, a withered/dead stem, a red mark, a
    count, a number, a badge, a sparkle, a confetti, or a "rare" marker
    anywhere. The locked bed is a low fence + marker post, not a padlock
    (design §11.3). Also no **idle sway**, no **harvest-ready glint** and no
    **pest or decline frame**: artists who know farming games add these by
    habit. Idle motion is wanted later, but not in the MVP (owner decision,
    2026-12-21); it would need a design decision against §8.4 first, and a
    reduced-motion fallback.
11. **Light comes from the top-left**, on every sheet. Lit top and left edges,
    darker bottom and right edges, on planks, posts, stems and petals alike.
    One light direction is what makes separate sheets read as one scene
    ([art research](../research/art-research/ART-RESEARCH.md) §2.4, R3).
12. **Outlines are coloured, never black.** A stem or leaf takes a darker
    shade of its own ramp on the shadow side, and the lit side has no outline.
    **Petals get a dark edge on the shadow side** (owner decision, 2026-12-21),
    drawn in **one shared palette entry** that the hybrid remap does not touch,
    so the petal region itself stays one flat colour (§2.2). The prototype uses
    `wood 900` for it (R4).

### 2.1 The 16-colour palette

Design §11.6 names the palette roles: the plant-family colours from the ramps
(moss/sage/wood/clay/sky 400), the accent (`sprout 400` and `sprout 500`), the
field's three, the near-blacks (`wood 950`, `sky 950`, `moss 900`), the
near-whites (`wood 50`, `sky 50`), and the variety hues. **The prototype
(Stage 0) locks the exact 16 entries** in a `palette.json` beside the sprite
source (or the PNG's own PLTE), and every production sheet uses exactly those
16 colours. The palette is recorded with its hexes in the decision record so
the build can scan it:

- 16 entries, no more, no fewer;
- every entry drawn from the token ramps;
- no `#000000`, `#FFFFFF`, `#FF0000`.

### 2.2 The colour-keyed flower region

The hybrid tint rule (§3.4) only works if each family's flower pixels are a
**single flat colour**. So every plant frame that has petals (bloom, and the
bud where the flower shows) paints its petals in one palette entry — the
family's flower colour — and the seedling/sprout frames use the family's leaf
and stem colours. The flower colour arrives late: **none** in seedling and
sprout, **a few pixels at the tip** in the bud, the full petal region only in
bloom (art research R2). The prototype proves the remap on the foxglove family.

### 2.3 Variety colours

From design §3.8 (these are the sheet's own art colours; the shared 16-entry
palette must contain the entries needed to produce them, or the hybrid tint
must map to palette entries):

| Family | Varieties and colours |
|---|---|
| `foxglove` | purple `#7a4a86` · white `#e8e2d0` · pink `#c76a92` |
| `sunflower` | giant `#d8a328` · dwarf `#c08a26` · chocolate `#6b4423` |
| `bluebell` | english `#4a7fb5` · spanish `#3f96b8` · hybrid `#5f86c0` |
| `tomato` | beefsteak `#b8452f` · cherry `#c9543f` · brandywine `#8e4a2c` |
| `marigold` | french `#d18a20` · african `#e0a52c` · signet `#c98a2e` |
| `iris` | violet `#6e56b1` · yellow `#d1bf53` · white `#dddcec` |
| `perennial` | lavender `#8e74b4` · foxglove `#7a4a86` · cosmos `#a86a94` |

Variety is **never signalled** by anything but the colour: no banner, no
sparkle, no "new!", no different border, no sound. (FRD R-08 / design §3.8.)

---

## 3. Per-asset briefs

### 3.1 Plant sheets (`<family>-<variety>.png`, 18 + 3; and hybrids, 36)

- 128 × 32 px, 4 frames, frame order fixed.
- Stage heights 8 / 14 / 20 / 26 px; stem base on the bottom 2 px row; centred.
- Each plant must read as **the same plant** across its three varieties — only
  the flower/variety colour changes. A variety must not look like a different
  species.
- Each family has its own silhouette: foxglove spikes, sunflower tall/flat
  head, bluebell bells, tomato fruit, marigold clusters, perennial lavender/
  foxglove/cosmos shapes.
- The four stages must be distinguishable at 1× (32 px) in a 3-bed grid, and
  at 2× and 3×.
- No frame is a "dead" or "withering" state — the plant never regresses.

### 3.2 `plot-bed.png` (160 × 32; 5 frames of 32 × 32)

Frames in order: `empty`, `locked`, `done-today`, `pending`, `in-flower`
(design §11.2). Per §11.3:

- **empty** — turned furrow / turned soil (clay-tinted at render time); the bed
  already exists and is waiting.
- **locked** — a **low fence and a marker post/stone**, a place that exists and
  is simply not planted yet. **No padlock.** The dashed border is CSS, not a
  pixel — the sprite provides the fence/marker look.
- **done-today** — a flat turned bed; the accent tint for the day is applied as
  a colour-mix in CSS, not baked in, so it tracks the theme. The watered soil is
  one ramp step darker (`clay 900` in the prototype; never a near-black) **plus
  three or four single-pixel light glints** on the furrow tops, so it reads as
  wet and not as a hole, and differs from `empty` by texture as well as value
  (art research R5). Revisit `clay 900` on the phone at night during the gate.
- **All frames**: one row of the darkest soil value along the top inside edge,
  the shadow of the plank rim, so the soil sits inside the bed (R6).
- **pending** — the done-today bed; the caption "sending" marks the in-flight
  write (design §6.2). Keep it visually close to done-today so the optimistic
  state does not jump.
- **in-flower** — a small ring of grass around the bed; the halo for a plant in
  flower is CSS.

Bed states must be distinguishable without colour; none may look like a
failure.

### 3.3 `pixel-font.png` (bitmap atlas)

From design §11.4:

- **Glyph set**: `A–Z`, `a–z`, `0–9`, space, `.`, `,`. Nothing else.
- **Cell**: 5 × 7 grid; capitals 5 × 7; lowercase 5 × 7 (reserved — variety
  names are set in caps); digits 3 × 7; space 3 × 7.
- Integer scales only: 1× (5 × 7 px), 2× (10 × 14), 3× (15 × 21).
- Used for **exactly two strings**: the season word in the `SeasonBanner` and
  the plant's variety name under a bed on SC-01. Everything else is system
  sans, not this font.
- The pixel word is `aria-hidden="true"` and **never the only carrier** of the
  fact: the season and variety are in the accessible name / real text.
- Not a web font, cannot be selected as text.

### 3.4 Hybrid sheets — the derivation

From design §11.5 and FRD R-10. For a pair `(a, b)`:

```
sort the pair in the family's variety order  → (a, b)
if in HYBRID_TABLE → return that colour
otherwise → the fixed neutral HYBRID_FALLBACK (one value for the whole system)

colour(a, b):
  L = (L_a + L_b) / 2
  C = min(C_MAX, (C_a + C_b) / 2 + 0.045)     # the chroma bump — new, not "between"
  H = shortest-arc mean of H_a and H_b
  return oklch_to_hex(L, C, H)
```

- A hybrid's sheet is the family's own frames: the **bloom** frame's petals
  are the hybrid colour; the **bud** gets the hybrid colour; the seedling and
  sprout stay in the family's own colours.
- The chroma bump is bounded so **no hybrid is brighter than the accent** —
  the accent stays the brightest thing on screen.
- The hybrid's display name in the sheet is "Purple-white foxglove" — parents
  in the family's order, hyphenated.
- The 36 files are generated; no hybrid is hand-drawn.

### 3.5 `ground.png` (1 × 64) and the season tint

The ground is a sky-to-moss vertical strip (1 × 64), tinted per season by the
season tokens (design §3.7, §6.1). The canvas's rendered ground is a three-stop
gradient: the season's sky at the top, a mix of sky and field moss at 38 %, and
the field moss at the bottom. Author the strip so that tinting produces that
three-stop look for all four seasons. Both gradient ends must clear 3 : 1
against the page surface (design §6.1).

### 3.6 `cross-ring.png` (96 × 32; 3 frames)

Three frames for the invitation ring's three states (design §11.2, §6.10). It
is a **soft accent ring**, not a badge, not a rarity marker. The ring never
contains a number, a percentage, or a "rare" mark. On SC-04 the ring is
present but not focusable; there is no action attached.

---

### 3.7 Scenery and warm light (owner decisions, 2026-12-21)

The loop prototype's evening scene (lawn, path, edge vines, notice board) is
prototype-only today: the design document has no entry for it yet. The owner's
decisions for when it does:

- **Evening only in the MVP.** A day/night cycle is wanted later. When it comes,
  each time band is a set of token values swapped at once (ground, foliage, sky,
  warm light), chosen and contrast-checked in advance, never a filter or overlay
  (NFR-012; art research R9).
- **Warm light points:** a small lantern on the notice board and lamp posts along
  the path. Static pixels in `wood 200`/`wood 300` with a `wood 900` frame: no
  glow, no flicker, and dimmer than the notice paper so the accent and the bloom
  petals stay the brightest things on screen (R8, R10).
- **Tile variants** (the owner left this to the developer): ground as **two
  16 × 16 grass tiles** composed with a mirror into one 32 × 32 repeat, and the
  edge vine as **three 8 × 32 variants stacked in one 8 × 96 strip**, each
  starting and ending on the same stem column so they join without a seam. One
  utility sheet per texture, so the manifest grows by at most two files of a few
  hundred bytes each; the budget in §5 is not affected.

Each of these needs a design §11 entry before it is produced as a sheet.

## 4. Where files live and how they are named

- **Production sprites**: `public/sprites/<name>.png` → URL `/sprites/<name>.png`.
- **Production audio**: `public/audio/<name>.<ext>` → URL `/audio/<name>.<ext>`.
- Filenames are exact and lowercase: `<family>-<variety>.png`,
  `<family>-hybrid-<a>-<b>.png`, the three perennial files, and
  `plot-bed.png`, `pixel-font.png`, `ground.png`, `cross-ring.png`.
- Sheet frame order is not encoded in the filename — the frame index is the
  stage index.
- The three sounds: `planting`, `watering`, `blooming`.

---

## 5. Budget — a ceiling, not a target

NFR-006: **all sprite sheets and audio together ≤ 2 MB; each individual asset
≤ 200 KB.** NFR-005: app-shell JavaScript ≤ 300 KB gzipped, excluding lazily
loaded sprite/audio assets.

The design's computed estimate (design §11.6):

| Class | Count | Est. each | Total |
|---|---|---|---|
| Family × variety sheets | 21 | ~2.4 KB | ~50 KB |
| Hybrid sheets | 36 | ~2.4 KB | ~86 KB |
| The four utility sheets | 4 | 1.8 + 0.6 + 0.3 + 0.9 KB | ~3.6 KB |
| **Sprite subtotal** | **61** | — | **≈ 140 KB** |
| Audio | 3 | ~4 KB | ~12 KB |
| **Total** | **64** | — | **≈ 152 KB — 7.4 % of 2 MB** |
| Largest single asset | — | — | **~4 KB — 2 % of the 200 KB cap** |

**Spend the headroom on more frames and finer detail, not on a bigger canvas**
(design §11.6): the budget is not the risk. Still, the budget check is a CI
gate (NFR-006), and the build must scan every PNG's palette for `#000000`,
`#FFFFFF` and `#FF0000` (NFR-009).

---

## 6. Placeholders, then the real-art gate

### 6.0 Placeholder sheets (Stage P, during M1)

A script (`scripts/placeholder-sprites.*`, written in M1) generates **every sheet
in the manifest** as a placeholder: correct file name, size and frame count; each
stage a flat silhouette at its exact height (8 / 14 / 20 / 26 px) on the bottom
2 px row; colours only from the 16-colour palette (§2.1); no `#000000` /
`#FFFFFF` / `#FF0000`. The placeholders must pass the §2 rules and the NFR-006
and NFR-009 checks like real art. They need not be pretty, only correct. The
generator needs no new dependency unless the stack research records one.

**The real-art gate (Stage 0, at the end of M4).** The first real family is authored and judged **before the rest of the real art is
produced**. This is that gate. It runs once the app is otherwise complete, so the
sprites are judged inside the real garden, not only on a contact sheet.

### 6.1 Prototype scope

- **`foxglove`** — the first core plot's family (plot.read), the first family
  in FRD R-07/R-08 — in all three varieties: `foxglove-purple.png`,
  `foxglove-white.png`, `foxglove-pink.png` (12 frames total).
- **Its six hybrid sheets**, generated from the tint rule: `foxglove-hybrid-
  purple-purple.png`, `-purple-white.png`, `-purple-pink.png`,
  `-white-white.png`, `-white-pink.png`, `-pink-pink.png`.
- **`plot-bed.png`** (all five bed states).
- **`ground.png`** (so the garden preview has a ground; tinted for one season
  in the preview, ideally spring — foxglove's season).
- A **preview contact sheet** at `docs/sprite-prototype/preview.png` (or an
  HTML preview beside it) showing: the four stages at 1×, 2× and 3×; the three
  varieties side by side; the six hybrids side by side; the bed states; and a
  small 3-bed garden mock in **dark and light** themes.
- A **`docs/sprite-prototype/DECISION.md`** recording the verdict and the
  locked 16-colour palette (with its hexes). Do not commit anything secret;
  palette hexes are not secrets.

The exact prototype PNGs are committed to `public/sprites/` as the first real
files, so a pass means Stage 1 continues with them rather than throwing work
away.

### 6.2 Exit criteria — all must be true

- [ ] The four growth stages read as four **distinct plants at a glance at
      1×** (32 px) in a 3-bed grid; heights are 8 / 14 / 20 / 26 px.
- [ ] The three foxglove varieties read as the **same plant in three colours**,
      not three different plants.
- [ ] The six hybrids are **visibly distinct from both parents and from each
      other**; none is more vivid than the accent.
- [ ] The stem base lands on the **bottom 2 px row**, horizontally centred, in
      every frame and every sheet — no drift.
- [ ] The palette is **exactly 16 shared colours**, all from the token ramps,
      no `#000000`/`#FFFFFF`/`#FF0000`; PNG is palette-indexed with a
      transparent background; no anti-aliasing.
- [ ] The four bed states are distinguishable without colour; the locked bed
      is a fence/marker, **no padlock**; none reads as a failure.
- [ ] The sprites are crisp at 1×, 2× and 3× with `image-rendering: pixelated`
      and no filter/blur.
- [ ] The files are within budget (each ≤ 200 KB, target ~2.4 KB; total
      within the 2 MB ceiling).
- [ ] **The developer, looking at it in the real garden on a phone at night,
      finds it charming,** and judges it against the four pillars
      ([`PILLARS.md`](PILLARS.md)). This is the real gate before the reveal — the
      other eight are necessary, not sufficient. Record the verdict, the date and
      any notes in `DECISION.md`. Her own reaction is the M5 check after the
      reveal; she is never shown a sprite before it.

### 6.3 What happens with the verdict

- **Pass** — record it in `DECISION.md`; Stage 1 produces the remaining 18
  family-variety sheets, 30 remaining hybrids, the three remaining utility
  sheets and the three sounds.
- **Fail / iterate** — do not begin the production run of the remaining
  sheets. Revise the foxglove prototype and re-run the gate. Iterating on eleven
  sheets is cheap; iterating on 61 is not.
- The art direction (silhouette, scale, palette) is explicitly the subject of
  this gate — a change of art direction that stays within the design document's
  constraints needs only a new decision record; a change that breaks a design
  constraint is a design-document change first.

---

## 7. Production order after the gate

0. **Stage P** — placeholder sheets for the whole manifest, generated (§6.0),
   during M1. The app is built and tested against these.
1. **Stage 0** — real foxglove prototype + bed + ground; gate (§6), at the end
   of M4.
2. **Stage 1** — the other 15 core family-variety sheets
   (sunflower, bluebell, tomato, marigold, iris), then the 30 remaining hybrid
   sheets generated from the tint rule, then the 3 perennial sheets.
3. **Stage 2** — the remaining utility sheets: `pixel-font.png`,
   `cross-ring.png`.
4. **Stage 3** — the three sounds.
5. **Gate check** — run the NFR-006 asset-budget check, the NFR-009 palette
   scan, and the sprite/tint visual check; update this brief's manifest if
   anything was renamed.

---

## 8. Checklist for every production sheet

- [ ] Correct file name and location (`public/sprites/`; audio `public/audio/`).
- [ ] 32 × 32 px tile; plant sheets are 128 × 32 (4 × 1 strip); utility sheets
      match §1.2.
- [ ] Frame order `seedling`, `sprout`, `bud`, `bloom`.
- [ ] Stage heights 8 / 14 / 20 / 26 px; base on the bottom 2 px row; centred.
- [ ] Palette-indexed, 16 shared colours, transparent background, no
      anti-aliasing, no forbidden hexes, no red.
- [ ] Colour-keyed flower region on every flower frame.
- [ ] **Greyscale check:** desaturated (in an editor, never in the app), the
      four stages still read as four different plants at 1×.
- [ ] Light from the top-left; outlines coloured, never black; petal edge in
      the shared entry.
- [ ] No padlock, withering, death, count, badge, sparkle, confetti, "rare"
      marker, idle sway or harvest-ready glint.
- [ ] Crisp at 1×, 2× and 3× with `image-rendering: pixelated`.
- [ ] Under budget (≤ 200 KB; target ~2.4 KB).
- [ ] Manually looked at in dark **and** light themes.
