import type { CSSProperties } from "react";

/** A length in art pixels: the garden's integer scale times n (design §11.1). */
export const art = (n: number) => `calc(${n} * var(--px))`;

/** One frame of a horizontal sprite sheet in public/sprites/, scaled by the art pixel. */
export function frame(
  sheet: string,
  frameWidth: number,
  frames: number,
  index: number,
): CSSProperties {
  return {
    backgroundImage: `url(/sprites/${sheet})`,
    backgroundSize: `${art(frameWidth * frames)} 100%`,
    backgroundPosition: `${art(-index * frameWidth)} 0`,
  };
}
