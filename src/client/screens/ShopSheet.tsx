/** SC-05, the seed shop and the paint, and the planting sheet's shop part. */
import type { ReactNode } from "react";
import { type KindId, kindOf, type ShopKind } from "../../shared/definitions/kinds";
import {
  type Paint,
  PAINTS,
  ROOF_PARTS,
  type RoofPart,
  TUNING,
} from "../../shared/definitions/tuning";
import {
  countOf,
  forSale,
  hasBloomed,
  kindsIn,
  nextPlot,
  paintOnSale,
  thirstyPlots,
} from "../../shared/economy";
import type { OwnerState } from "../../shared/schema";
import { many } from "../copy";
import type { Game } from "./game";
import { ForHim, Icon, Price, WaterMarks, Well } from "./parts";

const wished = (garden: OwnerState, kind: KindId) => garden.wish?.includes(kind) === true;
/** What he asked for comes first (FR-137); the rest keep their order. */
const hisFirst = (garden: OwnerState, kinds: readonly KindId[]) =>
  [...kinds].sort((a, b) => Number(wished(garden, b)) - Number(wished(garden, a)));

export function SeedRow({
  garden,
  kind,
  children,
}: {
  garden: OwnerState;
  kind: KindId;
  children: ReactNode;
}) {
  const { name, liters, hearts } = kindOf(kind);
  const had = countOf(garden.seeds, kind);
  return (
    <li className="row">
      <Well kind={kind} />
      <div className="row__words">
        <p className="row__name">
          {name}
          {hasBloomed(garden, kind) ? null : <span className="row__new">New</span>}
          {wished(garden, kind) ? <ForHim /> : null}
        </p>
        <p className="row__facts">
          <WaterMarks water={0} liters={liters} />
          <span>{`${many(liters, "liter")} · ${many(hearts, "heart")}`}</span>
          {had > 0 ? <span>{`× ${had} in the bag`}</span> : null}
        </p>
      </div>
      {children}
    </li>
  );
}

const forBouquet = (garden: OwnerState, kind: KindId) =>
  wished(garden, kind) ? ". For his bouquet" : "";

export function ShopSheet({ garden, online, run, open }: Game) {
  const plot = nextPlot(garden);
  const { coins } = garden.purse;
  const kinds = new Map<KindId, ShopKind>(forSale(garden).map((kind) => [kind.id, kind]));
  return (
    <>
      <ul className="rows">
        {plot === null ? null : (
          <li className="row">
            <span aria-hidden="true" className="well well--small">
              <span className="garden-sprite well__sign" />
            </span>
            <div className="row__words">
              <p className="row__name">A new plot</p>
            </div>
            <Price
              label={`Open a new plot, ${many(plot.price, "coin")}`}
              price={plot.price}
              purse={coins}
              online={online}
              onBuy={(button) => run(() => ({ name: "plot", body: {} }), button)}
            />
          </li>
        )}
        {paintOnSale(garden) ? (
          <li className="row">
            <span aria-hidden="true" className="well well--small">
              <span className="well__paints" />
            </span>
            <div className="row__words">
              <p className="row__name">Paint for the roofs</p>
            </div>
            <button
              type="button"
              className="btn btn--secondary price"
              aria-label={`Paint for the roofs, ${TUNING.paintPrice} coins`}
              onClick={() => open({ name: "paint" })}
            >
              <Icon name="coins" />
              {TUNING.paintPrice}
            </button>
          </li>
        ) : null}
        {hisFirst(garden, [...kinds.keys()]).map((id) => {
          const { name, price } = kinds.get(id) ?? { name: "", price: 0 };
          return (
            <SeedRow key={id} garden={garden} kind={id}>
              <Price
                label={`Buy ${/^[aeiou]/i.test(name) ? "an" : "a"} ${name} seed, ${many(price, "coin")}${forBouquet(garden, id)}`}
                price={price}
                purse={coins}
                online={online}
                onBuy={(button) => run(() => ({ name: "seed", body: { kind: id } }), button)}
              />
            </SeedRow>
          );
        })}
      </ul>
      <p className="sheet__note">Bloom a flower and its next colour turns up here.</p>
    </>
  );
}

const PAINT_LIST = Object.entries(PAINTS).flatMap(([id, name]) => {
  const paint = (["clay", "teal", "dusk", "lantern", "grass", "soil"] as const).find(
    (known: Paint) => known === id,
  );
  return paint === undefined ? [] : [{ paint, name }];
});
const PARTS: readonly RoofPart[] = ["house", "garden"];

export function PaintSheet({ garden, online, run, open }: Game) {
  const { coins } = garden.purse;
  const price = TUNING.paintPrice;
  return (
    <>
      <p className="sheet__lead">{`Paint costs ${price} coins.`}</p>
      {PARTS.map((part) => (
        <section key={part} aria-labelledby={`paint-${part}`}>
          <h3 id={`paint-${part}`} className="sheet__part">
            {ROOF_PARTS[part]}
          </h3>
          <ul className="swatches">
            {PAINT_LIST.map(({ paint, name }) => {
              const used = garden.roofs[part] === paint;
              return (
                <li key={paint}>
                  <button
                    type="button"
                    className={`swatch swatch--${paint}`}
                    aria-label={`${ROOF_PARTS[part]}, ${name}, ${used ? "in use" : `${price} coins`}`}
                    aria-disabled={used || !online || coins < price ? true : undefined}
                    onClick={() => {
                      if (online) run(() => ({ name: "paint", body: { part, color: paint } }));
                    }}
                  >
                    <span aria-hidden="true" className="swatch__color">
                      {used ? (
                        <svg viewBox="0 0 16 16">
                          <path d="M3.500 8.500l3 3 6-7" />
                        </svg>
                      ) : null}
                    </span>
                    <span aria-hidden="true">{name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <button type="button" className="btn btn--ghost" onClick={() => open({ name: "shop" })}>
        Back to the shop
      </button>
    </>
  );
}

/** SC-01/planting: her seeds, then the shop's, planted in one tap (design §6.32). */
export function PlantingSheet({
  garden,
  online,
  open,
  onPlant,
}: Game & { onPlant: (kind: KindId, buy: boolean) => void }) {
  const { coins } = garden.purse;
  const seeds = hisFirst(garden, kindsIn(garden.seeds));
  const shop = forSale(garden).filter((kind) => countOf(garden.seeds, kind.id) === 0);
  const prices = new Map<KindId, ShopKind>(shop.map((kind) => [kind.id, kind]));
  const broke = seeds.length === 0 && shop.every((kind) => kind.price > coins);
  return (
    <>
      {seeds.length > 0 ? (
        <ul className="rows">
          {seeds.map((id) => (
            <SeedRow key={id} garden={garden} kind={id}>
              <button
                type="button"
                className="btn btn--primary"
                aria-label={`Plant ${/^[aeiou]/i.test(kindOf(id).name) ? "an" : "a"} ${kindOf(id).name}${forBouquet(garden, id)}`}
                aria-disabled={online ? undefined : true}
                onClick={() => {
                  if (online) onPlant(id, false);
                }}
              >
                Plant
              </button>
            </SeedRow>
          ))}
        </ul>
      ) : broke ? (
        <>
          <p className="sheet__lead">
            No seeds in the bag, and the next one costs a few more coins. Tell him about your day to
            earn some.
          </p>
          <button type="button" className="btn btn--primary" onClick={() => open({ name: "tell" })}>
            Tell him
          </button>
        </>
      ) : (
        <p className="sheet__lead">No seeds in the bag. The shop has some, planted right away.</p>
      )}
      {shop.length > 0 ? (
        <>
          <h3 className="sheet__part">From the shop</h3>
          <ul className="rows">
            {hisFirst(garden, [...prices.keys()]).map((id) => {
              const { name, price } = prices.get(id) ?? { name: "", price: 0 };
              return (
                <SeedRow key={id} garden={garden} kind={id}>
                  <Price
                    label={`Buy and plant ${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}, ${many(price, "coin")}${forBouquet(garden, id)}`}
                    price={price}
                    purse={coins}
                    online={online}
                    onBuy={() => onPlant(id, true)}
                  >
                    Plant
                  </Price>
                </SeedRow>
              );
            })}
          </ul>
        </>
      ) : null}
    </>
  );
}

/** SC-01/in-bloom: leave it standing, or gather it (design §7.1). */
export function BloomSheet({
  garden,
  online,
  close,
  kind,
  onGather,
}: Game & { kind: KindId; onGather: (replant: boolean) => void }) {
  const definition = kindOf(kind);
  const seeded = countOf(garden.seeds, kind) > 0;
  const price = definition.crafted ? null : definition.price;
  const canReplant = seeded || price !== null;
  return (
    <div className="bloom">
      <Well kind={kind} size="large" />
      <p>
        In full bloom. Leave it standing as long as you like, or gather it to make room for a new
        seed. The flower goes in your bag.
      </p>
      {wished(garden, kind) ? <p>He would love this one for his bouquet.</p> : null}
      <div className="actions">
        <button
          type="button"
          className="btn btn--primary"
          aria-disabled={online ? undefined : true}
          onClick={() => {
            if (online) onGather(false);
          }}
        >
          Gather
        </button>
        {canReplant ? (
          <button
            type="button"
            className="btn btn--secondary"
            aria-disabled={
              !online || (!seeded && price !== null && garden.purse.coins < price)
                ? true
                : undefined
            }
            onClick={() => {
              if (online) onGather(true);
            }}
          >
            Gather and replant
            {seeded || price === null ? null : (
              <>
                <Icon name="coins" />
                <span>
                  {price}
                  <span className="sr-only"> coins</span>
                </span>
              </>
            )}
          </button>
        ) : null}
        <button type="button" className="btn btn--ghost" onClick={() => void close()}>
          Leave it
        </button>
      </div>
    </div>
  );
}

/** Whether "Water all" has more than one plant to pour on (design §7.1). */
export const canWaterAll = (garden: OwnerState) =>
  garden.purse.water > 0 &&
  thirstyPlots({ ...garden, purse: { ...garden.purse, water: garden.plots.length } }).length > 1;
