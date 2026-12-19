// Q95. SSR-compatible component without hydration mismatches
//
// Input:  renderToString(<Good />) on the server, hydrateRoot(...) in the browser
// Output: Bad  -> "Hydration failed": server and browser rendered different text
//         Good -> 0 errors; the browser-only values appear right after hydration
//
// Rule: the FIRST browser render must give exactly the same HTML as the server.
//
// What breaks it                      How to fix it
// Date.now(), Math.random()           show it after hydration (useHydrated)
// localStorage, window.innerWidth     useSyncExternalStore with a server value
// typeof window !== 'undefined' ? ..  the same: it renders two different things
// random ids                          useId
// toLocaleString()                    set the locale and time zone yourself
//
// Other points:
// - useEffect doesn't run on the server, so browser APIs are safe inside it
// - suppressHydrationWarning only hides the warning, for one element's text.
//   Fine for a timestamp, not for real differences.
// - To avoid a theme flash: use a cookie the server can read,
//   or a small inline script that sets the theme before React starts
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

const noSubscribe = () => () => {};

// false on the server and during hydration, then true
function useHydrated() {
  return useSyncExternalStore(
    noSubscribe,
    () => true, // browser
    () => false // server, and the first browser render
  );
}

function useSavedTheme() {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('storage', onChange);
      return () => window.removeEventListener('storage', onChange);
    },
    () => localStorage.getItem('q95-theme') ?? 'light',
    () => 'light' // the server can't read localStorage
  );
}

// Wrong: a different value each time it renders
function Bad() {
  return <p>Rendered at {performance.now()}</p>;
}

function Good() {
  const id = useId(); // the same id on the server and in the browser
  const isHydrated = useHydrated();
  const theme = useSavedTheme();
  return (
    <div>
      <label htmlFor={id}>Name</label> <input id={id} />
      <p>Time: {isHydrated ? new Date().toLocaleTimeString() : '--:--'}</p>
      <p>Theme: {theme}</p>
    </div>
  );
}

// --- Demo: does both steps in the browser, so no server is needed ----------------
export default function Q95SsrSafe() {
  const containerRef = useRef(null);
  const rootRef = useRef(null);
  const [result, setResult] = useState(null);

  // Wait until React is done with this render before unmounting the inner root
  useEffect(() => () => void setTimeout(() => rootRef.current?.unmount()), []);

  const run = (Component) => {
    rootRef.current?.unmount();
    localStorage.setItem('q95-theme', 'dark'); // a value the "server" doesn't know

    // 1. Server: component -> HTML
    const html = renderToString(<Component />);
    containerRef.current.innerHTML = html;

    // 2. Browser: React takes over the existing HTML
    setResult({ html, errors: [] });
    rootRef.current = hydrateRoot(containerRef.current, <Component />, {
      onRecoverableError: (error) =>
        setResult((r) => ({ ...r, errors: [...r.errors, error.message.split('\n')[0]] })),
    });
  };

  return (
    <main className="app mc">
      <h1>SSR-safe component</h1>
      <div className="mc-row">
        <button onClick={() => run(Bad)}>Hydrate Bad</button>
        <button onClick={() => run(Good)}>Hydrate Good</button>
      </div>
      <section ref={containerRef} className="mc-card" aria-label="Hydrated component" />
      {result && (
        <>
          <p>Server HTML:</p>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{result.html}</pre>
          <p>Hydration errors: {result.errors.length}</p>
          {result.errors.map((message, i) => (
            <p key={i} className="mc-error">
              {message}
            </p>
          ))}
        </>
      )}
    </main>
  );
}
