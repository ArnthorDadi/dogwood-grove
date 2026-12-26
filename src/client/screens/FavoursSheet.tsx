/**
 * SC-09, what hearts buy from him (design §6.38). The titles, prices and lines
 * come from the server: none of them is in this code (invariant 15).
 */
import { useState } from "react";
import type { Game } from "./game";
import { Icon, Price } from "./parts";

/** One function for every render, so focus moves once, when the element appears. */
const takeFocus = (element: HTMLElement | null) => element?.focus();

export function FavoursSheet({ garden, online, run }: Game) {
  const [asking, setAsking] = useState<string | null>(null);
  /** The favour just picked, and his phone's line once the server has answered. */
  const [sent, setSent] = useState<{ title: string; line: string | null } | null>(null);
  const { hearts } = garden.purse;

  const spend = (id: string, title: string, button: HTMLButtonElement) => {
    const done = run(({ day }) => ({ name: "favour", body: { favour_id: id, day } }), button);
    setAsking(null);
    if (!done.ok) return;
    setSent({ title, line: null });
    void done.written.then((events) => {
      if (events === null) return setSent(null);
      const picked = events.find((e) => e.type === "picked");
      setSent({ title, line: picked?.type === "picked" ? picked.line : null });
    });
  };

  if (sent !== null)
    return (
      <div className="sent">
        <h3 tabIndex={-1} ref={takeFocus} className="sheet__part">
          It&apos;s yours
        </h3>
        <p className="row__name">{sent.title}</p>
        {sent.line === null ? null : (
          <>
            <p className="row__facts">What his phone shows</p>
            <blockquote>{sent.line}</blockquote>
            <p>Nothing about which habits or flowers paid for it.</p>
          </>
        )}
        <button type="button" className="btn btn--secondary" onClick={() => setSent(null)}>
          Back to favours
        </button>
      </div>
    );

  return (
    <>
      <p className="sheet__lead">Extras, for hearts. Hearts come from blooms and goals.</p>
      <ul className="rows">
        {garden.favours.map(({ id, title, price }) => (
          <li key={id} className="row row--favour">
            <div className="row__words">
              <p className="row__name">{title}</p>
            </div>
            {asking === id ? (
              <div className="favour__ask">
                <p>{`This uses ${price} of your ${hearts} hearts. He gets a message, and it waits in your bag.`}</p>
                <div className="actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    ref={takeFocus}
                    disabled={!online}
                    onClick={(e) => spend(id, title, e.currentTarget)}
                  >
                    Yes, spend
                    <Icon name="hearts" />
                    {price}
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => setAsking(null)}>
                    Not now
                  </button>
                </div>
              </div>
            ) : (
              <Price
                label={`${title}, ${price} hearts`}
                price={price}
                currency="hearts"
                purse={hearts}
                online={online}
                onBuy={(button) => {
                  // Too few hearts: the rules say so in the toast.
                  if (hearts >= price) setAsking(id);
                  else spend(id, title, button);
                }}
              />
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
