export type Theme = "light" | "dark";

/** Owner preferences live in localStorage only (FR-069). */
export const THEME_KEY = "dogwood-grove.theme";

/**
 * Dark is the default: write `data-theme="dark"` on <html> unless the stored
 * preference says light. The token file's bare :root holds the light values and
 * [data-theme="dark"] overrides them, so the attribute is always written.
 */
export function applyStoredTheme(
  root: Pick<HTMLElement, "setAttribute">,
  storage: Pick<Storage, "getItem">,
): Theme {
  let stored: string | null = null;
  try {
    stored = storage.getItem(THEME_KEY);
  } catch {
    // Storage can be unavailable (private mode); fall through to the default.
  }
  const theme: Theme = stored === "light" ? "light" : "dark";
  root.setAttribute("data-theme", theme);
  return theme;
}
