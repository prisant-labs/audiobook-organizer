import { SCREENS, SCREEN_THEMES, screenAddress } from "./screens";

// The two pages the whole-screen specimens add to the gallery (screens.ts has
// the registry, the addresses and the driver).

/** An address that names no screen: say so, and list the ones that exist. */
export function InvalidScreen({ reason }: { reason: string }) {
  return (
    <div className="min-h-screen bg-bg px-8 py-6 font-sans text-ink" role="alert">
      <h1 className="font-serif text-2xl font-medium">No such screen specimen</h1>
      <p className="mt-2 text-sm text-danger">{reason}</p>
      <AddressList />
    </div>
  );
}

function AddressList() {
  return (
    <table className="mt-4 text-sm">
      <tbody>
        {SCREENS.map((def) => (
          <tr key={def.id}>
            <td className="py-1 pr-4 font-mono text-xs text-ink-2">{def.route}</td>
            {SCREEN_THEMES.map((theme) => (
              <td key={theme} className="py-1 pr-4">
                <a className="font-mono text-xs text-link underline" href={screenAddress(def.id, theme)}>
                  {screenAddress(def.id, theme)}
                </a>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// The index draws each 1024x768 frame at half size. Inline styles rather than
// Tailwind arbitrary values, so the arbitrary-value ratchet keeps measuring the
// app rather than gallery scaffolding (the same precedent as ScreenFrame).
const FRAME = { width: 1024, height: 768, scale: 0.5 };

/** Every screen in both themes, each in a 1024x768 iframe of its own. */
export function ScreenIndex() {
  return (
    <div className="min-h-screen bg-bg px-8 py-6 font-sans text-ink">
      <header className="mb-6 border-b border-border pb-4">
        <h1 className="font-serif text-2xl font-medium">Whole screens</h1>
        <p className="mt-2 max-w-3xl text-sm text-ink-2">
          Each screen of the app inside the real shell, on fixture data, at a 1024 by 768 window and
          drawn here at half size. Open one on its own for a full-size view; it fills the window it is
          opened in.
        </p>
        <AddressList />
      </header>
      {SCREENS.map((def) => (
        <section key={def.id} className="mb-8">
          <h2 className="font-mono text-xs font-semibold text-ink">
            {def.id} <span className="font-normal text-ink-3">({def.route}): {def.shows}</span>
          </h2>
          <div className="mt-2 flex flex-wrap gap-6">
            {SCREEN_THEMES.map((theme) => (
              <a
                key={theme}
                href={screenAddress(def.id, theme)}
                className="block overflow-hidden rounded border border-border"
                style={{ width: FRAME.width * FRAME.scale, height: FRAME.height * FRAME.scale }}
              >
                <iframe
                  title={`${def.id}, ${theme} theme`}
                  src={screenAddress(def.id, theme)}
                  tabIndex={-1}
                  style={{
                    width: FRAME.width,
                    height: FRAME.height,
                    border: 0,
                    transform: `scale(${FRAME.scale})`,
                    transformOrigin: "0 0",
                    pointerEvents: "none",
                  }}
                />
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
