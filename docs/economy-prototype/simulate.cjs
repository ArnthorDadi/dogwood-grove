// PROTOTYPE — how the prices play out. Run: node docs/economy-prototype/simulate.cjs
const fs = require("fs"), path = require("path"), vm = require("vm");
const R = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "rules.js"), "utf8") + ";Rules", { structuredClone });
for (const onePerDay of [true, false]) {
  console.log(`\n== ${onePerDay ? "one liter per plant per day" : "no daily limit"}`);
  for (const habits of [1, 2, 4, 7]) {
    let s = { ...R.fresh(), onePerDay }, first = {};
    const rows = [];
    for (let d = 1; d <= 180; d++) {
      const r = R.playDay(s, habits); s = r.state;
      for (const e of r.events) { const k = e.kind === "goal" ? e.goal.id : e.kind; first[k] ??= d; }
      if ([7, 30, 90, 180].includes(d)) rows.push({ day: d, water: s.water, coins: s.coins, heartsPerWeek: +(s.totals.hearts / d * 7).toFixed(1), plots: s.beds.length, kinds: Object.keys(s.grown).length });
    }
    console.log(`\n${habits} habits/day  first bloom d${first.bloomed}, craft d${first.crafted}, plot d${first.plot}, all plots d${first["all-plots"]}, shop done d${first["all-shop"]}, everything d${first.everything}`);
    console.table(rows);
  }
}
