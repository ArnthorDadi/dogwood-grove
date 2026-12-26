/** The small pieces the yard and the sheets share. */
import type { CSSProperties, ReactNode } from "react";
import { kindOf, type KindId } from "../../shared/definitions/kinds";
import { STAGES } from "../../shared/garden";
import { frame } from "../sprite-frame";
import { litersLabel } from "./plot-label";

/** purse-icons.png, left to right (sprite brief §1.2). */
const ICONS = [
  "water",
  "coins",
  "hearts",
  "shop",
  "craft",
  "bag",
  "goals",
  "favours",
  "help",
  "sound-off",
  "sound-on",
  "ribbon",
  "tick",
  "packet",
] as const;
export type IconName = (typeof ICONS)[number];

/** A pixel icon at a whole scale: 1 beside text, 2 on its own. */
export function Icon({ name, scale = 1 }: { name: IconName; scale?: 1 | 2 }) {
  const style: CSSProperties & Record<"--icon" | "--px", string> = {
    "--icon": String(ICONS.indexOf(name)),
    "--px": `${scale}px`,
  };
  return <span aria-hidden="true" className="icon" style={style} />;
}

/** A kind's bloom, or its seed packet, in a well. */
export function Well({
  kind,
  packet = false,
  size = "small",
  children,
}: {
  kind: KindId | null;
  packet?: boolean;
  size?: "small" | "large";
  children?: ReactNode;
}) {
  return (
    <span aria-hidden="true" className={`well well--${size}`}>
      {kind === null || packet ? (
        <Icon name="packet" scale={2} />
      ) : (
        <span
          className="garden-sprite well__bloom"
          style={frame(`${kind}.png`, 32, STAGES.length, STAGES.length - 1)}
        />
      )}
      {children}
    </span>
  );
}

/** The liters a plant has had and needs, as drops: never a bar (design §6.5). */
export function WaterMarks({ water, liters }: { water: number; liters: number }) {
  const columns = liters > 6 ? Math.ceil(liters / 2) : liters;
  return (
    <span
      className="drops"
      role="img"
      aria-label={water > 0 ? litersLabel(water, liters) : undefined}
      aria-hidden={water > 0 ? undefined : true}
      style={{ gridTemplateColumns: `repeat(${columns}, auto)` }}
    >
      {Array.from({ length: liters }, (_, i) => (
        <svg
          key={i}
          aria-hidden="true"
          viewBox="0 0 6 8"
          className={i < water ? "drop drop--full" : "drop"}
        >
          <path d="M3 .8C4.100 2.600 5.300 3.800 5.300 5.200a2.300 2.300 0 0 1-4.600 0C.7 3.800 1.900 2.600 3 .8z" />
        </svg>
      ))}
    </span>
  );
}

/** A ribbon on what he asked for, with the words where there is room (§6.33). */
export function ForHim() {
  return (
    <span aria-hidden="true" className="for-him">
      <Icon name="ribbon" />
      for him
    </span>
  );
}

/** A price as the row's one action. It stays in place and readable when she cannot pay. */
export function Price({
  label,
  price,
  currency = "coins",
  purse,
  online,
  onBuy,
  children,
}: {
  /** The whole accessible name, thing and price. */
  label: string;
  price: number;
  currency?: "coins" | "hearts";
  purse: number;
  online: boolean;
  onBuy: (button: HTMLButtonElement) => void;
  children?: ReactNode;
}) {
  const short = purse < price;
  return (
    <button
      type="button"
      className="btn btn--primary price"
      aria-label={short && currency === "coins" ? `${label}. Not enough coins yet.` : label}
      aria-disabled={short || !online ? true : undefined}
      onClick={(e) => {
        // A tap she cannot pay for is answered in words, not refused in silence.
        if (online) onBuy(e.currentTarget);
      }}
    >
      {children}
      <Icon name={currency} />
      {price}
    </button>
  );
}

export const kindName = (kind: KindId) => kindOf(kind).name;
