/**
 * The house, the porch with him on it and the dog house (design §6.1, §6.24):
 * the roofs in the colours she chose and the last bouquet beside him.
 */
import { familyOf, type KindId } from "../../shared/definitions/kinds";
import { type Paint, PAINTS } from "../../shared/definitions/tuning";
import { type Season, STAGES } from "../../shared/garden";
import type { OwnerState } from "../../shared/schema";
import { art, box, frame } from "../sprite-frame";

const colorIndex = (paint: Paint) => Object.keys(PAINTS).indexOf(paint);
const capital = (season: Season) => season.charAt(0).toUpperCase() + season.slice(1);

/** Where the flower sits in a bloom frame, for the kinds that do not hold it at the top. */
const FLOWER_AT: Readonly<Record<string, readonly [number, number]>> = {
  bluebell: [16, 7],
  foxglove: [16, 14],
  "berry-tree": [10, 8],
  "bubble-cactus": [13, 10],
  "butterfly-orchid": [8, 8],
  "heart-vine": [13, 10],
  "honey-pumpkin": [19, 12],
  "lantern-bell": [21, 8],
};

/** A small crop of a kind's own bloom: the vase stands in a gap 13 px wide. */
function Head({ kind, at }: { kind: KindId; at: number }) {
  const [x, y] = FLOWER_AT[familyOf(kind) ?? kind] ?? [13, 5];
  return (
    <span
      className="garden-sprite vase__head"
      style={{
        ...box(26 + at * 4, at === 1 ? 75 : 76, 5, 5),
        backgroundImage: `url(/sprites/${kind}.png)`,
        backgroundSize: `${art(32 * STAGES.length)} auto`,
        backgroundPosition: `${art(-(96 + x))} ${art(-y)}`,
      }}
    />
  );
}

export function Vase({ kinds }: { kinds: readonly KindId[] }) {
  return (
    <div aria-hidden="true" data-vase="">
      <span
        className="garden-sprite"
        style={{ ...box(27, 72, 16, 16), ...frame("vase.png", 16, 2, kinds.length > 0 ? 1 : 0) }}
      />
      {kinds.map((kind, i) => (
        <Head key={kind} kind={kind} at={i} />
      ))}
    </div>
  );
}

export function Farmyard({ roofs, vase }: Pick<OwnerState, "roofs" | "vase">) {
  const garden = colorIndex(roofs.garden);
  return (
    <>
      <div aria-hidden="true" className="garden-sprite yard__house" style={box(-4, 0, 128, 80)} />
      <div
        aria-hidden="true"
        className="garden-sprite"
        data-roof="house"
        style={{
          ...box(-4, 6, 128, 36),
          ...frame("roof-house.png", 128, 6, colorIndex(roofs.house)),
        }}
      />
      <div aria-hidden="true" className="garden-sprite yard__porch" style={box(-5, 66, 52, 52)} />
      <Vase kinds={vase} />
      <div
        aria-hidden="true"
        className="garden-sprite"
        data-roof="garden"
        style={{ ...box(-5, 66, 52, 20), ...frame("roof-garden.png", 96, 6, garden) }}
      />
      <div
        aria-hidden="true"
        className="garden-sprite"
        style={{ ...box(80, 76, 44, 42), ...frame("doghouse.png", 44, 1, 0) }}
      />
      <div
        aria-hidden="true"
        className="garden-sprite"
        data-roof="garden"
        style={{
          ...box(80, 76, 44, 20),
          ...frame("roof-garden.png", 96, 6, garden),
          backgroundPosition: `${art(-(garden * 96 + 52))} 0px`,
        }}
      />
    </>
  );
}

/** The season's word on a board by the wall: the world's clock (design §6.8). */
export function SeasonSign({ season }: { season: Season }) {
  return (
    <div className="season-sign yard__season">
      <span aria-hidden="true" className="season-sign__word">
        {season}
      </span>
      <span role="status" className="sr-only">{`${capital(season)} now.`}</span>
    </div>
  );
}
