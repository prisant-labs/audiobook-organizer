// A stand-in for the Tauri IPC bridge, which does not exist in a plain browser.
//
// Tauri injects `window.__TAURI_INTERNALS__` into its webview. Every typed
// binding (`commands.*`), every event listener (`events.*.listen`) and the
// dialog plugin reach the backend through it. The gallery runs under `pnpm dev`
// in an ordinary browser tab, so it installs this instead.
//
// Two callers, two postures:
//
//  - The component gallery answers every command with `null`, which the bindings
//    map to "no data": for `cover_get` that is precisely the no-cover case, so
//    BookSlot renders its real fallback-tile path rather than a fake. Each call
//    is logged at info level so a component quietly depending on real data is
//    visible rather than silent.
//
//  - The whole-screen specimens answer their commands with fixtures one level up
//    (screenBackend.ts replaces the typed `commands` functions, so nothing they
//    cover reaches this bridge at all). Anything that DOES reach it there is a
//    command the specimen forgot, which `typedError` would otherwise turn into
//    `{ status: "ok", data: null }` and a crash several frames later. So the
//    screen bridge logs it as an error and records it, and the tests fail on it.
//
// Events are real in both: `listen` registers its handler through
// `transformCallback` and `plugin:event|listen`, exactly as
// `@tauri-apps/api/event` does, and `emit` calls the handlers that are still
// registered. Unlisten goes through BOTH halves the library uses
// (`unregisterListener` and `plugin:event|unlisten`), because React StrictMode
// mounts every listener twice and tears the first one down: a registry that
// ignored teardown would deliver each event twice.

declare global {
  interface Window {
    __TAURI_INTERNALS__?: {
      invoke: (command: string, args?: unknown) => Promise<unknown>;
      transformCallback: (callback?: (response: unknown) => void, once?: boolean) => number;
    };
    // `__TAURI_EVENT_PLUGIN_INTERNALS__` needs no declaration here: the Tauri
    // event plugin's own types already declare it on Window.
  }
}

/** In-flight work the screen driver waits on before it calls a screen ready. */
export class Activity {
  private inFlight = 0;
  private last = Date.now();

  /** Wrap an async call so the driver can see it start and finish. */
  async track<T>(work: () => Promise<T>): Promise<T> {
    this.inFlight += 1;
    this.last = Date.now();
    try {
      return await work();
    } finally {
      this.inFlight -= 1;
      this.last = Date.now();
    }
  }

  /** Something happened that is not a call, such as a listener registering. */
  touch(): void {
    this.last = Date.now();
  }

  /** True when nothing is running and nothing has happened for `quietMs`. */
  isQuiet(quietMs: number): boolean {
    return this.inFlight === 0 && Date.now() - this.last >= quietMs;
  }
}

export interface Bridge {
  activity: Activity;
  /** Commands that reached the bridge and had no answer. Empty in a good screen. */
  unhandled: string[];
  /** Call every handler currently registered for `event`. */
  emit: (event: string, payload: unknown) => void;
  /** How many handlers are registered for `event` right now. */
  listenerCount: (event: string) => number;
  /** Put back whatever was on `window` before. */
  uninstall: () => void;
}

export type BridgeMode = "components" | "screens";

export function installBridge(mode: BridgeMode): Bridge {
  const activity = new Activity();
  const unhandled: string[] = [];
  const callbacks = new Map<number, (response: unknown) => void>();
  // event name -> (event id -> callback id)
  const listeners = new Map<string, Map<number, number>>();
  let nextId = 0;

  const previousInternals = window.__TAURI_INTERNALS__;
  const previousEventInternals = window.__TAURI_EVENT_PLUGIN_INTERNALS__;

  function unregister(event: string, eventId: number) {
    const forEvent = listeners.get(event);
    const callbackId = forEvent?.get(eventId);
    if (callbackId !== undefined) callbacks.delete(callbackId);
    forEvent?.delete(eventId);
    activity.touch();
  }

  async function invoke(command: string, args?: unknown): Promise<unknown> {
    if (command === "plugin:event|listen") {
      const { event, handler } = args as { event: string; handler: number };
      nextId += 1;
      const forEvent = listeners.get(event) ?? new Map<number, number>();
      forEvent.set(nextId, handler);
      listeners.set(event, forEvent);
      activity.touch();
      return nextId;
    }
    if (command === "plugin:event|unlisten") {
      const { event, eventId } = args as { event: string; eventId: number };
      unregister(event, eventId);
      return null;
    }
    if (mode === "components") {
      console.info(`[gallery] IPC stub answered "${command}" with null`);
      return null;
    }
    // A cancelled folder picker is the honest answer in a browser, and the
    // caption buttons have no window to act on. Neither is reached on load.
    if (command.startsWith("plugin:dialog|") || command.startsWith("plugin:window|")) {
      return null;
    }
    unhandled.push(command);
    console.error(`[gallery] no fixture answers "${command}"; add one to screenBackend.ts`);
    return null;
  }

  window.__TAURI_INTERNALS__ = {
    invoke: (command, args) => activity.track(() => invoke(command, args)),
    transformCallback: (callback) => {
      nextId += 1;
      if (callback) callbacks.set(nextId, callback);
      return nextId;
    },
  };
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = {
    unregisterListener: (event: string, eventId: number) => unregister(event, eventId),
  };

  return {
    activity,
    unhandled,
    emit(event, payload) {
      const forEvent = listeners.get(event);
      if (!forEvent) return;
      for (const [eventId, callbackId] of forEvent) {
        callbacks.get(callbackId)?.({ event, id: eventId, payload });
      }
      activity.touch();
    },
    listenerCount: (event) => listeners.get(event)?.size ?? 0,
    uninstall() {
      window.__TAURI_INTERNALS__ = previousInternals;
      window.__TAURI_EVENT_PLUGIN_INTERNALS__ = previousEventInternals!;
    },
  };
}
