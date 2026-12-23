/**
 * The light over the yard (design §6.27): the band's tint, and at golden hour
 * and night a glow for each lamp, window and her hand lantern. They are layers
 * blended over the sprites, never a filter on them (NFR-012). CSS shows the
 * glow only in the two lit bands.
 */
import { lampAt } from "../yard-layout";

/**
 * One light: a small bright core at the flame, a soft halo, and a pool that
 * falls mostly downward, so the post and the bed are lit and the sky is not.
 * A window has no core, so its panes stay readable. The colours are garden.css's.
 */
function light(x: number, y: number, core = true): string {
  const at = (down: number) => `calc(${x} * var(--px)) calc(${y + down} * var(--px))`;
  const parts = [
    `radial-gradient(circle calc(9 * var(--px)) at ${at(0)}, var(--light-halo), transparent)`,
    `radial-gradient(ellipse calc(16 * var(--px)) calc(24 * var(--px)) at ${at(11)}, var(--light-pool), var(--light-pool-edge) 50%, transparent)`,
  ];
  if (core)
    parts.unshift(
      `radial-gradient(circle calc(3.4 * var(--px)) at ${at(0)}, var(--light-core), var(--light-core-edge) 50%, transparent)`,
    );
  return parts.join(", ");
}

/** The house's two windows and the porch lamp. */
const HOUSE_LIGHTS = [light(28, 46, false), light(92, 46, false), light(35, 79)];
/** Her lantern's light, centred in the 52 px square that moves with her. */
const HAND_LIGHT = light(26, 14);

export function YardLight({ lamps }: { lamps: number }) {
  const posts = Array.from({ length: lamps }, (_, i) => {
    const { x, y } = lampAt(i);
    return light(x + 7, y + 4);
  });
  return (
    <>
      <div aria-hidden="true" className="yard__tint" />
      <div
        aria-hidden="true"
        className="yard__glow yard__glow--lamps"
        style={{ backgroundImage: [...posts, ...HOUSE_LIGHTS].join(", ") }}
      />
      <div
        aria-hidden="true"
        className="yard__glow yard__glow--hand"
        style={{ backgroundImage: HAND_LIGHT }}
      />
    </>
  );
}
