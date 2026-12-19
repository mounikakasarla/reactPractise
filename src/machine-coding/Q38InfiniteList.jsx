// Q38. Infinite-scrolling list
//
// Input:  scroll to the bottom of the list
// Output: 20 products -> 40 -> 60 ... -> "No more products"
//         if a request fails: an error and a Retry button
//
// Key points:
// - Watch an empty element at the end with IntersectionObserver, not scroll events
// - Observe only when idle, so one scroll can't trigger two requests
// - On error wait for Retry, so it doesn't loop
// Follow-up "the list gets very long": virtualize it (Q49).
import { useEffect, useRef, useState } from 'react';

const PAGE_SIZE = 20;

export default function Q38InfiniteList() {
  const [items, setItems] = useState([]);
  const [skip, setSkip] = useState(0);
  const [attempt, setAttempt] = useState(0); // changes on Retry, to fetch again
  const [status, setStatus] = useState('loading'); // loading | idle | error
  const [hasMore, setHasMore] = useState(true);
  const boxRef = useRef(null);
  const endRef = useRef(null);

  // Fetch one page
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(
          `https://dummyjson.com/products?limit=${PAGE_SIZE}&skip=${skip}&select=title,price`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setItems((prev) => [...prev, ...data.products]);
        setHasMore(skip + data.products.length < data.total);
        setStatus('idle');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    })();
    return () => controller.abort();
  }, [skip, attempt]);

  // Ask for the next page when the end of the list comes near
  useEffect(() => {
    if (status !== 'idle' || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setStatus('loading');
        setSkip(items.length);
      },
      { root: boxRef.current, rootMargin: '100px' }
    );
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [status, hasMore, items.length]);

  const retry = () => {
    setStatus('loading');
    setAttempt((a) => a + 1);
  };

  return (
    <main className="app mc">
      <h1>Infinite scroll</h1>
      <p>{items.length} loaded</p>
      <div ref={boxRef} className="mc-scroll" style={{ padding: 12 }} tabIndex={0}>
        {items.map((p) => (
          <div key={p.id} className="item">
            <span className="text">{p.title}</span> ${p.price}
          </div>
        ))}
        <div ref={endRef} style={{ height: 1 }} />
        {status === 'loading' && <p>Loading...</p>}
        {status === 'error' && (
          <p className="mc-error">
            Could not load. <button onClick={retry}>Retry</button>
          </p>
        )}
        {!hasMore && <p className="mc-muted">No more products</p>}
      </div>
    </main>
  );
}
