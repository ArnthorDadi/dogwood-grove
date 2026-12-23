import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import type { OwnerStore } from "../owner-store";
import { isPartnerPath } from "./band";
import { DevMenu } from "./DevMenu";
import "./dev-menu.css";

export { settled } from "./settled";

/**
 * Puts the developer menu in a React root of its own, beside the app's (D16).
 * `show` draws another store in the app; null hands it back to the real one.
 */
export function mountDevMenu(show: (store: OwnerStore | null) => void): void {
  if (isPartnerPath(window.location.pathname)) return;
  const host = document.createElement("div");
  document.body.append(host);
  createRoot(host).render(
    <StrictMode>
      <DevMenu show={show} />
    </StrictMode>,
  );
}
