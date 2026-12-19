// The fixture backend for the whole-screen specimens.
//
// WHERE IT CUTS IN. The generated `commands` object in src/lib/bindings.ts is
// the frontend's only door to the backend (the no-raw-invoke lint, FD-29,
// keeps it that way). This module replaces the functions on that object that
// the screens call, for the specimen page only. Everything above the door runs
// unchanged: lib/overview.ts, lib/plan.ts and the rest unwrap results exactly as
// they do in the app, the hooks keep their own loading and error logic, and the
// shell, routes and components are the real ones. That is what lets a redesign
// of any screen show up in a specimen without touching this file.
//
// WHY THE OBJECT RATHER THAN THE BRIDGE. Answering by command name at the
// bridge would work too, but the arguments arrive there as an untyped object.
// Here each answer is typed by the binding it replaces (`Partial<Commands>`), so
// `pnpm typecheck` fails in this file the moment a command's shape moves,
// which is the same guarantee fixtures.ts gives the component gallery.
//
// Every answer is wrapped in `activity.track`, so the driver can tell when the
// screen has stopped asking for data.
import { commands } from "@/lib/bindings";
import type { Activity } from "./bridge";
import type { ScreenTheme } from "./screens";
import * as scenario from "./screenScenario";

type Commands = typeof commands;

const ok = <T>(data: T) => ({ status: "ok" as const, data });

export interface ScreenBackendOptions {
  theme: ScreenTheme;
  /** First run is the one screen whose library folder is not chosen yet. */
  firstRun: boolean;
}

export function screenBackend({ theme, firstRun }: ScreenBackendOptions): Partial<Commands> {
  return {
    // -- the shell, on every screen --
    // The theme is pinned. useAppSettings migrates a stale `abo.theme` hint
    // into settings through settings_set, so echoing the request back would let
    // a previous visit's theme overwrite the one this address names.
    settingsGet: async () => ok(scenario.settingsFor(theme, firstRun ? null : undefined)),
    settingsSet: async (next) => ok({ ...next, theme }),
    classifyOverview: async () => ok(scenario.OVERVIEW),
    // No interrupted run: the recovery notice would otherwise replace every screen.
    startupInterruption: async () => null,
    // No cover art: the Library page shows its real fallback tiles, as it does
    // for any book without embedded art. Inventing images would show a state
    // this gallery cannot vouch for.
    coverGet: async () => ok(null),

    // -- Organize --
    planGenerate: async () => ok(scenario.PLAN_REVIEW),
    planGet: async () => ok(scenario.PLAN_REVIEW),
    planListOps: async () => ok(scenario.PLAN_OPS_PAGE),

    // -- Apply, reached from Organize's confirm --
    applyStart: async () => ok({ job_id: scenario.APPLY_JOB_ID }),
    jobStatus: async () => ok(scenario.APPLY_STATUS),

    // -- Duplicates --
    dupesReview: async () => ok(scenario.DUPLICATES_REVIEW),

    // -- History --
    historyList: async () => ok([...scenario.HISTORY]),

    // -- Settings --
    rulesetGetActive: async () => ok(scenario.ACTIVE_RULESET),
    rulesetPresetExamples: async (width) => scenario.presetExamples(width),
    planPreview: async () => ok({ scan_id: scenario.SCAN_ID, groups: [...scenario.PLAN_GROUPS] }),
  };
}

/**
 * Put the fixture answers on the real `commands` object and return a function
 * that puts the originals back (the tests install and remove it per screen).
 */
export function installScreenBackend(options: ScreenBackendOptions, activity: Activity): () => void {
  const answers = screenBackend(options);
  const target = commands as unknown as Record<string, unknown>;
  const originals = new Map<string, unknown>();
  for (const [name, answer] of Object.entries(answers) as [string, (...args: unknown[]) => Promise<unknown>][]) {
    originals.set(name, target[name]);
    target[name] = (...args: unknown[]) => activity.track(() => answer(...args));
  }
  return () => {
    for (const [name, original] of originals) target[name] = original;
  };
}
