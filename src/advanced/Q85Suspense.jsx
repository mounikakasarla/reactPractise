// Q85. Suspense-based loading
//
// Input:  <Suspense fallback={<Skeleton />}>
//           <ErrorBoundary key={id}>
//             <User id={id} />       // reads data with use(promise)
//           </ErrorBoundary>
//         </Suspense>
// Output: first load   -> skeleton, then the user
//         switch user  -> the OLD user stays, dimmed, until the new one is ready
//         request fails -> the error boundary shows Retry
//
// Key points:
// - Suspense handles "waiting", the error boundary handles "failed",
//   so the component contains only the success case
// - The promise must be CACHED. A new promise on every render would load forever.
// - useTransition keeps the old screen instead of flashing the skeleton.
//   It only works if the Suspense stays mounted, so the key is INSIDE it:
//   a new Suspense always shows its fallback.
// - Suspense does not work with fetch inside useEffect
// In production: useSuspenseQuery from TanStack Query manages the cache.
import { lazy, Suspense, use, useState, useTransition } from 'react';
import { ErrorBoundary } from './Q81ErrorBoundary.jsx';

const LazyBio = lazy(() => import('./Q85LazyBio.jsx'));

// Fake API: user 3 fails the first time
let user3Failed = false;
async function fetchUser(id) {
  await new Promise((resolve) => setTimeout(resolve, 800));
  if (id === 3 && !user3Failed) {
    user3Failed = true;
    throw new Error('Could not load user 3');
  }
  return { id, name: ['Sam', 'Ana', 'Raj'][id - 1] };
}

const cache = new Map();
function getUser(id) {
  if (!cache.has(id)) cache.set(id, fetchUser(id));
  return cache.get(id);
}

// No loading or error code here
function User({ id }) {
  const user = use(getUser(id));
  return <p>User: {user.name}</p>;
}

export default function Q85Suspense() {
  const [id, setId] = useState(1);
  const [showBio, setShowBio] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <main className="app mc">
      <h1>Suspense</h1>
      <div className="mc-row">
        {[1, 2, 3].map((n) => (
          <button key={n} onClick={() => startTransition(() => setId(n))}>
            User {n}
          </button>
        ))}
      </div>

      <section className="mc-card" aria-busy={isPending} style={{ opacity: isPending ? 0.5 : 1 }}>
        <Suspense fallback={<p>Loading user...</p>}>
          <ErrorBoundary
            key={id} // a different user starts with a clean boundary
            onReset={() => cache.delete(id)} // forget the failed promise, so Retry fetches again
            fallback={({ error, reset }) => (
              <p className="mc-error">
                {error.message} <button onClick={reset}>Retry</button>
              </p>
            )}
          >
            <User id={id} />
          </ErrorBoundary>
        </Suspense>
      </section>

      <div className="mc-row">
        <button onClick={() => setShowBio(true)}>Show bio</button>
      </div>
      {showBio && (
        <Suspense fallback={<p>Loading code...</p>}>
          <LazyBio />
        </Suspense>
      )}
    </main>
  );
}
