// A player for the rules' tests: plays a garden forward with the real `apply`,
// the way someone who tells him a few things a day would.
import {
  apply,
  forSale,
  kindsIn,
  nextPlot,
  thirstyPlots,
  turnTo,
  wishFor,
} from "../../src/shared/economy";
import { HABITS } from "../../src/shared/definitions/habits";
import { childOf, familyOf, KINDS, type KindId } from "../../src/shared/definitions/kinds";
import { addDays } from "../../src/shared/garden";
import type { Action, GameEvent, OwnerState } from "../../src/shared/schema";

export class Player {
  readonly events: GameEvent[] = [];
  readonly wishes: Record<"wish" | "last" | "known", readonly KindId[]>[] = [];
  bouquets = 0;

  constructor(public state: OwnerState) {}

  /** Does the action if the rules allow it, and says whether they did. */
  try(action: Action): boolean {
    const outcome = apply(this.state, action);
    if (!outcome.ok) return false;
    this.state = outcome.state;
    this.events.push(...outcome.events);
    if (action.name === "bouquet") this.bouquets++;
    return true;
  }

  tell(count: number) {
    const start = this.state.purse.coins;
    for (let i = 0; i < count; i++) {
      const habit = HABITS[(start + i) % HABITS.length];
      if (habit) this.try({ name: "tell", body: { habit_id: habit.id, day: this.state.day } });
    }
  }

  sleep() {
    this.state = turnTo(this.state, addDays(this.state.day, 1));
    if (this.state.wish !== null) return;
    const wish = wishFor(this.state.collection, this.bouquets, this.state.vase);
    if (wish === null) return;
    this.wishes.push({ wish, last: this.state.vase, known: this.state.collection });
    this.state = { ...this.state, wish };
  }

  private isWanted(kind: KindId): boolean {
    const wished = this.state.wish?.includes(kind) === true;
    return !this.state.collection.includes(kind) || (wished && !this.state.flowers[kind]);
  }

  /** The families the next recipe still needs, neither gathered nor growing. */
  private missingFamilies(): string[] {
    const next = KINDS.flatMap((k) => (k.crafted ? [k] : [])).find(
      (k) => !this.state.recipes.some((id) => id === k.id),
    );
    const growing = this.state.plots.flatMap(({ plant }) => plant?.kind ?? []);
    const have = [...kindsIn(this.state.flowers), ...growing].map((id) => familyOf(id));
    return next?.parents.filter((family) => !have.includes(family)) ?? [];
  }

  /** One day of telling, watering, gathering, crafting and planting. */
  day(habits: number) {
    const day = () => this.state.day;
    this.try({ name: "gift", body: { which: "coins" } });
    this.try({ name: "gift", body: { which: "seed" } });
    if (this.state.plots.length === 0) this.try({ name: "plot", body: {} });
    this.tell(habits);
    this.try({ name: "bouquet", body: { day: day() } });
    // Leaves the blooms standing until five are in flower at once, that goal's one asking.
    const waiting = this.state.plots.length >= 5 && !this.state.goals.includes("full-yard");
    const allOpen = this.state.plots.every(({ plant }) => plant?.stage === "bloom");
    for (const { id, plant } of this.state.plots) {
      if (plant?.stage === "bloom" && (!waiting || allOpen))
        this.try({ name: "gather", body: { plot: id, day: day(), replant: false } });
    }
    const spare = kindsIn(this.state.flowers);
    for (const a of spare)
      for (const b of spare) {
        const child = childOf(a, b);
        if (child && !this.state.recipes.some((id) => id === child.id))
          this.try({ name: "craft", body: { a, b } });
      }
    for (const { id, plant } of this.state.plots) {
      if (plant !== null) continue;
      const seed = kindsIn(this.state.seeds)[0];
      if (seed) {
        this.try({ name: "plant", body: { plot: id, kind: seed, day: day(), buy: false } });
        continue;
      }
      const sale = forSale(this.state).filter((k) => k.price <= this.state.purse.coins);
      const wanted =
        sale.find((k) => !this.state.collection.includes(k.id)) ??
        sale.find((k) => this.missingFamilies().includes(k.family)) ??
        sale.find((k) => this.isWanted(k.id)) ??
        sale[this.events.length % Math.max(1, sale.length)];
      if (wanted)
        this.try({ name: "plant", body: { plot: id, kind: wanted.id, day: day(), buy: true } });
    }
    // New kinds and his flowers first; whatever is left in the can goes on the rest.
    for (const { id, plant } of this.state.plots) {
      if (plant && this.isWanted(plant.kind))
        this.try({ name: "water", body: { plots: [id], day: day() } });
    }
    const plots = thirstyPlots(this.state);
    if (plots.length > 0) this.try({ name: "water", body: { plots, day: day() } });
    const next = nextPlot(this.state);
    if (next && this.state.purse.coins >= next.price + 25) this.try({ name: "plot", body: {} });
  }
}
