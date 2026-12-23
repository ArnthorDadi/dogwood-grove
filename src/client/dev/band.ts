/**
 * The developer menu's view overrides (D16, design §6.28): the light band and
 * the season. They change attributes on the page and nothing else: no clock is
 * shifted, nothing is stored and nothing is sent. A reload resets them.
 */
import type { Season } from "../../shared/garden";
import { type Band, showBand } from "../light";

/** Draws the page in a band; null hands it back to the light it loaded in. */
export function applyBand(
  band: Band | null,
  root: Pick<HTMLElement, "setAttribute">,
  loaded: Band,
): void {
  showBand(root, band ?? loaded);
}

/** The garden's own season, and the one written over it. */
let own: string | undefined;
let written: string | undefined;

/** Draws the ground in a season; null hands it back to the garden's own. */
export function applySeason(season: Season | null, garden: HTMLElement | null): void {
  if (garden === null) return;
  // Anything but the last value written here is the garden's own: its date can
  // move into another season while one is chosen.
  if (garden.dataset.season !== written) own = garden.dataset.season;
  garden.dataset.season = season ?? own;
  written = season ?? undefined;
}

/** The partner's pages, `/g/` and `/g/<token>`, never get the menu (NFR-011). */
export function isPartnerPath(pathname: string): boolean {
  return /^\/g(\/|$)/.test(pathname);
}
