/**
 * A plot (design §6.2–§6.5): one button, a soil patch in the lawn with the
 * plant, its name and its drops. What a tap does depends only on the ground.
 */
import { kindOf } from "../../shared/definitions/kinds";
import type { OwnerPlot } from "../../shared/economy";
import { type Stage, STAGES } from "../../shared/garden";
import { art, frame } from "../sprite-frame";
import { plotAt } from "../yard-layout";
import { Icon, WaterMarks } from "./parts";
import { plotLabel } from "./plot-label";

/** plot-soil.png's columns; each of its six rows is one bed's own ragged edge. */
const SOIL = { tilled: 0, watered: 1, wildflowers: 3 } as const;
const soil = (index: number, column: number) =>
  frame("plot-soil.png", 40, 4, column, (index % 6) * 32);

export function PlotSlot({
  plot,
  index,
  stage,
  pending,
  online,
  onTap,
}: {
  plot: OwnerPlot;
  /** Its place in the yard, 0 to 11. */
  index: number;
  /** The stage on show: the old one until the water has landed. */
  stage: Stage | null;
  pending: boolean;
  online: boolean;
  onTap: () => void;
}) {
  const { plant } = plot;
  const { x, y } = plotAt(index);
  const kind = plant === null ? null : kindOf(plant.kind);
  return (
    <li className="plot-slot" style={{ left: art(x), top: art(y) }}>
      <button
        type="button"
        className={`plot${pending ? " plot--pending" : ""}`}
        aria-label={plotLabel(plant)}
        aria-disabled={online ? undefined : true}
        onClick={() => {
          if (online) onTap();
        }}
      >
        <span
          aria-hidden="true"
          className="garden-sprite plot__soil"
          style={soil(index, SOIL.tilled)}
        />
        {plant?.watered_today ? (
          <span
            aria-hidden="true"
            className="garden-sprite plot__soil plot__wet"
            style={soil(index, SOIL.watered)}
          />
        ) : null}
        {stage === "bloom" ? (
          <span
            aria-hidden="true"
            className="garden-sprite plot__soil plot__ring"
            style={soil(index, SOIL.wildflowers)}
          />
        ) : null}
        {/* Her figure sways this, so it never restarts the plant's own motion. */}
        <span aria-hidden="true" className="plot__stand" data-plot={index}>
          {plant !== null && stage !== null ? (
            <span
              className="garden-sprite plot__plant"
              style={frame(`${plant.kind}.png`, 32, STAGES.length, STAGES.indexOf(stage))}
            />
          ) : null}
        </span>
        <span aria-hidden="true" className="plot__info">
          <span className="plot__plank">
            {kind === null ? "Plant here" : kind.name}
            {plant !== null && kind !== null && stage !== "bloom" ? (
              <WaterMarks water={plant.water} liters={kind.liters} />
            ) : null}
            <span className="plot__pending" />
          </span>
        </span>
      </button>
    </li>
  );
}

/** The next plot she can open, and the only one that is marked (design §6.31). */
export function PlotSign({
  index,
  price,
  canPay,
  online,
  onTap,
}: {
  index: number;
  price: number;
  canPay: boolean;
  online: boolean;
  onTap: () => void;
}) {
  const { x, y } = plotAt(index);
  return (
    <li className="plot-slot" style={{ left: art(x), top: art(y) }}>
      <button
        type="button"
        className="plot"
        data-sign=""
        aria-label={`Open a new plot, ${price} coins.`}
        aria-disabled={online ? undefined : true}
        onClick={() => {
          if (online) onTap();
        }}
      >
        <span
          aria-hidden="true"
          className="garden-sprite plot-sign"
          style={frame("plot-sign.png", 24, 2, canPay ? 1 : 0)}
        />
        <span aria-hidden="true" className="plot-sign__price">
          <Icon name="coins" />
          {price}
        </span>
      </button>
    </li>
  );
}
