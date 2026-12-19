// Q54. Dashboard with multiple API calls
//
// Input:  4 widgets, each with its own API (the Sales URL is broken on purpose)
// Output: each widget shows its data as soon as it arrives
//         Sales shows an error and Retry; the other three still work
//
// Key points:
// - Requests run in parallel: awaiting them one by one would add up the times
// - Each widget has its own loading and error, so one failure doesn't break the page
// - To wait for everything at once, use Promise.allSettled.
//   Promise.all would lose every result if one request failed.
// Follow-up: TanStack Query adds caching, retries and background refresh.
import { useEffect, useState } from 'react';

const API = 'https://jsonplaceholder.typicode.com';

function useFetch(url) {
  const [state, setState] = useState({ status: 'loading', data: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setState({ status: 'loading', data: null });
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setState({ status: 'success', data: await res.json() });
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error', data: null });
      }
    })();
    return () => controller.abort();
  }, [url, attempt]);

  return { ...state, retry: () => setAttempt((a) => a + 1) };
}

// Loading and error handling are written once. Each widget only renders its data.
function Widget({ title, url, children }) {
  const { status, data, retry } = useFetch(url);
  return (
    <section className="mc-card" aria-label={title}>
      <h3>{title}</h3>
      {status === 'loading' && <p>Loading...</p>}
      {status === 'error' && (
        <p className="mc-error">
          Could not load. <button onClick={retry}>Retry</button>
        </p>
      )}
      {status === 'success' && children(data)}
    </section>
  );
}

export default function Q54Dashboard() {
  return (
    <main className="app wide mc">
      <h1>Dashboard</h1>
      <div className="mc-grid">
        <Widget title="Users" url={`${API}/users`}>
          {(users) => <p>{users.length} users</p>}
        </Widget>
        <Widget title="Tasks" url={`${API}/todos`}>
          {(todos) => (
            <p>
              {todos.filter((t) => t.completed).length} of {todos.length} done
            </p>
          )}
        </Widget>
        <Widget title="Latest posts" url={`${API}/posts?_limit=3`}>
          {(posts) => posts.map((p) => <p key={p.id}>{p.title}</p>)}
        </Widget>
        <Widget title="Sales" url={`${API}/not-a-real-url`}>
          {(sales) => <p>{sales.length} sales</p>}
        </Widget>
      </div>
    </main>
  );
}
