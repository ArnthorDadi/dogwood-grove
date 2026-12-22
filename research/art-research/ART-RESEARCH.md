# Art research: what Steam garden and farm games teach about pixel art

**Status:** research note, 2026-12-21. Input to the loop prototype
(`docs/loop-prototype/index.html`) and to [`docs/SPRITE-BRIEF.md`](../../docs/SPRITE-BRIEF.md).
It decides nothing. Where it suggests a change to a canonical document, that change
still needs a recorded decision.

**What this is and is not.** It pulls out general techniques. It does not recommend
copying any game's assets, characters, palette or overall look, and it links no
extracted sprite sheets. Every recommendation in §4 is a technique that works in our
own palette, at our own 32 px tile.

**How claims are marked.** A claim with a URL comes from a primary source: a
developer's own writing, an official press kit or store page, an interview in
which the developer states the fact, or the game's official wiki for in-game data.
**(observed)** means I took it from the games' own published screenshots and
trailers, not from a text source. **(unverified)** means I could not confirm it.
I found few primary sources that discuss pixel technique directly. Most studios
in this genre do not write about how they draw. So many of the art points below
are marked (observed), and you should weigh them accordingly.

---

## §0 TL;DR: twelve takeaways for Dogwood Grove

1. **Shape carries the stage; colour does not.** Stardew Valley's crops show four
   growth stages and a separate harvest-ready frame
   ([Parsnip](https://stardewvalleywiki.com/Parsnip), [Tulip](https://stardewvalleywiki.com/Tulip)).
   Each stage changes height and outline, and colour arrives late (observed). Our
   8 / 14 / 20 / 26 px rule is the same idea. Keep it, and test it in greyscale.
2. **Hold the flower colour back until the bud.** Seedling and sprout stay in one
   green ramp. The bud shows one or two pixels of flower colour, and bloom gets the
   full colour (observed, across Stardew Valley, Sun Haven and Fields of Mistria).
   This makes bloom the only saturated moment, and it fits our colour-keyed petal
   region.
3. **Get colour variants by tinting one region.** Stardew Valley's crop data has a
   `TintColors` field "for colored flowers", which tints the sprite when it is drawn
   ([Modding:Crop data](https://stardewvalleywiki.com/Modding:Crop_data)). That
   supports our hybrid tint rule. The difference is that Stardew picks a random
   colour from the list, and ours must stay deterministic (invariant 9).
4. **Keep one pixel density everywhere.** Stardew Valley's map tiles are 16 × 16
   px ([Modding:Maps](https://stardewvalleywiki.com/Modding:Maps)). Sun Haven's
   studio hires for "24x24 and 32x32" pixel density and the "Ability to mimic Sun
   Haven's pixel style" ([Pixel Sprout Studios](https://www.pixelsproutstudios.com/artist-position)).
   A game reads as one hand when every sprite uses the same pixel size, so the beds,
   board, vines and plants must all sit on the same integer grid.
5. **Use the 32 px tile for clearer shapes, not more texture.** Our tile has four
   times the area of a 16 px tile. Use the extra room for cleaner silhouettes and
   wider spacing, not for noise that turns to mush at 1× (observed: the genre's
   16 px crops read because they are simple).
6. **Show wet soil as a value shift of the same hue.** Stardew Valley draws a
   watered and an unwatered version of every soil texture
   ([Fertilizer](https://stardewvalleywiki.com/Fertilizer)). Wet soil is the same
   brown, darker (observed). We already use `clay-900` for wet soil. Keep it a
   ramp step, never a near-black, and add a few light pixels so it reads as wet
   rather than as a hole.
7. **Outline with colour, not black.** In the genre, sprites are mostly outlined
   in a dark shade of their own hue or of the ground under them, and some edges
   are left with no outline (observed). This suits NFR-009, which bans `#000000`.
8. **Use one fixed light direction.** Top-left light means a lighter top edge
   and a darker bottom and right edge on every plank, bed and post (observed). It
   is the cheapest way to make a flat DOM scene look built.
9. **Make evening with palettes, not filters.** Graveyard Keeper's artist made
   "10" colour-grade lookup tables for times of day, and light sources take on a
   blue tint at nightfall ([Game Developer, Cherkasov 2018](https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made)).
   We cannot run shaders on the sprite layer, so the equivalent is a separate
   palette per time band, pre-chosen and swapped through tokens.
10. **Let windows and lamps be the warm accents at night.** In Stardew Valley at
    nightfall, "indoors the windows turn dark and lamps and sconces light up", and
    outdoors it "gradually becomes darker"
    ([Day Cycle](https://stardewvalleywiki.com/Day_Cycle)). A cool, dark scene with
    a few small warm points reads as evening without any glow effect.
11. **Idle sway is a shader feature in this genre, and it does not fit our
    rules.** Graveyard Keeper moves the tops of wheat and grass with a vertex
    shader. Roots stay put, and the phase varies by position so plants do not move
    in unison (same source as 9). Our design §8.4 allows no third looping
    animation, and NFR-012 bans transforms that move sprites off whole pixels.
    Recommendation: no sway.
12. **The genre is moving away from loss.** Stardew Valley crops "wither and die"
    at the end of a season ([Seasons](https://stardewvalleywiki.com/Seasons)),
    though unwatered crops "do not die" ([Crops](https://stardewvalleywiki.com/Crops)).
    Sun Haven lets players turn seasonal crop pests off
    ([Steam](https://store.steampowered.com/app/1432860/Sun_Haven/)). Never
    borrow a withered, dead or pest frame. Our garden has none (invariant 8).

---

## §1 Per-game notes

I kept six pixel-art games. Five are garden or farm games. The sixth, Graveyard
Keeper, has a vegetable garden and the best primary source on lighting and sway.

| Game (studio) | Pixel art? | Primary facts found | Useful for us |
|---|---|---|---|
| **Stardew Valley** (ConcernedApe) | Yes | 16 × 16 map tiles ([Modding:Maps](https://stardewvalleywiki.com/Modding:Maps); [Editing XNB](https://stardewvalleywiki.com/Modding:Editing_XNB_files)). Crops: four stages plus a harvest frame, one crop per sprite-sheet row, `DaysInPhase` sets how long each frame shows, `TintColors` recolours flowers ([Crop data](https://stardewvalleywiki.com/Modding:Crop_data)). Watered and unwatered soil textures ([Fertilizer](https://stardewvalleywiki.com/Fertilizer)). Gradual dusk, windows and lamps light at nightfall ([Day Cycle](https://stardewvalleywiki.com/Day_Cycle)). The developer taught himself pixel art ([Screen Rant](https://screenrant.com/concernedape-interview-eric-barone-talks-alvvays-haunted-chocolatier/)). | Stage structure, one tinted region for colour variants, wet-soil variant, night accents. |
| **Garden Story** (Picogram / Rose City Games) | Yes | Press kit: "distinctive pixel art style", a "vibrant island" with "four distinct (and adorable!) regions" ([press kit](https://www.rosecitygames.com/garden-story-press)). Store page: "Traverse the four seasons" ([Steam](https://store.steampowered.com/app/1062140/Garden_Story/)). Picogram: "I love working over the small stuff and making them feel just right!" ([Goomba Stomp](https://goombastomp.com/garden-story-interview/)). | Soft, light pastel palettes with low-contrast ground and strong character silhouettes (observed). Each region keyed to its own colour family (observed). |
| **Sun Haven** (Pixel Sprout Studios) | Yes | Hires for "24x24 and 32x32 pixel density" ([job post](https://www.pixelsproutstudios.com/artist-position)). Four seasons; seasonal pests "can be turned off" ([Steam](https://store.steampowered.com/app/1432860/Sun_Haven/)). | Closest in pixel density to our 32 px tile. Bright, saturated crops on soft green ground (observed). |
| **Fields of Mistria** (NPC Studio) | Yes | A "spiritual successor to the Farm-Sim RPGs of the late 90s & onward (Harvest Moon SNES through Stardew Valley)"; farming "throughout four seasons" ([press kit](https://www.fieldsofmistria.com/presskit)). The 1.0 patch notes add an intermediate growth stage to a tree ([RPG Site, reprinting the notes](https://rpgsite.net/news/21058-fields-of-mistria-full-release-1-0-update-patch-notes)) (unverified against the studio's own post). | Warm, pink-leaning light palette (observed). The studio added an in-between growth frame where a jump between frames looked too big (inferred from the patch note). |
| **Kynseed** (PixelCount Studios) | Yes | "a lovingly handcrafted 2D open world"; "A world where everyone ages" ([Steam](https://store.steampowered.com/app/758870/Kynseed)). The team "absolutely love pixel art", inspired "massively by the 80's UK computer games" ([Game Pilgrim](https://gamepilgrim.com/2018/11/21/developer-interview-pixelcount-studios/)). | Muted, earthy palette with storybook framing (observed). A counter-example on theme: ageing and loss are central there, and we exclude both. |
| **Graveyard Keeper** (Lazy Bear Games) | Yes | Ten time-of-day LUTs; ambient light colour from a gradient; light sources go blue at nightfall; vertex-shader sway for wheat and grass, roots fixed, phase varied; shadows are rotated sprites ([Game Developer, Cherkasov 2018](https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made)). | The clearest written account of how this genre does evening and idle motion. Each technique needs a non-shader equivalent for us. |

**Dropped, with reasons.**

- **Coral Island, Ooblets, Wylde Flowers, Garden Paws.** All four are 3D-rendered,
  not pixel art (observed, from their store media). Their crop-stage design could
  still teach something, but their rendering techniques do not carry over to
  32 px sprites.
- **Unpacking.** It is pixel art and cozy, but not a garden game. The only art
  interview I could reach was on a mirror site of unknown origin (unverified), so
  I left it out.

---

## §2 Cross-game principles, by topic

### 2.1 Crops and flowers: silhouette and readability

- **One idea per sprite.** A crop at 16 px is a stem, two or three leaf masses and
  one head (observed). Readability comes from a clear outer shape against the soil,
  not from interior detail.
- **Separate the plant from the ground by value.** In every kept game, plants are
  lighter or more saturated than the soil around them (observed). Green on brown
  works because the values differ, not only the hues.
- **Each species gets its own signature shape.** Tall spikes, flat discs, hanging
  bells, round fruit and clustered pompoms (observed). Our brief already assigns
  each family a silhouette (SPRITE-BRIEF §3.1).
- **Flowers have little interior shading.** Petals are often one or two flat
  colours with a darker centre (observed). This matches our need for a single
  flat, colour-keyed petal colour.

### 2.2 Growth-stage progression

- **Stage count.** Stardew Valley uses four growth stages plus a harvest frame for
  both vegetables and flowers ([Parsnip](https://stardewvalleywiki.com/Parsnip),
  [Tulip](https://stardewvalleywiki.com/Tulip), [Sunflower](https://stardewvalleywiki.com/Sunflower)).
  Frames are fixed and the growth time is data (`DaysInPhase`,
  [Crop data](https://stardewvalleywiki.com/Modding:Crop_data)). Art and timing are
  kept separate, as in our FRD R-01 / R-05.
- **What changes between stages (observed):**
  - seed to seedling: a mound or two leaves; mostly ground;
  - seedling to sprout: height roughly doubles, a stem appears, and one more pair
    of leaves;
  - sprout to bud: the species' signature shape appears, and the flower colour
    shows in a few pixels;
  - bud to bloom: the head opens wide, and the colour fills.
- **Every step changes the outline.** A frame that differs only in colour is hard
  to see at small sizes (observed). Fields of Mistria adding an intermediate stage
  for a tree suggests the studio fixed a jump that was too large (inferred).

### 2.3 Tile size, sprite size and scale

- Stardew Valley uses 16 × 16 tiles ([Modding:Maps](https://stardewvalleywiki.com/Modding:Maps)),
  and taller crops occupy more than one tile height (observed).
- Sun Haven works at 24 and 32 px densities
  ([Pixel Sprout Studios](https://www.pixelsproutstudios.com/artist-position)).
- Each game draws at one density and scales the whole screen by a whole number,
  so every pixel is the same size (observed). Mixing densities, such as a 16 px
  plant beside a 32 px fence, is the most common way to make a scene look
  stitched together.

### 2.4 Palettes: hue shift, value range, outlines

- **Hue shift.** Shadows move toward blue or purple and highlights toward yellow,
  not just darker and lighter versions of one colour (observed in all six). Our
  ramps already do some of this: moss shadows can borrow from sage, and wood
  highlights lean toward the warmer wood-300 or wood-400.
- **Value range.** Daytime scenes in this genre sit in the middle and upper
  values, and the darkest values are saved for outlines and deep shadow
  (observed). Night scenes compress everything toward the dark and keep a few
  small bright points (observed).
- **Outlines.** Coloured outlines are common: a dark shade of the object's own
  hue, with selective outlining that drops the line where light hits (observed).
  Fully black outlines are rare in the kept games (observed).
- **Limited palettes look intentional.** Graveyard Keeper colour-grades the whole
  frame at once with lookup tables
  ([Cherkasov](https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made)).
  Our 16-colour shared palette (SPRITE-BRIEF §2.1) gets the same unity by
  construction.

### 2.5 Ground, tilled soil and the watered state

- **Tilled soil is a pattern, not a flat fill.** Rows of furrows are drawn with
  two values of one brown (observed). The prototype does this with a repeating
  stripe.
- **Watered soil is a separate state of the same tile.** Stardew Valley keeps a
  watered texture for each soil variant
  ([Fertilizer](https://stardewvalleywiki.com/Fertilizer)). Wet soil is darker and
  a little more saturated (observed). It is often quite dark: one Nexus mod exists
  only to make it darker still (third-party, unverified as to the base sprite).
- **Grass is a texture with sparse tufts.** A base green has scattered two- and
  three-pixel tufts of a lighter and a darker green, irregularly spaced so no grid
  shows when the tile repeats (observed).
- **Paths have soft, notched edges.** Dirt paths meet grass with one-pixel
  notches and a few stones or grass tufts crossing the edge, not a straight ruled
  line (observed).

### 2.6 Garden edges, fences, vines and framing

- **Frames are darker and quieter than the play area** (observed). Fences, hedges
  and tree lines at the screen edge use lower-contrast colours, so the crops in the
  middle carry the eye.
- **Fences are built from a few repeating parts:** a post, a rail, and a corner
  (observed). Light falls on the top of each rail.
- **Edge foliage overlaps the frame edge** and breaks the rectangle, which makes
  the scene feel enclosed rather than cropped (observed).
- **Repetition is hidden with variants.** Two or three versions of a vine or hedge
  tile, mixed, stop the eye from catching the repeat (observed).

### 2.7 Notice boards and signs

- **Signs are planks with a light top edge, a darker body and a dark base or
  posts** (observed). Paper notes are the lightest value on the board and are
  pinned with one dark pixel or a small coloured pin (observed).
- **In-world signs carry little or no readable text** at sprite scale. The words
  appear in UI text when the player interacts (observed). This matches our rule
  that real text stays real text and the pixel font is decoration only.

### 2.8 Time of day and evening light without shaders

- **What the genre does:** a full-screen colour grade per time band (ten LUTs in
  Graveyard Keeper), ambient light colour from a gradient, and blue-tinted light
  sources at nightfall
  ([Cherkasov](https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made)).
  Stardew Valley darkens gradually after nightfall and lights windows and lamps
  ([Day Cycle](https://stardewvalleywiki.com/Day_Cycle)).
- **What carries over to us:** the colour choices, not the shaders. Each time band
  is a palette: cool, dark ground; cool, desaturated foliage; and a few warm,
  bright points such as a window, lamp or lantern. In the DOM we can swap palettes
  by changing token values, with no filter on the sprite layer.
- **Light pools without blur.** Where the genre uses soft glows, a pixel equivalent
  is a hard-edged ring or ellipse of one lighter ground colour around the light
  source, drawn into the tile (observed in pixel games that do not use lighting
  shaders, such as early Harvest Moon titles; unverified for the kept six).

### 2.9 Small idle life

- **How it is done:** Graveyard Keeper bends wheat and grass with a vertex shader.
  Tops move most, roots stay fixed, and the phase varies by position so the field
  never moves in step. Only some leaves on a tree crown move
  ([Cherkasov](https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made)).
  Elsewhere in the genre, crops and grass tend to rustle when the player walks
  through them rather than move constantly (observed).
- **What this means for us:** idle life in these games is either a shader or a
  response to a walking character. We have neither. A frame-based alternative is
  possible: two frames, only the top pixels moving, a different start time per
  plot. But it would be a third loop, which design §8.4 forbids. Without a player
  character, the tap is the only interaction, and the cross-fade already answers
  it.

---

## §3 How the genre's habits collide with our constraints

| Common technique | Our rule | Verdict |
|---|---|---|
| Wet soil drawn very dark, close to black (observed) | NFR-009: no `#000000`; near-blacks only from the ramps | Keep wet soil at `clay-900` (`#32150c`), add light glints. Do not go darker. |
| Black outlines on small sprites (rare in these six, common in older games) | NFR-009 | Use coloured outlines from the ramps only. |
| Shader colour grade for evening (Graveyard Keeper) | NFR-012: no filter on the sprite layer; design §11.7: DOM, not canvas | Swap palettes by token instead. |
| Shader sway, phase-offset idle motion | Design §8.4: no third loop; NFR-012: no sub-pixel transform | No sway. If revisited, it needs a design change first (see §5). |
| Random flower colour from a tint list (Stardew `TintColors`) | Invariant 9: variety is deterministic | Use the tint *mechanism* with the deterministic colour from FRD R-08 / R-10. |
| Crops wither at season end; pests eat crops | Invariant 8; pillar 2 | Never draw a decline frame. |
| Harvest-ready glint or bounce (observed in some farm games) | No sparkle, burst or celebration (AGENTS.md, design §8.4) | Bloom is shown by the bloom frame alone. |
| Readable text painted on sprites | Pixel font is `aria-hidden`, only two strings | Habit names stay real text on the plank sign. |
| Red fruit (tomatoes) | "No red", no `#FF0000` | Our tomato colours are clay-orange (`#b8452f`, `#c9543f`). Keep them there; do not push toward pure red. |

---

## §4 Concrete recommendations

Each item says what to do, which constraint it respects, and where it goes.

**R1. Run a greyscale check on every stage strip.** Desaturate the contact sheet
in an image editor (offline, never in the app) and confirm the four stages still
read as four plants at 1×. *Respects:* SPRITE-BRIEF §2 rule 3, §6.2 first exit
criterion. *Where:* add it as a step in SPRITE-BRIEF §8. *Source:* takeaway 1.

**R2. Fix the colour arrival point.** Seedling and sprout use leaf and stem
colours only. The bud shows 1–3 pixels of the family's flower colour at the tip.
Bloom gets the full petal region. *Respects:* the colour-keyed region (§2.2) and
the hybrid rule (§3.4, "the bud gets the hybrid colour"). *Where:* SPRITE-BRIEF
§3.1. The prototype's bud heads already do this for most families; check iris and
marigold.

**R3. Write down one light direction: top-left.** Every plank, bed frame, post and
stem gets a lighter top or left edge and a darker bottom or right edge. In the
prototype, the bed border is one colour on all four sides. Make the top border
`wood-500` and the bottom and right `wood-900`, as the notice board already does.
*Respects:* token-only colours. *Where:* prototype CSS; one line in SPRITE-BRIEF §2.

**R4. Use coloured outlines only, from the 16-colour palette.** Stems and leaves
take `moss-700` or `moss-800` on the shadow side. Leave the lit side without an
outline. Petals get **no outline of their own colour**, because the petal region
must stay one flat colour for the hybrid remap. If petals need an edge, use a
shared dark that does not change with the hybrid. *Respects:* NFR-009, §2.2.
*Where:* SPRITE-BRIEF §2 as a new rule.

**R5. Make wet soil read as wet, not as a hole.** Keep `clay-900` as the base and
`clay-800` furrows, and add three or four single `clay-700` pixels as glints on
the furrow tops. The difference from dry soil is then value plus texture, not
value alone, which also satisfies "distinguishable without colour" (§3.2).
*Respects:* NFR-009 (no near-black outside the ramps), the 100 ms soil
transition, and no new motion. *Where:* the prototype's `.plot--done` and the
`plot-bed.png` `done-today` frame.

**R6. Give the beds depth with a one-pixel inner shadow.** One row of the darkest
soil value along the top inside edge of each bed suggests the soil sits below the
plank rim. *Respects:* integer pixels, no CSS shadow or filter. *Where:*
`plot-bed.png`, all five frames.

**R7. Treat the lawn and path as textures with hidden repeats.** Draw a grass tile
in `moss-800` with sparse two- or three-pixel tufts in `moss-700` and `moss-600`
at irregular spacing, and give the path edge one-pixel notches. Make two or three
vine tile variants and alternate them down each edge. Everything stays static.
*Respects:* the static-vine rule in the prototype, design §8.4. *Where:* prototype
`--grass-tile`, `--path-tile`, `--vine-l`, `--vine-r`.

**R8. Keep the frame quieter than the beds.** Vines and lawn sit at least one
ramp step darker or less saturated than the plants. The brightest things on
screen are, in order: the accent, then bloom petals, then the notice paper.
*Respects:* SPRITE-BRIEF §3.4 ("the accent stays the brightest thing on screen").
*Where:* palette lock in `DECISION.md` (§6.1).

**R9. Evening as a palette, not an effect.** For the MVP, keep the one evening
palette the prototype already uses. If times of day ever arrive, define each band
as a set of token values (ground, foliage, sky, warm accent), chosen and contrast-
checked in advance. *Respects:* NFR-012, the token rule ("no token names change
between themes, only values"). *Where:* a future design decision; nothing to build
now.

**R10. Consider one warm light point.** A small lantern or lit window, drawn as
two or three static pixels of `wood-200` or `wood-300` on the notice board post or
at the garden edge, would carry "evening" the way the genre does. It adds no
motion and no glow. *Respects:* no red, static only. *Where:* an owner decision
(§5, Q2) before it is drawn.

**R11. No sway, no harvest glint, no decline frame.** State this in the brief so
an artist used to the genre does not add them. *Respects:* design §8.4, NFR-012,
invariant 8, the sparkle ban. *Where:* SPRITE-BRIEF §2 rule 10, which can name
"idle sway" and "harvest-ready glint" alongside "sparkle".

**R12. Use the genre for technique, not for the look.** Any reference board for
the artist should show techniques (silhouette progression, value separation,
coloured outlines) across many games side by side, never one game's sheet as the
model. *Where:* SPRITE-BRIEF §6.1, as a note on the prototype brief.

---

## §5 Open questions for the owner

**Answered by the owner on 2026-12-21.** The golden-hour farmyard redesign, merged
later, replaced some of these answers. The last column says what holds now. The
notes above were written against the design before the redesign, so their token
names and section numbers are the old ones.

| # | Answer at the time | Now |
|---|---|---|
| 1 | Yes: petals get a dark edge, from a shared entry the remap leaves alone. | The dark edge stays. It is a darker shade of the petal's own colour, computed for hybrids (SPRITE-BRIEF §2 rule 6, §3.3). |
| 2 | Yes: a lantern on the notice board, and lamp posts as well. | A lantern post at every plot and a porch lamp. There is no notice board (design §11). |
| 3 | Idle motion is wanted, but after the MVP. | Plants sway only as the owner's figure walks past; no idle plant sway (design §8.2). |
| 4 | Left open; the prototype keeps `clay-900` plus glints. | Watered soil is a darker shade of the soil with glints, checked in all four light bands. |
| 5 | Evening only for the MVP; a day/night cycle later. | Four light bands, set by the clock on page load, are in the MVP (design §3). |
| 6 | Left to the developer: two grass tiles, three vine variants. | Four grass and four path tiles per season; no vines (SPRITE-BRIEF §3.5). |

The original questions follow.

1. **Petal edges and the hybrid remap.** Should petals have a dark edge (from a
   shared palette entry that the remap leaves alone), or stay as a flat shape with
   no edge? The first reads better at 1×. The second is simpler and safer for
   the remap.
2. **A warm light point (R10).** Is one static lantern or lit window wanted in
   the garden scene, and where: the notice board post, or the edge of the scene?
3. **Idle motion, ever?** The genre's sense of "alive" comes partly from sway.
   Design §8.4 rules it out. Is that final, or should it be revisited after the
   loop gate with a frame-based, reduced-motion-safe proposal?
4. **Wet-soil darkness.** Is `clay-900` dark enough to read as watered on a phone
   at night, next to `moss-800` grass? Worth checking in the prototype week rather
   than deciding now.
5. **Time of day.** Is the garden always an evening scene, or should it follow the
   clock later on? The answer changes whether the 16-colour palette needs room for
   a second light band.
6. **Tile variants for ground and vines.** Is two or three variants per texture
   acceptable within the art budget and the "61 sheets" manifest, or should the
   variants live in one utility sheet that the manifest names?

---

## §6 Sources

Primary sources, as used above.

**Stardew Valley: official wiki** (in-game data only), read through the wiki's
own API:
- Modding:Crop data. https://stardewvalleywiki.com/Modding:Crop_data
- Modding:Maps. https://stardewvalleywiki.com/Modding:Maps
- Modding:Editing XNB files. https://stardewvalleywiki.com/Modding:Editing_XNB_files
- Parsnip. https://stardewvalleywiki.com/Parsnip
- Tulip. https://stardewvalleywiki.com/Tulip
- Sunflower. https://stardewvalleywiki.com/Sunflower
- Crops. https://stardewvalleywiki.com/Crops
- Fertilizer. https://stardewvalleywiki.com/Fertilizer
- Seasons. https://stardewvalleywiki.com/Seasons
- Day Cycle. https://stardewvalleywiki.com/Day_Cycle

**Stardew Valley: developer interview**
- Screen Rant, ConcernedApe interview. https://screenrant.com/concernedape-interview-eric-barone-talks-alvvays-haunted-chocolatier/

**Garden Story**
- Rose City Games press kit. https://www.rosecitygames.com/garden-story-press
- Steam store page. https://store.steampowered.com/app/1062140/Garden_Story/
- Goomba Stomp interview with Picogram. https://goombastomp.com/garden-story-interview/

**Sun Haven**
- Pixel Sprout Studios, artist position. https://www.pixelsproutstudios.com/artist-position
- Steam store page. https://store.steampowered.com/app/1432860/Sun_Haven/

**Fields of Mistria**
- Official press kit. https://www.fieldsofmistria.com/presskit
- Steam store page. https://store.steampowered.com/app/2142790/Fields_of_Mistria/
- 1.0 patch notes as reprinted by RPG Site (secondary; studio post not found). https://rpgsite.net/news/21058-fields-of-mistria-full-release-1-0-update-patch-notes

**Kynseed**
- Steam store page. https://store.steampowered.com/app/758870/Kynseed
- Game Pilgrim interview with PixelCount Studios. https://gamepilgrim.com/2018/11/21/developer-interview-pixelcount-studios/

**Graveyard Keeper**
- Svyatoslav Cherkasov, "Graveyard Keeper: how the graphics effects are made",
  Game Developer, 23 October 2018. https://www.gamedeveloper.com/programming/graveyard-keeper-how-the-graphics-effects-are-made

**Repository documents this note is checked against**
- `docs/SPRITE-BRIEF.md`, `docs/PILLARS.md`, `docs/LOOP-PROTOTYPE.md`,
  `docs/loop-prototype/index.html`, `research/design/design-tokens.css`,
  `AGENTS.md` (Design and UI rules), design source §8.4 (the forbidden-animation list).
