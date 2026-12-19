import { StrictMode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { AppRoot } from "@/AppRoot";
import { navCountsFrom } from "@/hooks/useNavCounts";
import { STRINGS } from "@/lib/strings";
import { installBridge, type Bridge } from "../bridge";
import { installScreenBackend } from "../screenBackend";
import {
  SCREENS,
  SCREEN_THEMES,
  driveToScreen,
  parseScreenAddress,
  screenAddress,
  type ScreenId,
  type ScreenTheme,
} from "../screens";
import * as sc from "../screenScenario";

// The whole-screen specimens (`gallery.html?screen=<id>&theme=<t>`).
//
// Three things are pinned here. The scenario agrees with itself, because a
// count that disagrees with what is listed under it is this project's
// recurring defect. Every route has a specimen, so a new screen cannot ship
// without one. And every address reaches its populated screen through the same
// driver the browser runs, with no command left unanswered.
//
// What jsdom cannot check: layout and colour (`css: false` in vitest.config.ts).
// The specimens were also opened in Chromium at 1024x768 and read by eye; that
// is the check for how they look.

const card = (slug: string) => sc.PLAN_GROUPS.find((g) => g.group === slug)!;

describe("the screen scenario agrees with itself", () => {
  it("counts the same duplicate groups everywhere a screen shows them", () => {
    const groups = sc.DUPLICATES_REVIEW.groups.length;
    expect(sc.DUPLICATES_REVIEW.group_count).toBe(groups);
    // The sidebar badge reads the overview's metrics, not the Duplicates screen.
    expect(navCountsFrom(sc.OVERVIEW).duplicateGroups).toBe(groups);
    expect(sc.OVERVIEW.good_news.duplicate_groups).toBe(groups);
    expect(card("copies").op_count).toBe(groups);
  });

  it("states the same duplicate bytes on Library, Organize and Duplicates", () => {
    const bytes = sc.DUPLICATES_REVIEW.candidate_bytes_estimate;
    expect(sc.DUPLICATES_REVIEW.groups.reduce((n, g) => n + g.candidate_bytes_estimate, 0)).toBe(bytes);
    expect(sc.OVERVIEW.good_news.duplicate_bytes).toBe(bytes);
    expect(card("copies").byte_size).toBe(bytes);
  });

  it("gives each card exactly the changes listed under it", () => {
    for (const group of sc.PLAN_GROUPS.filter((g) => g.group !== "copies")) {
      const changes = sc.PLAN_OPS.filter(
        (op) => op.group === group.group && op.kind !== "no-op" && op.kind !== "mkdir",
      );
      expect(group.op_count, group.group).toBe(changes.length);
      // The number in the headline is the card's own count.
      expect(group.headline, group.group).toContain(String(group.op_count));
    }
    expect(new Set(sc.PLAN_OPS.map((op) => op.id)).size).toBe(sc.PLAN_OPS.length);
    expect(sc.PLAN_OPS_PAGE.total).toBe(sc.PLAN_OPS.length);
  });

  it("holds the duplicates card the way the engine always does", () => {
    expect(card("copies")).toMatchObject({ status: "checking", actionable_count: 0 });
  });

  it("agrees with the Library page on empty folders and books needing work", () => {
    expect(sc.OVERVIEW.good_news.empty_folders).toBe(card("empty-folders").op_count);
    expect(sc.OVERVIEW.good_news.already_tidy_books + sc.OVERVIEW.needs_tidy_books).toBe(
      sc.OVERVIEW.total_books,
    );
    expect(sc.OVERVIEW.good_news.series_shelved).toBe(sc.OVERVIEW.series.length);
  });

  it("runs the plan Organize totals, part way through", () => {
    expect(sc.APPLY_STATUS.total).toBe(sc.PLAN_CHANGE_TOTAL);
    expect(sc.APPLY_EVENTS.every((e) => e.total === sc.PLAN_CHANGE_TOTAL)).toBe(true);
    expect(sc.APPLY_STATUS.done_count).toBe(sc.APPLY_EVENTS.length);
    expect(sc.APPLY_EVENTS.length).toBeLessThan(sc.PLAN_CHANGE_TOTAL);
    const runnable = new Set(sc.PLAN_OPS.filter((op) => op.kind !== "no-op").map((op) => op.id));
    expect(sc.APPLY_EVENTS.every((e) => runnable.has(e.op_id))).toBe(true);
    // A label is a name, never a path (the backend's guarantee).
    expect(sc.APPLY_EVENTS.some((e) => e.label.includes("\\"))).toBe(false);
    // The engine cuts a label at its last dot, folders included. The fixture
    // names avoid dots so no line reads cut short; this keeps it that way.
    for (const event of sc.APPLY_EVENTS) {
      const op = sc.PLAN_OPS.find((o) => o.id === event.op_id)!;
      const name = op.source_path.split("\\").pop()!.replace(/\.m4b$/, "");
      expect(event.label).toBe(name);
    }
  });

  it("previews the same groups the plan shows", () => {
    expect([...sc.PLAN_GROUPS]).toEqual(sc.PLAN_REVIEW.groups);
  });

  it("lists past runs newest first, older than the run Apply starts", () => {
    const ids = sc.HISTORY.map((h) => h.jobId);
    expect([...ids].sort((a, b) => b - a)).toEqual(ids);
    expect(Math.max(...ids)).toBeLessThan(sc.APPLY_JOB_ID);
  });
});

describe("screen addresses", () => {
  it("has one specimen for every screen in src/routes", () => {
    const routeFiles = Object.keys(import.meta.glob("../../routes/*.tsx"))
      .map((path) => path.split("/").pop()!)
      .sort();
    expect(SCREENS.map((s) => s.route).sort()).toEqual(routeFiles);
  });

  it("reads a screen and a theme", () => {
    expect(parseScreenAddress(screenAddress("organize", "evening"))).toEqual({
      kind: "screen",
      screen: "organize",
      theme: "evening",
    });
    expect(parseScreenAddress("?screen=history")).toEqual({ kind: "screen", screen: "history", theme: "day" });
    expect(parseScreenAddress("?screens")).toEqual({ kind: "index" });
    expect(parseScreenAddress("?theme=day")).toEqual({ kind: "none" });
  });

  it("refuses a screen or theme that does not exist, rather than showing another", () => {
    expect(parseScreenAddress("?screen=review").kind).toBe("invalid");
    expect(parseScreenAddress("?screen=library&theme=dark").kind).toBe("invalid");
  });
});

// -- every address, through the browser's own driver --------------------------

/** Proof the screen arrived populated: the content only fixture data produces. */
function expectPopulated(id: ScreenId) {
  switch (id) {
    case "first-run":
      expect(screen.getByText(STRINGS.firstRun.heading)).toBeInTheDocument();
      expect(screen.queryByRole("navigation")).toBeNull();
      return;
    case "library":
      expect(screen.getByText(STRINGS.library.heading)).toBeInTheDocument();
      for (const book of sc.OVERVIEW.worth_a_look) {
        expect(screen.getAllByText(book.title).length).toBeGreaterThan(0);
      }
      return;
    case "organize":
      for (const group of sc.PLAN_GROUPS) {
        expect(screen.getAllByText(group.headline).length).toBeGreaterThan(0);
      }
      expect(screen.getByText(String(sc.PLAN_CHANGE_TOTAL))).toBeInTheDocument();
      return;
    case "apply": {
      expect(screen.getByText(STRINGS.apply.progressLine(sc.APPLY_STATUS.done_count, sc.APPLY_STATUS.total))).toBeInTheDocument();
      // Exactly one line per event: StrictMode's second listener must not double the feed.
      expect(within(screen.getByRole("log")).getAllByRole("listitem")).toHaveLength(sc.APPLY_EVENTS.length);
      return;
    }
    case "duplicates":
      for (const group of sc.DUPLICATE_GROUPS) {
        expect(screen.getAllByText(group.book).length).toBeGreaterThan(0);
      }
      return;
    case "history":
      expect(screen.getAllByText(/^(Practice run|Real run)$/)).toHaveLength(sc.HISTORY.length);
      return;
    case "settings":
      expect(screen.getByText("E:\\Books - Audio")).toBeInTheDocument();
      expect(screen.queryByText(STRINGS.rulesetEditor.liveCountsNoScan)).toBeNull();
      expect(screen.queryByText(STRINGS.rulesetEditor.liveCountsLoading)).toBeNull();
      // The live counts arrived: one row per group, by its label.
      for (const group of sc.PLAN_GROUPS) {
        expect(screen.getAllByText(group.label).length).toBeGreaterThan(0);
      }
      return;
  }
}

describe("every screen specimen reaches its populated screen", () => {
  let bridge: Bridge | null = null;
  let removeBackend: (() => void) | null = null;
  const actEnvironment = (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;

  // The driver clicks and waits the way a browser session does, outside act();
  // telling React this is not an act() environment keeps its warnings out of
  // the output, as in the real page.
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;
  });
  afterAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = actEnvironment;
  });
  afterEach(async () => {
    // Unmount BEFORE taking the bridge away: the screens' listener cleanups
    // call back into it, some of them a promise later. (Vitest runs this hook
    // before setup.ts's own cleanup, so it cannot be left to that.)
    cleanup();
    await new Promise((resolve) => setTimeout(resolve, 0));
    removeBackend?.();
    bridge?.uninstall();
    removeBackend = null;
    bridge = null;
    window.localStorage.clear();
  });

  const cases = SCREEN_THEMES.flatMap((theme) => SCREENS.map((s) => [s.id, theme] as [ScreenId, ScreenTheme]));

  it.each(cases)("%s, %s", async (id, theme) => {
    // A hint left by the OTHER theme's specimen, which useAppSettings would
    // migrate over this address's theme if nothing stopped it.
    window.localStorage.setItem("abo.theme", theme === "day" ? "evening" : "day");

    bridge = installBridge("screens");
    removeBackend = installScreenBackend({ theme, firstRun: id === "first-run" }, bridge.activity);
    render(
      <StrictMode>
        <AppRoot />
      </StrictMode>,
    );

    // Longer than the Settings preview's 400 ms debounce, with room for a slow CI runner.
    await driveToScreen(id, bridge, { quietMs: 650, timeoutMs: 8000 });

    expect(bridge.unhandled).toEqual([]);
    expect(document.documentElement.dataset.theme).toBe(theme);
    expect(screen.queryByText(STRINGS.states.booting)).toBeNull();
    if (id !== "first-run") {
      const current = screen.getByRole("navigation").querySelector('[aria-current="page"]');
      // Apply has no nav item of its own; it is reached from Organize.
      const expected = id === "apply" ? "organize" : id;
      expect(current?.textContent?.toLowerCase()).toContain(expected);
    }
    expectPopulated(id);
  }, 20_000);
});
