// Q91. Micro-frontend integration
//
// Input:  <RemoteApp url="https://cart.team.com/cart-widget.js" user="Sam" onAdd={...} />
// Output: the host downloads the other team's app while running and mounts it
//         the remote calls onAdd('Mouse') -> the host updates its count
//         the remote is down -> an error in that box only; the host still works
//
// Key points:
// - Agree on a small contract: mount(element, props) -> { update, unmount }.
//   Then each team can use any framework and deploy on its own.
// - Plan for failure: loading state, error state, and unmount cleanup
// - Keep styles apart (Shadow DOM or CSS modules) and share little:
//   props down, callbacks or events up, no shared global store
// - Only load URLs you trust: the remote runs with full access to the page
//
// Module Federation does the loading and shares one copy of React:
//   host:   remotes: { cart: 'cart@https://cart.team.com/remoteEntry.js' },
//           shared: { react: { singleton: true }, 'react-dom': { singleton: true } }
//   usage:  const Cart = lazy(() => import('cart/Widget'));
//
// When to use it: several teams that must release separately.
// For one team it adds cost without much benefit.
import { useEffect, useRef, useState } from 'react';

function RemoteApp({ url, user, onAdd }) {
  const elementRef = useRef(null);
  const appRef = useRef(null);
  const latestProps = useRef(null);
  const [status, setStatus] = useState('loading');

  // Pass new props to the remote without mounting it again
  useEffect(() => {
    latestProps.current = { user, onAdd };
    appRef.current?.update(latestProps.current);
  }, [user, onAdd]);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    import(/* @vite-ignore */ url)
      .then((remote) => {
        if (cancelled) return; // unmounted while downloading
        appRef.current = remote.mount(elementRef.current, latestProps.current);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      appRef.current?.unmount();
      appRef.current = null;
    };
  }, [url]);

  return (
    <>
      {status === 'loading' && <p>Loading cart...</p>}
      {status === 'error' && <p className="mc-error">Cart is not available right now</p>}
      <div ref={elementRef} /> {/* React leaves this div's content to the remote */}
    </>
  );
}

// In real life this is another domain, e.g. https://cart.team.com
const REMOTE_URL = new URL('/remotes/cart-widget.js', window.location.origin).href;
const BROKEN_URL = new URL('/remotes/missing.js', window.location.origin).href;

export default function Q91MicroFrontend() {
  const [user, setUser] = useState('Sam');
  const [items, setItems] = useState([]);
  const [isDown, setIsDown] = useState(false);

  return (
    <main className="app mc">
      <h1>Micro-frontend host</h1>
      <p>Items in the host: {items.length}</p>
      <div className="mc-row">
        <button onClick={() => setUser(user === 'Sam' ? 'Ana' : 'Sam')}>Change user</button>
        <button onClick={() => setIsDown(!isDown)}>
          {isDown ? 'Restore remote' : 'Break remote'}
        </button>
      </div>
      <section className="mc-card" aria-label="Remote">
        <RemoteApp
          url={isDown ? BROKEN_URL : REMOTE_URL}
          user={user}
          onAdd={(item) => setItems((list) => [...list, item])}
        />
      </section>
    </main>
  );
}
