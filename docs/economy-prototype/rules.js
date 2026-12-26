// PROTOTYPE — throwaway page, but this module is pure: no DOM, no clock, no
// randomness. Every action is (state, ...) => { state, events } and an action
// that is not allowed returns events: [{ kind: "no", why }] and the same state.
const Rules = (() => {
  // ── The numbers to argue about ────────────────────────────────────────────
  const TUNING = {
    waterPerHabit: 1,
    coinsPerHabit: 5,
    startPlots: 0,
    startWater: 1, // one pour, so the empty can is what sends her to him
    // He gives her these. The coins are the first plot and the quickest seed exactly.
    giftCoins: 16,
    giftSeed: "bluebell-english", // after her first bloom; the two make her first recipe
    plotPrices: [10, 15, 15, 20, 30, 45, 60, 80, 100, 130, 160, 200],
    craftPrice: 10, // for the first recipe, then a step more for each one found
    craftPriceStep: 10,
    craftPriceMax: 60,
    craftKnownPrice: 10, // a recipe she already has
    craftedExtraWater: 2,
    craftedFirstHearts: 3, // once per crafted plant, the first time it blooms
    bouquetHearts: 4, // for three flowers he asked for
    paintPrice: 60, // each time, so coins always have a use
    heartsPerWater: 0.5, // paid when it blooms, never per habit
    daysPerSeason: 28,
  };

  const HABITS = [
    ["read", "Read"], ["exercise", "Exercise"], ["hydrate", "Hydrate"],
    ["cook", "Cook"], ["house", "House task"], ["paint", "Paint"],
    ["tidy", "Tidy up"], ["newdish", "Cook something new"], ["friend", "Call a friend"],
    ["music", "Music practice"], ["stretch", "Stretch"], ["journal", "Journal"],
  ].map(([id, name]) => ({ id, name }));

  const FAMILIES = {
    marigold: { name: "Marigold", water: 2, price: 6, // under the 10 coins its 2 liters come with, so it leaves something over
      varieties: ["french", "african", "signet"] },
    bluebell: { name: "Bluebell", water: 4, price: 15, varieties: ["english", "spanish", "hybrid"] },
    foxglove: { name: "Foxglove", water: 4, price: 15, varieties: ["purple", "white", "pink"] },
    perennial: { name: "Border flower", water: 4, price: 15, varieties: ["lavender", "foxglove", "cosmos"] },
    tomato: { name: "Tomato", many: "tomatoes", water: 6, price: 20, varieties: ["beefsteak", "cherry", "brandywine"] },
    iris: { name: "Iris", many: "irises", water: 6, price: 20, varieties: ["violet", "yellow", "white"] },
    sunflower: { name: "Sunflower", water: 8, price: 25, varieties: ["giant", "dwarf", "chocolate"] },
  };
  const SPECIAL = {
    "perennial-lavender": "Lavender", "perennial-foxglove": "Wild foxglove", "perennial-cosmos": "Cosmos",
    "bluebell-hybrid": "Woodland bluebell",
  };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  // Every plant in the game, keyed by its sprite sheet's name.
  const PLANTS = {};
  for (const [family, f] of Object.entries(FAMILIES)) {
    f.varieties.forEach((v, i) => {
      const id = `${family}-${v}`;
      PLANTS[id] = {
        id, family, crafted: false, water: f.water, price: f.price,
        name: SPECIAL[id] ?? `${cap(v)} ${f.name.toLowerCase()}`,
        opensAfter: i === 0 ? null : `${family}-${f.varieties[i - 1]}`,
      };
    });
  }
  // Crafting mixes two different kinds, in any colour. Each kind has four
  // partners and one it does not mix with. Border flowers do not mix.
  const RECIPES = [
    ["lantern-bell", "Lantern bell", "marigold", "bluebell"],
    ["ember-spire", "Ember spire", "marigold", "foxglove"],
    ["honey-pumpkin", "Honey pumpkin", "marigold", "tomato"],
    ["sunset-fan", "Sunset fan", "marigold", "iris"],
    ["moonflower", "Moonflower", "sunflower", "bluebell"],
    ["pinwheel", "Pinwheel", "sunflower", "foxglove"],
    ["berry-tree", "Berry tree", "sunflower", "tomato"],
    ["peacock-bloom", "Peacock bloom", "sunflower", "iris"],
    ["weeping-wisteria", "Weeping wisteria", "bluebell", "foxglove"],
    ["bubble-cactus", "Bubble cactus", "bluebell", "tomato"],
    ["butterfly-orchid", "Butterfly orchid", "foxglove", "iris"],
    ["heart-vine", "Heart vine", "tomato", "iris"],
  ];
  for (const [id, name, a, b] of RECIPES) {
    const water = Math.round((FAMILIES[a].water + FAMILIES[b].water) / 2) + TUNING.craftedExtraWater;
    PLANTS[id] = { id, family: id, crafted: true, water, price: null, parents: [a, b], name };
  }
  const heartsFor = (id) => Math.round(PLANTS[id].water * TUNING.heartsPerWater);

  // `phone` is the message he gets, so it is written for him to read.
  // Made up: the real list is private and never in the repository (FRD R-33).
  const FAVOURS = [
    { id: "one", name: "A small favour", price: 5, phone: "She picked a small favour." },
    { id: "two", name: "A medium favour", price: 10, phone: "She picked a medium favour." },
    { id: "three", name: "A big favour", price: 30, phone: "She picked a big favour." },
  ];

  // Paint for the roofs: any color, as often as she likes.
  const PAINTS = { clay: "Brick", teal: "Sea green", dusk: "Night blue", lantern: "Honey", grass: "Moss", soil: "Cocoa" };
  const PARTS = { house: "House roof", garden: "Porch and shed roofs" };

  const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
  const seasonOf = (day) => Math.floor((day - 1) / TUNING.daysPerSeason) % 4;
  const grown = (s, id) => (s.grown[id] ?? 0) > 0;
  const inFlower = (bed) => bed !== null && bed.water >= PLANTS[bed.plant].water;

  // Discoveries, never streaks. Nothing here can be lost or has a deadline.
  // `count` is how far along she is; `left` names what is still missing.
  const kindGrown = (s, f) => Object.keys(s.grown).some((id) => PLANTS[id].family === f);
  const GOALS = [
    { id: "first-bloom", name: "First flower", what: "Grow any plant all the way to bloom.", hearts: 3, met: (s) => Object.keys(s.grown).length > 0 },
    { id: "first-plot", name: "Room to grow", what: "Open a new plot.", hearts: 2, met: (s) => s.beds.length > 1 },
    { id: "first-craft", name: "Something new", what: "Bring a plant you crafted to bloom.", hearts: 5, met: (s) => Object.keys(s.grown).some((id) => PLANTS[id].crafted) },
    { id: "full-yard", name: "A yard in flower", what: "Have five plants in bloom at the same time.", hearts: 6, count: (s) => [s.beds.filter(inFlower).length, 5], met: (s) => s.beds.filter(inFlower).length >= 5 },
    { id: "one-each", name: "One of each", what: "Bloom every kind of flower once.", hearts: 8,
      count: (s) => [Object.keys(FAMILIES).filter((f) => kindGrown(s, f)).length, 7], left: (s) => Object.keys(FAMILIES).filter((f) => !kindGrown(s, f)).map((f) => FAMILIES[f].name),
      met: (s) => Object.keys(FAMILIES).every((f) => kindGrown(s, f)) },
    ...Object.entries(FAMILIES).map(([f, d]) => ({
      id: `all-${f}`, name: `Every ${d.name.toLowerCase()}`, what: `Bloom all three ${d.many ?? `${d.name.toLowerCase()}s`} from the seed shop.`, hearts: 5,
      count: (s) => [d.varieties.filter((v) => grown(s, `${f}-${v}`)).length, 3], left: (s) => d.varieties.filter((v) => !grown(s, `${f}-${v}`)).map((v) => PLANTS[`${f}-${v}`].name),
      met: (s) => d.varieties.every((v) => grown(s, `${f}-${v}`)),
    })),
    { id: "seasons", name: "All year round", what: "See a plant bloom in each season.", hearts: 10, count: (s) => [new Set(s.bloomSeasons).size, 4], left: (s) => SEASONS.filter((_, i) => !s.bloomSeasons.includes(i)), met: (s) => new Set(s.bloomSeasons).size === 4 },
    { id: "all-plots", name: "The whole yard", what: "Open every plot.", hearts: 10, count: (s) => [s.beds.length, 12], met: (s) => s.beds.length === 12 },
    { id: "all-shop", name: "Seed collector", what: "Bloom every plant from the seed shop.", hearts: 25, count: (s) => [Object.values(PLANTS).filter((p) => !p.crafted && grown(s, p.id)).length, 21], met: (s) => Object.values(PLANTS).every((p) => p.crafted || grown(s, p.id)) },
    { id: "everything", name: "The whole grove", what: "Bloom every plant there is, crafted ones too.", hearts: 60, count: (s) => [Object.keys(s.grown).length, Object.keys(PLANTS).length], met: (s) => Object.values(PLANTS).every((p) => grown(s, p.id)) },
  ];

  // ── State ─────────────────────────────────────────────────────────────────
  const fresh = () => ({
    day: 1, water: TUNING.startWater, coins: 0, hearts: 0,
    today: [], // habits told to him today
    beds: Array(TUNING.startPlots).fill(null), // { plant, water, wateredOn }
    seeds: {},
    gifts: [], // "coins", then "seed"
    guide: true, // he is still showing her around
    seen: [], // lessons that ended without being done
    flowers: {}, // gathered, waiting to be crafted with
    grown: {}, // plant id -> times bloomed; never goes down
    crafted: [], // recipes found
    goals: [],
    bloomSeasons: [],
    tickets: [], // { favour, day, done }
    wish: null, // the three flowers he would love next
    bouquets: 0, // given so far; only decides which flowers he asks for next
    vase: [], // the last bouquet, on his table
    paint: { house: "clay", garden: "teal" },
    onePerDay: true, // a plant takes at most one liter a day
    totals: { habits: 0, hearts: 0, spentHearts: 0 },
  });

  const no = (state, why) => ({ state, events: [{ kind: "no", why }] });
  const take = (bag, id, n = 1) => {
    const left = { ...bag, [id]: (bag[id] ?? 0) - n };
    if (left[id] <= 0) delete left[id];
    return left;
  };
  const give = (bag, id, n = 1) => ({ ...bag, [id]: (bag[id] ?? 0) + n });
  const addHearts = (s, n) => ({ ...s, hearts: s.hearts + n, totals: { ...s.totals, hearts: s.totals.hearts + n } });

  function done(state, events) {
    let s = state;
    for (const g of GOALS) {
      if (s.goals.includes(g.id) || !g.met(s)) continue;
      s = addHearts({ ...s, goals: [...s.goals, g.id] }, g.hearts);
      events.push({ kind: "goal", goal: g });
    }
    return { state: s, events };
  }

  const thirsty = (s) => s.beds.flatMap((bed, i) => (bed && !inFlower(bed) && !(s.onePerDay && bed.wateredOn === s.day) ? [i] : []));
  const plotPrice = (s) => (s.beds.length >= 12 ? null : TUNING.plotPrices[s.beds.length - TUNING.startPlots]);
  const craftPrice = (s, id) => s.crafted.includes(id) ? TUNING.craftKnownPrice : Math.min(TUNING.craftPriceMax, TUNING.craftPrice + TUNING.craftPriceStep * s.crafted.length);
  // Border flowers and crafted plants are not in any recipe.
  const mixes = (id) => Object.values(PLANTS).some((p) => p.crafted && p.parents.includes(PLANTS[id].family));
  const forSale = (s) => Object.values(PLANTS).filter((p) => !p.crafted && (p.opensAfter === null || grown(s, p.opensAfter)));
  const childOf = (a, b) => {
    const kinds = [PLANTS[a].family, PLANTS[b].family];
    return Object.values(PLANTS).find((p) => p.crafted && kinds[0] !== kinds[1] && p.parents.every((f) => kinds.includes(f))) ?? null;
  };

  // He asks for flowers she has already grown, never the same three twice in a row,
  // and of different kinds while she has kinds to spare.
  // Every third bouquet has one crafted flower in it. There is no last one.
  const wishFor = (s) => {
    const known = Object.keys(PLANTS).filter((id) => grown(s, id)), shop = known.filter((id) => !PLANTS[id].crafted), made = known.filter((id) => PLANTS[id].crafted);
    if (!made.length || shop.length < 3) return null;
    const n = s.bouquets, kinds = new Set(shop.map((id) => PLANTS[id].family)).size, last = [...s.vase].sort().join();
    const build = (shift) => {
      const wish = n % 3 === 2 ? [made[Math.floor(n / 3) % made.length]] : [], picked = [];
      const clash = (id) => picked.includes(id) || (picked.length < kinds && picked.some((x) => PLANTS[x].family === PLANTS[id].family));
      for (let i = n * 5 + Math.floor(n / shop.length) + shift; picked.length + wish.length < 3; i += 1 + (n % 4)) {
        while (clash(shop[i % shop.length])) i++;
        picked.push(shop[i % shop.length]);
      }
      return [...wish, ...picked];
    };
    for (let shift = 0; shift < shop.length; shift++) {
      const wish = build(shift);
      if ([...wish].sort().join() !== last) return wish;
    }
    return build(0);
  };
  const wishReady = (s) => s.wish !== null && s.wish.every((id) => s.flowers[id]);

  const actions = {
    bouquet(s) {
      if (!s.wish) return no(s, "He is still enjoying the last one.");
      if (!wishReady(s)) return no(s, "Some of its flowers are still missing.");
      const flowers = s.wish.reduce((bag, id) => take(bag, id), s.flowers);
      return done(addHearts({ ...s, flowers, vase: s.wish, wish: null, bouquets: s.bouquets + 1 }, TUNING.bouquetHearts), [{ kind: "bouquet", hearts: TUNING.bouquetHearts }]);
    },
    paint(s, part, color) {
      if (s.paint[part] === color) return no(s, "It is that color already.");
      if (s.coins < TUNING.paintPrice) return no(s, `Paint costs ${TUNING.paintPrice} coins.`);
      return done({ ...s, coins: s.coins - TUNING.paintPrice, paint: { ...s.paint, [part]: color } }, [{ kind: "painted", part, color }]);
    },
    gift(s, which) {
      if (s.gifts.includes(which)) return no(s, "You already have that one.");
      const next = { ...s, gifts: [...s.gifts, which] };
      return done(which === "coins" ? { ...next, coins: s.coins + TUNING.giftCoins } : { ...next, seeds: give(s.seeds, TUNING.giftSeed) }, [{ kind: "gift", which }]);
    },
    tell(s, habit) {
      if (s.today.includes(habit)) return no(s, "He already knows about that one today.");
      return done({
        ...s, today: [...s.today, habit], water: s.water + TUNING.waterPerHabit, coins: s.coins + TUNING.coinsPerHabit,
        totals: { ...s.totals, habits: s.totals.habits + 1 },
      }, [{ kind: "told", habit }]);
    },
    // A mis-tap can be taken back the same day, while its water and coins are unspent.
    untell(s, habit) {
      if (!s.today.includes(habit)) return no(s, "He has not heard about that one today.");
      if (s.water < TUNING.waterPerHabit || s.coins < TUNING.coinsPerHabit)
        return no(s, "Its water or coins are already used, so this one stays.");
      return done(
        {
          ...s,
          today: s.today.filter((h) => h !== habit),
          water: s.water - TUNING.waterPerHabit,
          coins: s.coins - TUNING.coinsPerHabit,
          totals: { ...s.totals, habits: s.totals.habits - 1 },
        },
        [{ kind: "untold", habit }],
      );
    },
    plant(s, plot, id) {
      if (s.beds[plot] !== null) return no(s, "Something is already growing there.");
      if (!s.seeds[id]) return no(s, "There is no seed like that in the bag.");
      const beds = s.beds.with(plot, { plant: id, water: 0, wateredOn: null });
      return done({ ...s, beds, seeds: take(s.seeds, id) }, [{ kind: "planted", plot, plant: id }]);
    },
    water(s, plot) {
      const bed = s.beds[plot];
      if (!bed) return no(s, "Plant a seed here first.");
      if (inFlower(bed)) return no(s, "It is in full bloom already.");
      if (s.onePerDay && bed.wateredOn === s.day) return no(s, "The soil is still wet. More tomorrow.");
      if (s.water < 1) return no(s, "The can is empty. Tell him about your day to fill it.");
      const next = { ...bed, water: bed.water + 1, wateredOn: s.day };
      let out = { ...s, water: s.water - 1, beds: s.beds.with(plot, next) };
      const events = [{ kind: "watered", plot, plant: bed.plant }];
      if (inFlower(next)) {
        const first = !grown(s, bed.plant);
        const hearts = heartsFor(bed.plant) + (first && PLANTS[bed.plant].crafted ? TUNING.craftedFirstHearts : 0);
        out = addHearts({
          ...out, grown: give(out.grown, bed.plant), bloomSeasons: [...new Set([...out.bloomSeasons, seasonOf(s.day)])],
        }, hearts);
        events.push({ kind: "bloomed", plot, plant: bed.plant, hearts, first });
      }
      return done(out, events);
    },
    gather(s, plot) {
      const bed = s.beds[plot];
      if (!bed || !inFlower(bed)) return no(s, "It is still growing.");
      const flowers = give(s.flowers, bed.plant);
      return done({ ...s, beds: s.beds.with(plot, null), flowers }, [{ kind: "gathered", plot, plant: bed.plant }]);
    },
    buySeed(s, id) {
      const p = PLANTS[id];
      if (!forSale(s).includes(p)) return no(s, "The shop does not have that yet.");
      if (s.coins < p.price) return no(s, `That costs ${p.price} coins.`);
      return done({ ...s, coins: s.coins - p.price, seeds: give(s.seeds, id) }, [{ kind: "bought", plant: id }]);
    },
    buyPlot(s) {
      const price = plotPrice(s);
      if (price === null) return no(s, "The whole yard is open.");
      if (s.coins < price) return no(s, `The next plot costs ${price} coins.`);
      return done({ ...s, coins: s.coins - price, beds: [...s.beds, null] }, [{ kind: "plot", plot: s.beds.length }]);
    },
    craft(s, a, b) {
      if (PLANTS[a].family === PLANTS[b].family) return no(s, "Pick two different kinds of flower.");
      const child = childOf(a, b);
      if (!child) return no(s, "Those two do not mix. You keep both flowers.");
      const price = craftPrice(s, child.id);
      if (!s.flowers[a] || !s.flowers[b]) return no(s, "You need a flower of each kind.");
      if (s.coins < price) return no(s, `Crafting costs ${price} coins.`);
      return done({
        ...s, coins: s.coins - price, flowers: take(take(s.flowers, a), b), seeds: give(s.seeds, child.id), crafted: [...new Set([...s.crafted, child.id])],
      }, [{ kind: "crafted", plant: child.id, first: !s.crafted.includes(child.id) }]);
    },
    pick(s, favourId) {
      const f = FAVOURS.find((x) => x.id === favourId);
      if (s.hearts < f.price) return no(s, `That one is ${f.price} hearts.`);
      return done({
        ...s, hearts: s.hearts - f.price, tickets: [...s.tickets, { favour: f.id, day: s.day, done: false }],
        totals: { ...s.totals, spentHearts: s.totals.spentHearts + f.price },
      }, [{ kind: "picked", favour: f }]);
    },
    // Marks a favour as done, and a second time puts it back.
    happened(s, index) {
      const t = s.tickets[index];
      return done({ ...s, tickets: s.tickets.with(index, { ...t, done: !t.done }) }, [{ kind: "happened" }]);
    },
    // Nothing decays overnight: water, coins, hearts and plants all stay.
    nextDay: (s) => done({ ...s, day: s.day + 1, today: [], wish: s.wish ?? wishFor(s) }, [{ kind: "morning" }]),
  };

  // ── A sensible player, for skipping ahead and for checking the pacing ─────
  function playDay(state, habits) {
    let s = state;
    const log = [];
    const act = (name, ...args) => {
      const r = actions[name](s, ...args);
      s = r.state;
      log.push(...r.events);
      return r.events[0].kind !== "no";
    };
    act("gift", "coins");
    if (Object.keys(s.grown).length) act("gift", "seed");
    if (!s.beds.length) act("buyPlot");
    for (let i = 0; i < habits; i++) act("tell", HABITS[(s.day * 5 + i) % HABITS.length].id);
    const tend = () => {
      const beds = s.beds.map((bed, plot) => ({ bed, plot })).filter(({ bed }) => bed && !inFlower(bed) && !(s.onePerDay && bed.wateredOn === s.day));
      // New kinds first, then his bouquet, then whichever is nearest to blooming.
      const wished = (x) => Boolean(s.wish?.includes(x.bed.plant) && !s.flowers[x.bed.plant]);
      beds.sort((x, y) => grown(s, x.bed.plant) - grown(s, y.bed.plant) || wished(y) - wished(x) || (PLANTS[x.bed.plant].water - x.bed.water) - (PLANTS[y.bed.plant].water - y.bed.water));
      for (const { plot } of beds) if (s.water > 0) act("water", plot);
    };
    const wants = (id) => !grown(s, id) && !s.beds.some((b) => b?.plant === id);
    // Recipes not tried yet.
    const open = () => Object.values(PLANTS).filter((p) => p.crafted && !s.crafted.includes(p.id));
    const craftNew = () => {
      for (const p of open()) {
        const [a, b] = p.parents.map((f) => Object.keys(s.flowers).find((id) => PLANTS[id].family === f));
        if (a && b && act("craft", a, b)) return;
      }
    };
    // A seed for a flower that some recipe still needs and that is not growing yet.
    const parent = () => {
      const have = {}, count = (id, n) => { have[PLANTS[id].family] = (have[PLANTS[id].family] ?? 0) + n; };
      for (const [id, n] of Object.entries(s.flowers)) count(id, n);
      for (const bed of s.beds) if (bed) count(bed.plant, 1);
      for (const p of open()) for (const f of p.parents) {
        if (have[f] > 0) { have[f]--; continue; }
        const seed = forSale(s).find((x) => x.family === f && x.price <= s.coins);
        if (seed) return seed;
      }
    };
    // What his bouquet still needs, once nothing new is left to grow.
    const forWish = () => {
      const missing = (s.wish ?? []).filter((id) => !s.flowers[id] && !s.seeds[id] && !s.beds.some((b) => b?.plant === id));
      const buy = forSale(s).find((p) => missing.includes(p.id) && p.price <= s.coins);
      if (buy) return buy;
      for (const id of missing) if (PLANTS[id].crafted) {
        const have = PLANTS[id].parents.map((f) => Object.keys(s.flowers).find((x) => PLANTS[x].family === f && !s.wish.includes(x)));
        if (have.every(Boolean)) { act("craft", ...have); return; }
        const f = PLANTS[id].parents.find((f, i) => !have[i] && !s.beds.some((b) => b && PLANTS[b.plant].family === f && !s.wish.includes(b.plant)));
        if (f) return forSale(s).find((p) => p.family === f && !s.wish.includes(p.id) && p.price <= s.coins);
      }
    };
    act("bouquet");
    const fill = () => {
      s.beds.forEach((bed, plot) => { if (inFlower(bed)) act("gather", plot); });
      s.beds.forEach((bed, plot) => {
        if (s.beds[plot] !== null) return;
        craftNew();
        if (!Object.keys(s.seeds).length) {
          const affordable = forSale(s).filter((p) => p.price <= s.coins);
          const buy = affordable.find((p) => wants(p.id)) ?? parent() ?? forWish() ?? (Object.keys(s.seeds).length ? null : affordable.at(-1));
          if (buy) act("buySeed", buy.id);
        }
        const id = Object.keys(s.seeds).find(wants) ?? Object.keys(s.seeds)[0];
        if (id) act("plant", plot, id);
      });
    };
    fill();
    tend();
    if (plotPrice(s) !== null && s.coins >= plotPrice(s) + (s.water > 0 ? 15 : 60)) { act("buyPlot"); fill(); tend(); }
    act("bouquet");
    if (plotPrice(s) === null && s.coins >= 200) act("paint", "house", Object.keys(PAINTS).find((c) => c !== s.paint.house && c !== s.paint.garden));
    act("nextDay");
    return { state: s, events: log };
  }

  return { PAINTS, PARTS, wishReady, TUNING, HABITS, FAMILIES, PLANTS, FAVOURS, GOALS, SEASONS, seasonOf, heartsFor, inFlower, grown, thirsty, plotPrice, craftPrice, mixes, forSale, childOf, fresh, actions, playDay };
})();
if (typeof module !== "undefined") module.exports = Rules;
