# Economy loop prototype (throwaway)

**Question:** does "tell him what you did, get water and coins, grow and craft
plants, spend hearts on favours" feel warm and worth coming back to, or like
work and wages?

Open `index.html`. It is one file with no server and no real data. The **Test**
button moves time, plays a week by itself, and starts set situations.

- `rules.js`: the pure rules. All prices are in `TUNING`, `FAMILIES`, `FAVOURS` and `GOALS`.
- `page.html`: the page. `build.mjs` joins both with the sprites into `index.html`.
- The "Feel" part of `page.html` holds the animation and sound. It also bends design §8 (falling petals, flying rewards), so it needs its own decision before the app gets any of it.
- The loop: buy a seed, grow it, gather the flower, craft two flowers and some coins into a new seed. He gives her the coins for her first plot and seed, and shows her around. She starts with 1 liter.
- It has no last page: once she has crafted a plant that bloomed, he asks for a bouquet of three flowers, then another, and roofs can be repainted for coins as often as she likes.
- Small comforts: his bouquet flowers are marked and listed first wherever she picks a seed or a flower, a known recipe picks its own flowers when tapped and never takes one kept for him, and Goals gets a dot when a bouquet is ready.
- He asks for three different kinds of flower while she has kinds to spare.
- `QA.md`: how it is tested, what the last round found, and a script for a playtest.
- `crafted-art.mjs`: draws the 12 crafted plants. Recipes are `RECIPES` in `rules.js`.
- `TUTORIAL.md`: the research behind his guide, and its definition of done. The lessons are `lesson()` in `page.html`.
- `simulate.cjs`: prints how the prices play out over 180 days.

This breaks the current contract on purpose (no currency, no shop, one-tap
recording; `AGENTS.md` invariant 8, FRD R-23, pillar 1). Nothing here changes
the app or the FRD. Keep it off `main`.

**Verdict:** not decided yet.
