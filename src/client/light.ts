/**
 * The clock's light (design §3.2, §3.10, §6.27). The band is chosen once, when
 * the page loads, and written to <html> with its theme. No timer moves it
 * while the page is open (invariant 1).
 */
export type Theme = "light" | "dark";

export const BANDS = ["morning", "day", "golden", "night"] as const;
export type Band = (typeof BANDS)[number];

/** Owner preferences live in localStorage only (FR-069). */
export const THEME_KEY = "dogwood-grove.theme";

const THEME_OF: Record<Band, Theme> = {
  morning: "light",
  day: "light",
  golden: "dark",
  night: "dark",
};

/** The band of an hour of the day, 0 to 23. */
export function bandAt(hour: number): Band {
  if (hour < 5 || hour >= 20) return "night";
  if (hour < 10) return "morning";
  return hour < 17 ? "day" : "golden";
}

export function showBand(root: Pick<HTMLElement, "setAttribute">, band: Band): void {
  root.setAttribute("data-band", band);
  root.setAttribute("data-theme", THEME_OF[band]);
}

/**
 * The band the page loads in: the stored Lighting preference pins it, `light`
 * to always day and `dark` to always night; otherwise the clock decides.
 */
export function loadedBand(storage: Pick<Storage, "getItem">, hour: number): Band {
  let stored: string | null = null;
  try {
    stored = storage.getItem(THEME_KEY);
  } catch {
    // Storage can be unavailable (private mode); follow the clock.
  }
  if (stored === "light") return "day";
  if (stored === "dark") return "night";
  return bandAt(hour);
}
