import { StrictMode, createElement } from "react";
import type { Root } from "react-dom/client";
import { AppRoot } from "@/AppRoot";
import { ROUTES, type RouteId } from "@/routes";
import { STRINGS } from "@/lib/strings";
import type { Theme } from "@/lib/theme";
import { installBridge, type Bridge } from "./bridge";
import { installScreenBackend } from "./screenBackend";
import { APPLY_EVENTS } from "./screenScenario";

// Whole-screen specimens: every screen of the app, inside the real app shell, on
// fixture data, one screen per address.
//
//   /gallery.html?screen=organize&theme=evening   one screen, filling the window
//   /gallery.html?screens                          all of them, in 1024x768 frames
//
// WHY THE REAL AppRoot. The specimen mounts the app's own root component, so the
// titlebar, sidebar, screen container, routes and hooks are the ones the app
// ships. A copy of the shell assembled here would be a drawing of the app, and
// it would stop matching the moment someone changed the shell. Only the backend
// is fake (screenBackend.ts).
//
// WHY CLICKS. The current screen and the running job are private state inside
// AppShell, with no prop to set them, and the screens must not change for the
// gallery's sake. So the driver below reaches each screen the way a person
// does: it clicks the sidebar item, and for Apply it confirms the plan on
// Organize. It runs once, outside React, so StrictMode's double effects cannot
// run it twice.
//
// WHY THE WINDOW AND NOT A FRAME. Organize switches to two columns at Tailwind's
// `lg` breakpoint, a media query on the VIEWPORT. A 1024x768 box inside a wider
// browser window would get the wrong layout, so a specimen always fills its own
// viewport: a capture script sets the viewport to 1024x768, and the `?screens`
// index uses 1024x768 iframes, which are viewports of their own.
//
// WHEN IT IS READY. The driver sets `data-specimen-ready="true"` on <html> once
// the screen has stopped asking for data, the scripted clicks are done and the
// fonts have loaded. Settings re-plans its preview 400 ms after loading, so a
// capture taken at the page's `load` event would photograph a loading state;
// wait for the attribute instead. A failure sets `data-specimen-error`.

export type ScreenTheme = Theme;

export type ScreenId = "first-run" | "library" | "organize" | "apply" | "duplicates" | "history" | "settings";

export interface ScreenDef {
  id: ScreenId;
  /** The screen's file under src/routes. */
  route: string;
  /** What the specimen shows, in one line. */
  shows: string;
}

/** The seven screens, one per file in src/routes, in the order a person meets them. */
export const SCREENS: readonly ScreenDef[] = [
  { id: "first-run", route: "FirstRun.tsx", shows: "choosing the library folder; the titlebar only, as the app draws it before a folder is chosen" },
  { id: "library", route: "Library.tsx", shows: "the home page of a scanned library of 1,022 books" },
  { id: "organize", route: "Review.tsx", shows: "the plan, reached from the sidebar's Organize item" },
  { id: "apply", route: "Apply.tsx", shows: "a practice run part way through, reached by confirming the plan" },
  { id: "duplicates", route: "Duplicates.tsx", shows: "six books found in more than one place" },
  { id: "history", route: "History.tsx", shows: "six past runs, one of each kind" },
  { id: "settings", route: "Settings.tsx", shows: "folders, appearance and the naming rules, with live counts" },
];

export const SCREEN_THEMES: readonly ScreenTheme[] = ["day", "evening"];

export function screenAddress(id: ScreenId, theme: ScreenTheme): string {
  return `?screen=${id}&theme=${theme}`;
}

export type ScreenAddress =
  | { kind: "screen"; screen: ScreenId; theme: ScreenTheme }
  | { kind: "index" }
  | { kind: "invalid"; reason: string }
  | { kind: "none" };

/** Read `?screen=` / `?screens` from a query string. */
export function parseScreenAddress(search: string): ScreenAddress {
  const params = new URLSearchParams(search);
  if (params.has("screens")) return { kind: "index" };
  const screen = params.get("screen");
  if (screen === null) return { kind: "none" };
  const def = SCREENS.find((s) => s.id === screen);
  if (!def) return { kind: "invalid", reason: `There is no screen called "${screen}".` };
  const theme = params.get("theme") ?? "day";
  if (theme !== "day" && theme !== "evening") {
    return { kind: "invalid", reason: `There is no theme called "${theme}". Use day or evening.` };
  }
  return { kind: "screen", screen: def.id, theme };
}

// -- driving the app to a screen ---------------------------------------------

export interface DriveOptions {
  /** How long the page must be idle before it counts as settled. Must exceed
   *  the Settings preview's 400 ms debounce. */
  quietMs?: number;
  /** Give up on any single wait after this long. */
  timeoutMs?: number;
}

const NAV_SELECTOR = 'button, a, [role="button"], [role="link"], [role="tab"]';

function textOf(el: Element): string {
  return (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** The navigation control for a route: inside the nav landmark when there is one. */
function findNavItem(route: RouteId): HTMLElement | null {
  const label = ROUTES.find((r) => r.id === route)!.label;
  const scopes = [document.querySelector("nav"), document].filter(Boolean) as ParentNode[];
  for (const scope of scopes) {
    const match = [...scope.querySelectorAll<HTMLElement>(NAV_SELECTOR)].find((el) => {
      const text = textOf(el);
      // The sidebar puts a count badge after some labels ("Duplicates6").
      return text === label || (text.startsWith(label) && /^[\s\d]*$/.test(text.slice(label.length)));
    });
    if (match) return match;
  }
  return null;
}

function findButton(text: string): HTMLButtonElement | null {
  return [...document.querySelectorAll("button")].find((el) => textOf(el) === text) ?? null;
}

async function until<T>(probe: () => T | null | false | undefined, what: string, timeoutMs: number): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const found = probe();
    if (found) return found;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}

async function settle(bridge: Bridge, quietMs: number, timeoutMs: number): Promise<void> {
  await until(() => bridge.activity.isQuiet(quietMs), "the screen to stop loading", timeoutMs + quietMs);
}

async function goTo(route: RouteId, timeoutMs: number): Promise<void> {
  const item = await until(() => findNavItem(route), `the ${route} navigation item`, timeoutMs);
  item.click();
  await until(() => findNavItem(route)?.getAttribute("aria-current") === "page", `${route} to become current`, timeoutMs);
}

/** Walk the mounted app from its first screen to `screen`. */
export async function driveToScreen(screen: ScreenId, bridge: Bridge, options: DriveOptions = {}): Promise<void> {
  const quietMs = options.quietMs ?? 800;
  const timeoutMs = options.timeoutMs ?? 10_000;

  // Settings load first, then the shell (or first run) decides what to draw.
  await settle(bridge, quietMs, timeoutMs);

  switch (screen) {
    case "first-run":
    case "library":
      break;
    case "organize":
    case "duplicates":
    case "history":
    case "settings":
      await goTo(screen, timeoutMs);
      break;
    case "apply": {
      // The only way into Apply is the one a person takes: confirm the plan.
      await goTo("organize", timeoutMs);
      const organize = await until(
        () => {
          const button = findButton(STRINGS.review.organizeNow);
          return button && !button.disabled ? button : null;
        },
        `the "${STRINGS.review.organizeNow}" button`,
        timeoutMs,
      );
      organize.click();
      const goAhead = await until(() => findButton(STRINGS.review.confirmGoAhead), `"${STRINGS.review.confirmGoAhead}"`, timeoutMs);
      goAhead.click();
      await until(() => document.querySelector('[role="log"]'), "the run's activity feed", timeoutMs);
      // Let StrictMode's listen, unlisten and listen again finish, so each event
      // reaches exactly one handler.
      await settle(bridge, Math.min(quietMs, 300), timeoutMs);
      if (bridge.listenerCount("apply:op-executed") === 0) {
        throw new Error("the Apply screen registered no listener for its feed");
      }
      for (const payload of APPLY_EVENTS) bridge.emit("apply:op-executed", payload);
      break;
    }
  }

  await settle(bridge, quietMs, timeoutMs);
  await document.fonts?.ready;
}

// -- mounting a specimen -------------------------------------------------------

/** The hint key useAppSettings writes and later reads back as a legacy theme. */
const THEME_HINT_KEY = "abo.theme";

/**
 * Mount one screen specimen into `root` and drive it to its screen. Marks <html>
 * ready (or failed) when done.
 */
export async function bootScreenSpecimen(root: Root, screen: ScreenId, theme: ScreenTheme): Promise<void> {
  const html = document.documentElement;
  html.dataset.specimenScreen = screen;
  html.dataset.specimenTheme = theme;

  // A previous specimen's hint would be "migrated" over this address's theme
  // (see screenBackend.ts). Clear it, then paint the right theme before React
  // mounts, as index.html's inline script does for the app.
  try {
    window.localStorage.removeItem(THEME_HINT_KEY);
  } catch {
    // Storage can be unavailable; the pinned settings_set answer still holds.
  }
  html.dataset.theme = theme;

  const bridge = installBridge("screens");
  installScreenBackend({ theme, firstRun: screen === "first-run" }, bridge.activity);

  root.render(createElement(StrictMode, null, createElement(AppRoot)));

  try {
    await driveToScreen(screen, bridge);
    if (bridge.unhandled.length > 0) {
      throw new Error(`unanswered commands: ${bridge.unhandled.join(", ")}`);
    }
    html.dataset.specimenReady = "true";
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    html.dataset.specimenError = message;
    console.error(`[gallery] the ${screen} specimen did not finish: ${message}`);
  }
}
