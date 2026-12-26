/** SC-07, what she has: seeds, flowers, favours, and every flower she has grown. */
import { useState } from "react";
import { type KindId, KINDS } from "../../shared/definitions/kinds";
import { type Bag, countOf, kindsIn } from "../../shared/economy";
import type { OwnerState } from "../../shared/schema";
import type { Game } from "./game";
import { ForHim, kindName, Well } from "./parts";

const dayName = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function StockList({
  title,
  id,
  bag,
  wish,
  packets,
  empty,
}: {
  title: string;
  id: string;
  bag: Bag;
  wish: OwnerState["wish"];
  packets: boolean;
  empty: string;
}) {
  const his = (kind: KindId) => wish?.includes(kind) === true;
  const kinds = [...kindsIn(bag)].sort((a, b) => Number(his(b)) - Number(his(a)));
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="sheet__part">
        {title}
      </h3>
      {kinds.length === 0 ? (
        <p className="sheet__note">{empty}</p>
      ) : (
        <ul className="stock">
          {kinds.map((kind) => (
            <li key={kind} className="stock__chip">
              <span className="sr-only">
                {`${kindName(kind)}, ${countOf(bag, kind)}.${his(kind) ? " For his bouquet." : ""}`}
              </span>
              <Well kind={kind}>
                {packets ? <span className="stock__packet" /> : null}
                <span className="stock__count">{`× ${countOf(bag, kind)}`}</span>
              </Well>
              <span aria-hidden="true">{kindName(kind)}</span>
              {his(kind) ? <ForHim /> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Tickets({ garden, online, run }: Game) {
  const titles = new Map(garden.favours.map(({ id, title }) => [id, title]));
  const tickets = [...garden.tickets].sort((a, b) => Number(a.done) - Number(b.done));
  return (
    <section aria-labelledby="bag-favours">
      <h3 id="bag-favours" className="sheet__part">
        Favours
      </h3>
      {tickets.length === 0 ? (
        <p className="sheet__note">None picked yet.</p>
      ) : (
        <ul className="rows">
          {tickets.map(({ id, favour_id, picked_on, done }) => {
            const title = titles.get(favour_id) ?? "Favours";
            const picked = `picked on ${dayName.format(new Date(`${picked_on}T00:00:00Z`))}`;
            const action = done ? "Undo" : "It happened";
            return (
              <li key={id} className="row row--ticket">
                <div className="row__words">
                  <p className={done ? "row__name row__name--done" : "row__name"}>{title}</p>
                  <p className="row__facts">{done ? "A good memory." : picked}</p>
                </div>
                <button
                  type="button"
                  className="btn btn--secondary"
                  aria-label={`${title}. ${picked.replace("picked", "Picked")}. ${action}.`}
                  // A ticket has the server's own number a moment after it is picked.
                  disabled={!online || id < 1}
                  onClick={() => run(() => ({ name: "happened", body: { id, done: !done } }))}
                >
                  {action}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Collection({ garden }: { garden: OwnerState }) {
  const [open, setOpen] = useState(false);
  const grown = KINDS.filter((kind) => garden.collection.includes(kind.id));
  return (
    <section aria-labelledby="bag-grown">
      <h3 id="bag-grown" className="sheet__part">
        Flowers you have grown
      </h3>
      {grown.length === 0 ? (
        <p className="sheet__note">Every flower that blooms is kept here.</p>
      ) : !open ? (
        <button type="button" className="btn btn--secondary" onClick={() => setOpen(true)}>
          Look through them
        </button>
      ) : (
        // Focusable, so the keyboard can scroll it.
        <ul className="carousel" tabIndex={0} aria-label="Collection">
          {grown.map((kind) => (
            <li key={kind.id} className="carousel__card">
              <Well kind={kind.id} size="large" />
              <span className="row__name">{kind.name}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function BagSheet(game: Game) {
  const { garden } = game;
  return (
    <>
      <StockList
        title="Seeds"
        id="bag-seeds"
        bag={garden.seeds}
        wish={garden.wish}
        packets
        empty="Empty. The shop has some."
      />
      <StockList
        title="Gathered flowers"
        id="bag-flowers"
        bag={garden.flowers}
        wish={garden.wish}
        packets={false}
        empty="Gather a flower in bloom and it waits here."
      />
      <Tickets {...game} />
      <Collection garden={garden} />
    </>
  );
}
