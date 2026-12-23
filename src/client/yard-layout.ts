/**
 * Where everything stands in the yard, in art pixels (design §6.1, §11.3). The
 * yard is a column 120 wide; six rows of two plots stand either side of the
 * path, in plot-id order.
 */
export const YARD_HEIGHT = 444;

/** A plot's 40 × 32 frame starts 3 above its soil. */
const FIRST_ROW = 133;
const ROW_STEP = 52;

/** Which side of the path the n-th plot is on. */
export const isRight = (index: number) => index % 2 === 1;

export function plotAt(index: number): { x: number; y: number } {
  return { x: isRight(index) ? 78 : 2, y: FIRST_ROW + Math.floor(index / 2) * ROW_STEP };
}

/** The 16 × 48 lantern post on the plot's path side. */
export function lampAt(index: number): { x: number; y: number } {
  return { x: isRight(index) ? 68 : 38, y: plotAt(index).y - 14 };
}

/** The left edge of her 16 px figure when she stands on the path. */
export const PATH_X = 52;
