import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { isPartnerPath } from "./band";
import { DevMenu } from "./DevMenu";
import "./dev-menu.css";

/** Puts the developer menu in a React root of its own, beside the app's (D16). */
export function mountDevMenu(): void {
  if (isPartnerPath(window.location.pathname)) return;
  const host = document.createElement("div");
  document.body.append(host);
  createRoot(host).render(
    <StrictMode>
      <DevMenu />
    </StrictMode>,
  );
}
