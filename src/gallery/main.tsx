import React from "react";
import ReactDOM from "react-dom/client";
import { Gallery } from "./Gallery";
import { installBridge } from "./bridge";
import { bootScreenSpecimen, parseScreenAddress } from "./screens";
import { InvalidScreen, ScreenIndex } from "./ScreenPages";
import type { Theme } from "@/lib/theme";
import "../styles/tokens.css";

// Entry point for the dev-only component gallery (gallery.html).
//
// One document serves several roles, decided by the query string:
//
//   /gallery.html                       the chrome: a header plus two iframes, one per theme
//   /gallery.html?theme=day             one themed pane of components, no chrome, which is
//   /gallery.html?theme=evening         what the iframes load and what Playwright screenshots
//   /gallery.html?screen=<id>&theme=<t> one whole screen inside the real app shell (screens.ts)
//   /gallery.html?screens               every whole screen, in 1024x768 frames
//
// Splitting these would mean more entry points and more copies of this
// bootstrap; the parameters keep it to one file and give Playwright clean
// single-purpose URLs for free.
//
// This is never bundled. vite.config.ts declares no `build.rollupOptions.input`,
// so Vite builds `index.html` alone and gallery.html exists only under
// `pnpm dev`. Do not add it to the build input.

const rootElement = document.getElementById("root") as HTMLElement;
const address = parseScreenAddress(window.location.search);

if (address.kind === "screen") {
  // The screen specimens install their own bridge and fixture backend, and
  // mount the app's own root (bootScreenSpecimen).
  void bootScreenSpecimen(ReactDOM.createRoot(rootElement), address.screen, address.theme);
} else {
  // The components and the index answer every command with null (bridge.ts).
  // The index only hosts iframes, each of which installs its own bridge.
  installBridge("components");

  const requested = new URLSearchParams(window.location.search).get("theme");
  const paneTheme: Theme | null =
    address.kind === "none" && (requested === "day" || requested === "evening") ? requested : null;

  // A pane paints its requested theme. The chrome has no theme of its own to
  // express, so it takes Day, matching the app's default (FD-09, AC-2).
  document.documentElement.dataset.theme = paneTheme ?? "day";
  // A capture script waits on data-specimen-ready; a bad address must not leave
  // it waiting for a screen that will never come.
  if (address.kind === "invalid") document.documentElement.dataset.specimenError = address.reason;

  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      {address.kind === "index" ? (
        <ScreenIndex />
      ) : address.kind === "invalid" ? (
        <InvalidScreen reason={address.reason} />
      ) : (
        <Gallery paneTheme={paneTheme} />
      )}
    </React.StrictMode>,
  );
}
