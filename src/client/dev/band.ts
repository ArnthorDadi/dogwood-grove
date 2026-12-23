/**
 * The developer menu's light-band override (D16, design §6.28). It changes two
 * attributes on <html> and nothing else: no clock is shifted, nothing is
 * stored and nothing is sent. A reload resets it.
 */
import { applyStoredTheme, type Theme } from "../theme";

export const BANDS = ["morning", "day", "golden", "night"] as const;
export type Band = (typeof BANDS)[number];

/** Design §3.10: morning and day are light, golden hour and night are dark. */
const THEME_OF: Record<Band, Theme> = {
  morning: "light",
  day: "light",
  golden: "dark",
  night: "dark",
};

/** Draws the page in a band; null hands it back to the app's own theme. */
export function applyBand(
  band: Band | null,
  root: Pick<HTMLElement, "setAttribute" | "removeAttribute">,
  storage: Pick<Storage, "getItem">,
): void {
  if (band === null) {
    root.removeAttribute("data-band");
    applyStoredTheme(root, storage);
    return;
  }
  root.setAttribute("data-band", band);
  root.setAttribute("data-theme", THEME_OF[band]);
}

/** The partner's pages, `/g/` and `/g/<token>`, never get the menu (NFR-011). */
export function isPartnerPath(pathname: string): boolean {
  return /^\/g(\/|$)/.test(pathname);
}
