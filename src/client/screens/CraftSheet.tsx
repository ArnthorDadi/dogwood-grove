/** SC-06, two gathered flowers and some coins become a new seed (design §6.10). */
import { useState } from "react";
import {
  childOf,
  type CraftedKind,
  familyOf,
  KINDS,
  type KindId,
  mixes,
} from "../../shared/definitions/kinds";
import { FAMILIES } from "../../shared/definitions/plants";
import { countOf, craftPrice, flowersFor, kindsIn, parentNames } from "../../shared/economy";
import type { OwnerState } from "../../shared/schema";
import { many } from "../copy";
import { keptForHim } from "../his-lines";
import { reveal } from "../juice";
import type { Game } from "./game";
import { ForHim, kindName, Price, WaterMarks, Well } from "./parts";

function RecipeRow({
  garden,
  recipe,
  onPick,
}: {
  garden: OwnerState;
  recipe: CraftedKind;
  onPick: (a: KindId, b: KindId) => void;
}) {
  const [one, two] = parentNames(recipe);
  const [a = null, b = null] = flowersFor(garden, recipe);
  const parents = `${one} + ${two.toLowerCase()}`;
  const needs = recipe.parents.flatMap((family, i) => {
    if ((i === 0 ? a : b) !== null) return [];
    const kept = kindsIn(garden.flowers).find((id) => familyOf(id) === family);
    if (kept !== undefined && keptForHim(garden, kept)) return [`${kindName(kept)} kept for him.`];
    const name = FAMILIES[family].name.toLowerCase();
    return [`Needs ${/^[aeiou]/.test(name) ? "an" : "a"} ${name}.`];
  });
  const words = (
    <span className="row__words">
      <span className="row__name">{recipe.name}</span>
      <span className="row__facts">{parents}</span>
      <span className="row__facts">
        {needs.length > 0 ? needs.join(" ") : "Tap to pick its flowers."}
      </span>
    </span>
  );
  if (a === null || b === null)
    return (
      <li className="row">
        <Well kind={recipe.id} />
        {words}
      </li>
    );
  return (
    <li>
      <button
        type="button"
        className="row row--button"
        aria-label={`${recipe.name}. ${one} and ${two.toLowerCase()}. Tap to pick its flowers.`}
        onClick={() => onPick(a, b)}
      >
        <Well kind={recipe.id} />
        {words}
      </button>
    </li>
  );
}

/** One function each for every render, so the reveal plays once. */
const revealNew = (well: Element | null) => reveal(well, true);
const revealKnown = (well: Element | null) => reveal(well, false);

export function CraftSheet({ garden, online, run }: Game) {
  const [picks, setPicks] = useState<readonly KindId[]>([]);
  const [made, setMade] = useState<{ kind: KindId; first: boolean } | null>(null);
  // A pick whose flower is gone (a write taken back, a bouquet given) is no pick.
  const [a = null, b = null] = picks.filter((kind) => countOf(garden.flowers, kind) > 0);
  const flowers = kindsIn(garden.flowers)
    .filter(mixes)
    .sort((x, y) => Number(garden.wish?.includes(y)) - Number(garden.wish?.includes(x)));
  const child = a !== null && b !== null ? childOf(a, b) : null;
  const known = child !== null && garden.recipes.some((id) => id === child.id);
  const recipes = KINDS.flatMap((kind) =>
    kind.crafted && garden.recipes.some((id) => id === kind.id) ? [kind] : [],
  );
  const nothingMixes = a !== null && b === null && !flowers.some((kind) => childOf(a, kind));
  const his = [a, b].filter((kind) => kind !== null && keptForHim(garden, kind)).length;

  const pick = (kind: KindId) => {
    setMade(null);
    setPicks(
      kind === a
        ? b === null
          ? []
          : [b]
        : kind === b && a !== null
          ? [a]
          : a === null
            ? [kind]
            : [a, kind],
    );
  };
  const craft = (button: HTMLButtonElement) => {
    if (a === null || b === null) return;
    const done = run(() => ({ name: "craft", body: { a, b } }), button);
    if (!done.ok) return;
    const crafted = done.events.find((e) => e.type === "crafted");
    if (crafted?.type !== "crafted") return;
    setMade(crafted);
    setPicks([]);
    void done.written.then((events) => {
      if (events === null) setMade(null);
    });
  };

  return (
    <>
      {made === null ? null : (
        <div role="status" className="made">
          <span ref={made.first ? revealNew : revealKnown} key={made.kind} className="made__bloom">
            <Well kind={made.kind} size="large" />
          </span>
          <p className="row__name">
            {made.first ? `You made something new: ${kindName(made.kind)}.` : kindName(made.kind)}
          </p>
          <p>The seed is in your bag.</p>
        </div>
      )}
      {flowers.length === 0 ? (
        <p className="sheet__lead">
          No flowers to mix yet. Gather one that is in bloom and it turns up here.
        </p>
      ) : (
        <>
          <p className="sheet__lead">
            Pick two different kinds of flower you have gathered. Any colour works. They make a seed
            the shop never sells.
          </p>
          <ul className="stock">
            {flowers.map((kind) => {
              const picked = kind === a || kind === b;
              const no = a !== null && !picked && childOf(a, kind) === null;
              const count = countOf(garden.flowers, kind);
              return (
                <li key={kind}>
                  <button
                    type="button"
                    className="stock__chip"
                    aria-pressed={picked}
                    disabled={no}
                    aria-label={`${kindName(kind)}, ${count}.${garden.wish?.includes(kind) ? " For his bouquet." : ""}${no ? " Does not mix with that." : ""}`}
                    onClick={() => pick(kind)}
                  >
                    <Well kind={kind}>
                      <span className="stock__count">{`× ${count}`}</span>
                    </Well>
                    <span>{kindName(kind)}</span>
                    {garden.wish?.includes(kind) ? <ForHim /> : null}
                    {no ? <span className="stock__no">does not mix with that</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <div role="group" aria-label="Craft a new plant" className="bench">
            <div aria-hidden="true" className="bench__wells">
              {a === null ? <span className="well well--small" /> : <Well kind={a} />}
              <span>+</span>
              {b === null ? <span className="well well--small" /> : <Well kind={b} />}
              <span>→</span>
              {child === null ? (
                <span className="well well--small" />
              ) : (
                <Well kind={child.id} packet={!known} />
              )}
            </div>
            <div aria-live="polite" className="bench__words">
              {child !== null ? (
                <>
                  <p className="row__name">{known ? child.name : "Something new"}</p>
                  <p className="row__facts">
                    <WaterMarks water={0} liters={child.liters} />
                    {`${craftPrice(garden, child)} coins · ${many(child.liters, "liter")} · ${many(child.hearts, "heart")}`}
                  </p>
                  <p>Uses both flowers.</p>
                  {his === 0 ? null : (
                    <p>{his === 1 ? "One is from his bouquet." : "Both are from his bouquet."}</p>
                  )}
                </>
              ) : a === null ? (
                <p>Pick the first flower.</p>
              ) : nothingMixes ? (
                <p>Nothing in the bag mixes with that yet. Gather another kind.</p>
              ) : (
                <p>{`${kindName(a)}, and one more kind.`}</p>
              )}
            </div>
            {child === null ? null : (
              <div className="actions">
                <Price
                  label={`Craft, ${craftPrice(garden, child)} coins`}
                  price={craftPrice(garden, child)}
                  purse={garden.purse.coins}
                  online={online}
                  onBuy={craft}
                >
                  Craft
                </Price>
                <button type="button" className="btn btn--ghost" onClick={() => setPicks([])}>
                  Start again
                </button>
              </div>
            )}
          </div>
        </>
      )}
      {recipes.length === 0 ? null : (
        <section aria-labelledby="recipes">
          <h3 id="recipes" className="sheet__part">
            Your recipes
          </h3>
          <ul className="rows">
            {recipes.map((recipe) => (
              <RecipeRow
                key={recipe.id}
                garden={garden}
                recipe={recipe}
                onPick={(x, y) => {
                  setMade(null);
                  setPicks([x, y]);
                  document
                    .querySelector(".bench")
                    ?.scrollIntoView({ block: "center", behavior: "smooth" });
                }}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
