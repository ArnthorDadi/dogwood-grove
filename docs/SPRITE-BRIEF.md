# Sprite brief — Dogwood Grove

The art brief for the pixel sprites, the ground tiles, the scene props, the two
avatars and the three sounds. This document is the production contract for
whoever (or whatever) draws them; the design document
([`research/design/UI-UX-DESIGN.html`](../research/design/UI-UX-DESIGN.html),
§11, §3, §8, §9) is the authority for the look and the numbers.

**The look (owner decision, 2026-12-21).** A **golden-hour farmyard** in refined
pixel art, in the register of Stardew Valley: warm, soft, lit by the clock. It
replaces the earlier "garden at dusk through a lit window". Plots are tilled
soil set into the grass, not boxes on top of it; there is no border, no halo
and no pixel font. All text in the scene — the season sign, the plot name
planks, the collection note — is real DOM text laid over a sprite.

**Why this is written down.** The research calls the pixel art the highest-cost
risk in the project (habit research §11). The arithmetic in §5 says the
*budget* is not the risk — roughly 277 KB against a 2 MB ceiling — so the risk
is that the art is not charming enough, and that risk is not measurable in
kilobytes. The only way to find out cheaply is the **real-art prototype gate**
(§6). No production run of the remaining real sheets starts until that gate passes.

**Placeholders first, real art last (owner decision, 2026-12-20).** The app is
built against **programmatic placeholder sheets** (§6.0) that obey the hard rules
in §2: names, dimensions, frame order, stage heights, palette. Since 2026-12-23
the placeholders carry the loop prototype's art (owner decision), so the app looks
like the prototype while it is built. They are still placeholders. The real art
replaces them file for file as the **last step of M4, before the reveal**
([`MILESTONES.md`](MILESTONES.md)). Because the files are drop-in replacements, no
code changes when the real art lands. Dogwood Grove is a surprise, so she never
judges a sprite before the reveal: the developer judges the gate, and her verdict
comes in M5.

---

## 1. What is being made

**75 sprite sheets and 3 sounds**: 57 plant sheets and 18 scene and utility
sheets. Every sheet is a palette-indexed PNG (8-bit) with a transparent
background. Plants are authored on a **32 × 32 px tile**; scene sheets use the
frame sizes in §1.2.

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
**colour-keyed flower region** — the petals of each family's art use a fixed set
of palette entries, so the build can remap them to the hybrid colour and its
outline shade. The 36 files are generated; see §3.3 for the formula. They still
exist in the manifest and the asset budget (their measured size counts toward
NFR-006).

### 1.2 Scene and utility sheets — 18

| # | File | Size | Frames | Notes |
|---|---|---|---|---|
| 1 | `plot-soil.png` | 160 × 192 | 24 × 40 × 32 | Four across: `tilled`, `watered`, `wild`, `wildflower-ring`; six rows, one per bed (§3.4). |
| 2 | `ground-spring.png` | 64 × 64 | 1 | One seamless lawn tile (§3.5). |
| 3 | `ground-summer.png` | 64 × 64 | 1 | As above. |
| 4 | `ground-autumn.png` | 64 × 64 | 1 | As above. |
| 5 | `ground-winter.png` | 64 × 64 | 1 | As above. |
| 6 | `path.png` | 88 × 72 | 4 × 22 × 72 | The sand path: `spring`, `summer`, `autumn`, `winter`. Each repeats downward (§3.5). |
| 7 | `house.png` | 256 × 80 | 2 × 128 × 80 | `day`, `windows-lit`. The door opens Settings. |
| 8 | `porch.png` | 104 × 52 | 2 × 52 × 52 | `day`, `lamp-lit`. Bench included. |
| 9 | `doghouse.png` | 44 × 42 | 1 | Cozy scenery (§3.6). |
| 10 | `lantern-post.png` | 48 × 48 | 3 × 16 × 48 | `unlit`, `lit`, `lit-pulse`. |
| 11 | `name-plank.png` | 32 × 16 | 1 | Low wooden plank in front of a plot, a nine-slice with 2 px edges; the habit name is DOM text. |
| 12 | `season-sign.png` | 32 × 32 | 1 | Small sign on the house; the season word is DOM text. |
| 13 | `collection-note.png` | 32 × 32 | 1 | Paper note on the porch; "View collection" / "Today in the garden" is DOM text. |
| 14 | `season-props.png` | 256 × 32 | 8 × 32 × 32 | Spring flowers × 2, autumn leaves × 2, winter snow caps × 4 (roof edge, post cap, plank, bench). |
| 15 | `cross-ring.png` | 96 × 32 | 3 × 32 × 32 | The twine loop tied around a plot's lantern post, in three states (design §6.10). |
| 16 | `owner-avatar.png` | 336 × 32 | 21 × 16 × 32 | Walk down × 4, walk up × 4, walk side × 4, idle × 2 (blink), water × 3, coming × 4 (face bubble with footprints: tail up on either foot, tail down on either foot) (§3.7). |
| 17 | `owner-avatar-lantern.png` | 336 × 32 | 21 × 16 × 32 | Walk down / up / side × 4 each, idle × 2, watering × 3, holding a hand lantern; coming × 4 at night (the same, lantern-lit). |
| 18 | `partner-avatar.png` | 80 × 32 | 5 × 16 × 32 | Seated idle × 2 (blink), sip × 3 (§3.8). |

The side walk is drawn facing one way and mirrored in CSS for the other
(`scale(-1, 1)` is an integer transform, so NFR-012 holds).

**Dropped from the earlier manifest:** `pixel-font.png`, `plot-bed.png` and the
1 × 64 `ground.png` gradient strip.

> Filenames are fixed here; the sprite implementation ticket may rename them
> only with a matching update here and in the manifest.

### 1.3 Sounds — 3

Design §8.6. All short, wood/soil-flavoured, **no reward jingle**, **muted by
default** (FRD FR-070), **no haptics**.

| Sound | Trigger | Character |
|---|---|---|
| `planting` | A tap that starts a new plant | A soft soil press and a single short wooden knock. ~180 ms |
| `watering` | A tap that grows the plant already there | A short high patter. ~220 ms |
| `blooming` | The tap that opens a bloom, in place of `watering`; and a cross | A soft chime, one note, no reverb tail. ~400 ms |

`public/audio/` is the eventual home; the format is chosen by the
implementation ticket. Each file ≤ 200 KB (NFR-006); target ~4 KB each. There
is **no** sound for a cross beyond the ordinary blooming sound, and no sound is
ever the only channel for an event.

---

## 2. Hard art rules — every sheet, no exceptions

1. **Plant tile**: 32 × 32 px, unchanged. **Plot frame**: 40 × 32 px, the plant
   tile overhanging a soil patch of about 34 × 26 px. **Avatar frame**:
   16 × 32 px. Lawn tiles: 64 × 64 px. Other scene sheets use the sizes in §1.2.
2. **Frame order** for plants: `seedling`, `sprout`, `bud`, `bloom`, left to
   right. Fixed by FRD R-01. Every other sheet uses the order in §1.2.
3. **Stage heights** (design §11.1, measured): the four stages of a plant are
   **8, 14, 20 and 26 px tall** at 32 px — each stage at least 6 px taller than
   the last, so the stage reads as a silhouette change and not only a colour
   change. The height is counted above the soil mound (rule 4).
4. **Base line**: the plant stands on a soil mound in the **bottom 2 px of the
   tile** (design §11.2), the same mound in every frame. Exactly the same pixel row in every sheet and every frame —
   the plants must not look like they stand at different depths.
5. **Horizontal centre**: every stem stands in the middle of its tile (column 15
   of 0–31, the middle of the mound). Leaves and heads may lean.
6. **Colour outlines, never black.** Every outline is a darker shade of the
   shape's own hue. No `#000000` outline, no near-black keyline around
   everything. Petals keep a dark edge on the shadow side (owner decision,
   2026-12-21), drawn in the petal's own outline shade (§2.2).
7. **One light**: fixed from the **top left** on every sheet. Highlights on the
   top-left edges, shade on the bottom-right.
8. **One shared master palette of at most 64 colours**, drawn from the token
   ramps (`research/design/design-tokens.css`), used by every sheet; **plus the
   36 computed hybrid petal colours** (§3.3), which appear only in their own
   hybrid sheets. One shared palette is what makes the yard look like one hand.
   **No `#000000`, `#FFFFFF` or `#FF0000` anywhere in the palette or the pixels
   — NFR-009 is absolute, and the build scans every PNG's palette.**
9. **Transparent background**, no anti-aliasing, no soft gradients inside a
   sprite — flat palette colours and hand-placed dithering only. **No red**: the
   palette has none.
10. **No text in any sprite.** No pixel font, no letters, no numbers. Signs,
    planks and the note are blank surfaces; the words are DOM text in the system
    stack (`ui-rounded` first) laid over them.
11. **No CSS effects restore detail**: the renderer applies `image-rendering:
    pixelated` and no filter, blur or non-integer scale (NFR-012). Art must look
    right at **2×, 3× and 4×** — the integer scales the yard uses by viewport
    width — with crisp pixels. Lighting is one multiply tint layer and one glow
    layer over the scene, never a filter on a sprite, so draw the art in
    daylight colours.
12. **Lazy loading**: sheets are loaded on demand — the owner never downloads a
    hybrid's sheet until the hybrid exists, nor the perennial sheets until she
    has a bonus plant. Only the current season's ground sheet is loaded, and
    `owner-avatar-lantern.png` only in the night band.
13. **Do not draw** a padlock, a grave, a withered or dead stem, a red mark, a
    count, a number, a badge, a sparkle, a confetti, or a "rare" marker
    anywhere. **No bowl, name or lead at the dog house** — nothing that implies
    a missing dog. The locked plot is wild grass and a small wooden stake: no
    fence, no padlock, no dashed border. Also no **harvest-ready glint**, no
    **pest or decline frame** and no **idle plant sway**: artists who know
    farming games add these by habit. A plant sways only as the owner's figure
    walks past, and CSS does that, not a frame (design §8.2).

### 2.1 The master palette

The palette is built from **eight colour families**, each a token ramp:

| Family | Used for |
|---|---|
| `grass` | Lawn, leaves, stems, wild plots |
| `soil` | Tilled and watered soil |
| `wood` | House, porch, planks, posts, the dog house |
| `sand` | The path |
| `clay` | Roof tiles, pots, warm accents |
| `teal` | The UI accent; a few scene details |
| `lantern` | Lantern and window light only — never a text colour |
| `dusk` | Night shade, quiet and dormant tones |

The exact hex values come from `research/design/design-tokens.css`; this brief
does not restate them. Each family contributes its outline shade, its base and
its highlight, plus the plant variety colours (§2.3), the skin, hair and
clothing tones of the two avatars, and the near-darks and near-lights for
outlines and glints. **The prototype (Stage 0) locks the exact entries** in a
`palette.json` beside the sprite source (or the PNG's own PLTE), and every
production sheet uses only those entries plus, for a hybrid, its own petal
colour. The palette is recorded with its hexes in the decision record so the
build can scan it:

- at most 64 entries in the master palette;
- every scenery entry drawn from the token ramps; the only entries outside them
  are the plant variety colours (§2.3) and the avatars' skin, hair and clothing
  tones (§3.7, §3.8);
- the 36 hybrid petal colours computed by §3.3, never hand-picked;
- no `#000000`, `#FFFFFF`, `#FF0000`.

### 2.2 The colour-keyed flower region

The hybrid tint rule (§3.3) only works if each family's flower pixels use a
**fixed set of palette entries**: the petal colour and its outline shade. Every
plant frame that has petals (bloom, and the bud where the flower shows) paints
its petals in those entries, and the seedling and sprout frames use the
family's leaf and stem colours. The flower colour arrives late: none in the
seedling and sprout, a few pixels in the bud, the full petals only in the bloom
([art research](../research/art-research/ART-RESEARCH.md) R2). The prototype
proves the remap on the foxglove family.

### 2.3 Variety colours

From design §3.8 (these are the sheet's own art colours; the shared master
palette must contain the entries needed to produce them):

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

### 2.4 Seasons

A season changes the **ground and the props, never the plants** — a plant is
never affected by a season's art and never dies. Each season has its own ground
sheet and a few props from `season-props.png`:

| Season | Ground | Props |
|---|---|---|
| Spring | Fresh grass with small wildflowers in the lawn | Spring flowers × 2 |
| Summer | Lush, deep grass | — |
| Autumn | Green grass turning gold | Leaves on the path × 2 |
| Winter | Frost-pale grass | Snow caps on the roof edge, post caps, planks and bench |

Light is not seasonal: it follows the clock (morning, day, golden hour, night)
and is applied as a tint over the whole scene (design §3, §8).

---

## 3. Per-asset briefs

### 3.1 Plant sheets (`<family>-<variety>.png`, 18 + 3; and hybrids, 36)

- 128 × 32 px, 4 frames, frame order fixed.
- Stage heights 8 / 14 / 20 / 26 px above the 2 px soil mound; stem centred.
- One plant per plot: the plant stands near the middle of the plot's soil patch,
  the tile's bottom edge 9 px above the bottom of the 40 × 32 frame (design §6.3).
  Soil shows around it and in front of it.
- Each plant must read as **the same plant** across its three varieties — only
  the flower/variety colour changes. A variety must not look like a different
  species.
- Each family has its own silhouette: foxglove spikes, sunflower tall/flat
  head, bluebell bells, tomato fruit, marigold clusters, perennial lavender/
  foxglove/cosmos shapes.
- The four stages must be distinguishable at 2× in a two-column yard, and at
  3× and 4×.
- No frame is a "dead" or "withering" state — the plant never regresses.

### 3.2 The collection

The collection carousel shows each variety found as its **bloom frame at a
larger integer scale**. No extra sheet is drawn for it; the bloom frame must
hold up at the largest scale the card uses.

### 3.3 Hybrid sheets — the derivation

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
  sprout stay in the family's own colours. The petal outline is a darker shade
  of the hybrid colour, computed the same way for every hybrid.
- The chroma bump is bounded by `C_MAX` — the most saturated variety colour's
  chroma plus one bump (design §11.5) — so a hybrid is at most one bump more
  saturated than the most vivid variety, never more. The bloom, not the UI accent, is the brightest
  thing on screen (design §2).
- The hybrid's display name is "Purple-white foxglove" — parents in the
  family's order, hyphenated.
- The 36 files are generated; no hybrid is hand-drawn.

### 3.4 `plot-soil.png` (160 × 192; 4 across, 6 down, each 40 × 32)

A plot is **soil set into the grass**, Stardew-style: the soil patch's edge
blends into the surrounding ground tile with a ragged grass fringe. No box, no
border, no frame line, no halo. Each of the six rows has its own ragged edge, so
no two open beds look the same; plot n uses row (n − 1) mod 6.

- **tilled** — turned soil, the empty plot waiting for a plant.
- **watered** — the same soil in a darker shade of its own colour, with a few
  light glints. This is "done today".
- **wild** — the locked bonus plot: wild grass and a small wooden stake. A
  place that exists and is simply not planted yet. **No fence, no padlock.**
- **wildflower-ring** — an overlay of small wildflowers around the plant's
  base, just below the middle of the patch (§3.1), for a plant in flower. It sits on top of `tilled` or `watered`.

A planted plot is `tilled` or `watered` with the plant tile on top. The
in-flight write shows the `watered` frame; any pending mark is DOM (design §6).
Plot states must be distinguishable without colour; none may look like a
failure.

### 3.5 Ground sheets (`ground-<season>.png`, 64 × 64 each) and `path.png` (88 × 72)

Each ground sheet is one **seamless lawn tile**: it repeats both ways to fill any
viewport width, with no visible seam. `path.png` holds the sand path that runs
down the centre of the yard, 22 px wide, one column per season; each column
repeats downward every 72 px. The lawn and the path are separate files because a
CSS background repeats a whole image, so a sheet with both would lay path across
the lawn. Both are background images and must tile cleanly at every integer scale.

### 3.6 The farmhouse, porch, dog house and props

- **`house.png`** — the farmhouse at the top of the yard, `day` and
  `windows-lit` frames. The door is the Settings entry; leave a clear patch for
  `season-sign.png`.
- **`porch.png`** — the porch to the house's front left, with a bench, `day`
  and `lamp-lit` frames. The partner's figure sits on the bench; leave room for
  `collection-note.png`.
- **`doghouse.png`** — to the house's right. Cozy and lived-in: a flower box, a
  warm window. **No bowl, no name, no lead** — nothing that reads as a dog who
  is missing.
- **`lantern-post.png`** — one post per plot on the path side: `unlit`, `lit`,
  `lit-pulse` (the night glow pulse alternates the last two).
- **`name-plank.png`**, **`season-sign.png`**, **`collection-note.png`** —
  blank wood or paper surfaces sized for one or two words of DOM text.
- **`season-props.png`** — the seasonal props in §2.4.

### 3.7 `owner-avatar.png` and `owner-avatar-lantern.png` — the player

The owner's figure: **long brown hair that falls past the shoulders, a raspberry sweater, dark trousers,
boots.** The sweater is `#a13a5c`, with `#782a45` shade and `#bf5577` light:
a pink-leaning berry, not a red, chosen so it stands clear of her brown hair. A friendly, simple Stardew-scale character in a 16 × 32 frame.
Her face is clear: **no beard and no shading along the jaw**. The hair
falls in strands outside the face, never framing the chin, and the mouth is a
small rose mark, not a dark one, so she cannot read as bearded at 16 px.

**Coming frames.** When she is walking and off screen, the yard shows that she
is on her way: four 16 × 32 frames — a round paper bubble (sand-50 paper,
wood-700 rim) with her face in it and a short tail pointing up (she is coming
down the path from above) and the same bubble with the tail pointing down (she is
coming up from below), each in two frames with two brown footprint dots (wood-700)
drawn beside it: left foot ahead, then right foot ahead. The footprints sit between the bubble and the middle of the screen and alternate
with her walk cycle. Nothing else: no arrow, no glow, no text. In the app the bubble sits 4 art px
in from the screen edge, never touching the frame.

**At night** the coming frames come from `owner-avatar-lantern.png`: the
bubble's paper is lantern-100 (warm, lamplit), her lit hand lantern sits in the
bubble's lower right beside her face, and the footprints are lantern-300 so they
show on the night path. The app lights the bubble from that lantern exactly as
it lights the lamp posts — a bright core at the flame and a pool falling
downward — on a separate blended layer, never a filter on the sprite. Draw the
lantern's flame as a clear bright pixel cluster so the light has a source.

- Walk cycles of 4 frames down, up and to the side; an idle of 2 frames with a
  blink; a 3-frame watering pose (a small watering can, a few drops onto the
  soil).
- The lantern sheet repeats the walks, the idle and the watering pose with a
  **hand lantern** held out (while she waters, it is in her other hand); she carries it in the night band only.
- She is always present and always calm. **No tired, sad, idle-bored or
  waiting pose.** Nothing about her reacts to habits, missed days or
  performance (FRD R-28).

### 3.8 `partner-avatar.png` — the porch

The partner's figure: **wine-red hair, a short trimmed beard, a green shirt,
holding a mug**, seated on the porch bench in a 16 × 32 frame.

- Seated idle of 2 frames with a blink; a 3-frame sip.
- Scenery only: he never moves from the bench and never reacts to anything.

### 3.9 `cross-ring.png` (96 × 32; 3 frames)

Three frames of a twine loop tied around the invited plot's own lantern post
(design §6.10). It is **twine**, not a badge, not a glow and not a rarity
marker. It never contains a number, a percentage, or a "rare" mark. On SC-04
the twine is present but not focusable; there is no action attached.

---

## 4. Where files live and how they are named

- **Production sprites**: `public/sprites/<name>.png` → URL `/sprites/<name>.png`.
- **Production audio**: `public/audio/<name>.<ext>` → URL `/audio/<name>.<ext>`.
- Filenames are exact and lowercase: `<family>-<variety>.png`,
  `<family>-hybrid-<a>-<b>.png`, the three perennial files, and the 18 scene
  and utility files in §1.2.
- Sheet frame order is not encoded in the filename — for a plant the frame
  index is the stage index; for every other sheet the order is the one in §1.2.
- The three sounds: `planting`, `watering`, `blooming`.

---

## 5. Budget — a ceiling, not a target

NFR-006: **all sprite sheets and audio together ≤ 2 MB; each individual asset
≤ 200 KB.** NFR-005: app-shell JavaScript ≤ 300 KB gzipped, excluding lazily
loaded sprite/audio assets.

Estimate for 8-bit palette-indexed PNGs at the richer detail of the new look
(textured grass, colour outlines, dithering). These are estimates; the measured
sizes are what the CI gate checks.

| Class | Count | Est. each | Total |
|---|---|---|---|
| Family × variety sheets | 21 | ~3.5 KB | ~74 KB |
| Hybrid sheets | 36 | ~3.5 KB | ~126 KB |
| Ground sheets | 4 | ~6 KB | ~24 KB |
| `path.png` | 1 | ~1 KB | ~1 KB |
| `house.png` | 1 | ~10 KB | ~10 KB |
| Avatar sheets (owner, owner with lantern, partner) | 3 | 5.5 + 5.5 + 2 KB | ~13 KB |
| `plot-soil.png`, `porch.png`, `season-props.png` | 3 | 3 + 3 + 4 KB | ~10 KB |
| Small props (dog house, lantern post, plank, sign, note, cross ring) | 6 | ~0.6–1.5 KB | ~6.6 KB |
| **Sprite subtotal** | **75** | — | **≈ 265 KB** |
| Audio | 3 | ~4 KB | ~12 KB |
| **Total** | **78** | — | **≈ 277 KB — about 13 % of 2 MB** |
| Largest single asset | — | — | **`house.png`, ~10 KB — 5 % of the 200 KB cap** |

**Spend the headroom on more frames and finer detail, not on a bigger canvas.**
The budget is not the risk. Still, the budget check is a CI gate (NFR-006), and
the build must scan every PNG's palette for `#000000`, `#FFFFFF` and `#FF0000`
(NFR-009).

---

## 6. Placeholders, then the real-art gate

### 6.0 Placeholder sheets (Stage P, during M1)

A script (`scripts/placeholder-sprites.mjs`, run with `pnpm sprites`) generates
**every sheet in the manifest** — all 75 — into `public/sprites/` as a placeholder: correct file name, size and frame count,
each plant stage at its exact height (8 / 14 / 20 / 26 px) above the soil mound.
The placeholders must pass the NFR-006 and NFR-009 checks like real art, and the
generator needs no dependency.

**They carry the loop prototype's art (owner decision, 2026-12-23).** The first
placeholders were flat shapes, and the owner asked for staging to look like the
prototype page (`docs/loop-prototype/index.html`). So its drawing code was ported
into `scripts/sprites/`: the lawn, path, soil, house, porch, dog house, lamps, the
six plants and both figures. Two things the prototype never had were added: each
season's own lawn and path, and each variety's and hybrid's colours. The season
sign, collection note, season props and cross ring are still flat shapes, because
nothing draws them yet.

Three §2 rules are left to the real art. The petal light, shadow and outline
shades are computed from each variety's colour, so a whole set holds more than 64
colours. Shadows on the lawn are one see-through colour, so one sheet serves four
seasons. The perennial family has one shape for its three varieties.

Each placeholder carries a PNG `tEXt` chunk, `Software` = `dogwood-grove
placeholder`. The generator rewrites a file only when it is missing or carries
that mark, so **a real sheet saved under the same name replaces its placeholder
for good** — no code change, and re-running the generator never touches it. An
art editor that keeps PNG text chunks when saving over a placeholder would keep
the mark too: export real art as a new file, or check it has no `tEXt` mark. The
same inputs always give the same bytes; a test checks the committed placeholders
against the generator.

**The real-art gate (Stage 0, at the end of M4).** The first real art is
authored and judged **before the rest of the real art is produced**. This is
that gate. It runs once the app is otherwise complete, so the sprites are
judged inside the real yard, not only on a contact sheet.

### 6.1 Prototype scope

- **One plant family: `foxglove`** — the first core plot's family (`plot.01`),
  the first family in FRD R-07/R-08 — in all three varieties:
  `foxglove-purple.png`, `foxglove-white.png`, `foxglove-pink.png` (12 frames
  total), and **its six hybrid sheets**, generated from the tint rule:
  `foxglove-hybrid-purple-purple.png`, `-purple-white.png`,
  `-purple-pink.png`, `-white-white.png`, `-white-pink.png`, `-pink-pink.png`.
- **`plot-soil.png`** (all four frames).
- **One ground tile set: `ground-spring.png`** — foxglove's season.
- **The owner's figure: `owner-avatar.png`**, at least its walk cycles and
  idle.
- A **preview contact sheet** at `docs/sprite-prototype/preview.png` (or an
  HTML preview beside it) showing: the four stages at 2×, 3× and 4×; the three
  varieties side by side; the six hybrids side by side; the plot frames set into
  the spring grass; the walk cycle; and a small two-column yard mock in each of
  the four light bands (morning, day, golden hour, night).
- A **`docs/sprite-prototype/DECISION.md`** recording the verdict and the
  locked master palette (with its hexes). Do not commit anything secret;
  palette hexes are not secrets.

The exact prototype PNGs are committed to `public/sprites/` as the first real
files, so a pass means Stage 1 continues with them rather than throwing work
away.

### 6.2 Exit criteria — all must be true

- [ ] The four growth stages read as four **distinct plants at a glance at
      2×** in the two-column yard; heights are 8 / 14 / 20 / 26 px.
- [ ] The three foxglove varieties read as the **same plant in three colours**,
      not three different plants.
- [ ] The six hybrids are **visibly distinct from both parents and from each
      other**; none is more vivid than the accent.
- [ ] The stem base lands on the **bottom 2 px row**, horizontally centred, in
      every frame and every sheet — no drift.
- [ ] The plots read as **soil in the grass**, not boxes on top of it: no
      border, no frame line, no visible seam between plot and ground, and the
      grass tiles repeat without a visible seam.
- [ ] The four plot frames are distinguishable without colour; the locked plot
      is wild grass and a stake, **no padlock, no fence**; none reads as a
      failure.
- [ ] The owner's walk cycle reads as walking at 2×, faces the right way in
      each direction, and stays calm — no pose reads as tired or sad.
- [ ] The palette is **at most 64 shared colours**, from the token ramps
      plus the listed variety and avatar colours,
      plus the computed hybrid petal colours; outlines are coloured, never
      black; light comes from the top left; no `#000000`/`#FFFFFF`/`#FF0000`;
      PNG is palette-indexed with a transparent background; no anti-aliasing.
- [ ] The sprites are crisp at 2×, 3× and 4× with `image-rendering: pixelated`
      and no filter/blur, and hold up under the tint in all four light bands.
- [ ] The files are within budget (each ≤ 200 KB, target ~3.5 KB per plant
      sheet; total within the 2 MB ceiling).
- [ ] **The developer, looking at it in the real yard on a phone in each light
      band, finds it charming,** and judges it against the four pillars
      ([`PILLARS.md`](PILLARS.md)). This is the real gate before the reveal — the
      other criteria are necessary, not sufficient. Record the verdict, the date
      and any notes in `DECISION.md`. Her own reaction is the M5 check after the
      reveal; she is never shown a sprite before it.

### 6.3 What happens with the verdict

- **Pass** — record it in `DECISION.md`; Stage 1 produces the remaining 15
  core family-variety sheets, the 30 remaining hybrids, the 3 perennial sheets,
  the remaining scene and utility sheets and the three sounds.
- **Fail / iterate** — do not begin the production run of the remaining
  sheets. Revise the prototype and re-run the gate. Iterating on twelve sheets
  is cheap; iterating on 74 is not.
- The art direction (silhouette, scale, palette, the farmyard look) is
  explicitly the subject of this gate — a change of art direction that stays
  within the design document's constraints needs only a new decision record; a
  change that breaks a design constraint is a design-document change first.

---

## 7. Production order after the gate

0. **Stage P** — placeholder sheets for the whole manifest, generated (§6.0),
   during M1, with the prototype's art since 2026-12-23. The app is built and tested against these.
1. **Stage 0** — real foxglove family + plot soil + spring ground + the owner's
   walk cycle; gate (§6), at the end of M4.
2. **Stage 1** — the other 15 core family-variety sheets
   (sunflower, bluebell, tomato, marigold, iris), then the 30 remaining hybrid
   sheets generated from the tint rule, then the 3 perennial sheets.
3. **Stage 2** — the scene: the three remaining ground sheets, `path.png`, `house.png`,
   `porch.png`, `doghouse.png`, `lantern-post.png`, `name-plank.png`,
   `season-sign.png`, `collection-note.png`, `season-props.png`,
   `cross-ring.png`, the rest of `owner-avatar.png`,
   `owner-avatar-lantern.png` and `partner-avatar.png`.
4. **Stage 3** — the three sounds.
5. **Gate check** — run the NFR-006 asset-budget check, the NFR-009 palette
   scan, and the sprite/tint visual check in all four light bands; update this
   brief's manifest if anything was renamed.

---

## 8. Checklist for every production sheet

- [ ] Correct file name and location (`public/sprites/`; audio `public/audio/`).
- [ ] Correct size and frame size: plant sheets 128 × 32 (4 × 32 × 32); plot
      frames 40 × 32; avatar frames 16 × 32; everything else as in §1.2.
- [ ] Frame order as fixed (`seedling`, `sprout`, `bud`, `bloom` for plants;
      §1.2 for the rest).
- [ ] Plants: stage heights 8 / 14 / 20 / 26 px above the 2 px soil mound; stem
      centred.
- [ ] Palette-indexed, master palette only (plus its own petal colour for a
      hybrid), transparent background, no anti-aliasing, no forbidden hexes, no
      red.
- [ ] Coloured outlines, never black; light from the top left.
- [ ] No text, letters or numbers drawn in.
- [ ] Colour-keyed flower region on every flower frame.
- [ ] Greyscale check: desaturated (in an editor, never in the app), a plant's
      four stages still read as four different shapes at 2×.
- [ ] No padlock, fence on a locked plot, withering, death, count, badge,
      sparkle, confetti, "rare" marker, harvest-ready glint or idle plant sway;
      no bowl, name or lead at the dog house.
- [ ] Crisp at 2×, 3× and 4× with `image-rendering: pixelated`.
- [ ] Under budget (≤ 200 KB).
- [ ] Looked at under all four light bands and in all four seasons where the
      sheet appears in more than one.
