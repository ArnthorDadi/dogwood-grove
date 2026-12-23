import type { CSSProperties } from "react";

/** A length in art pixels: the garden's integer scale times n (design §11.1). */
export const art = (n: number) => `calc(${n} * var(--px))`;

/**
 * One frame of a sprite sheet in public/sprites/, scaled by the art pixel.
 * `down` is how far down the sheet the frame's row starts, in art pixels.
 */
export function frame(
  sheet: string,
  frameWidth: number,
  frames: number,
  index: number,
  down = 0,
): CSSProperties {
  return {
    backgroundImage: `url(/sprites/${sheet})`,
    backgroundSize: `${art(frameWidth * frames)} auto`,
    backgroundPosition: `${art(-index * frameWidth)} ${art(-down)}`,
  };
}

/** A sprite's box in the yard, in art pixels. */
export const box = (x: number, y: number, width: number, height: number): CSSProperties => ({
  left: art(x),
  top: art(y),
  width: art(width),
  height: art(height),
});
