// Q36. Autocomplete with API integration
//
// Input:  type "phone"
// Output: one request, 300ms after typing stops -> "Loading..." -> list of products
//         Arrow keys move, Enter selects, Escape closes
//
// Key points:
// - Debounce, so there isn't a request per key press
// - Abort the old request, so a slow old response can't replace a newer one
// - Handle loading, error and "no results"
// - Focus stays in the input; aria-activedescendant tells screen readers the active option
import { useEffect, useState } from 'react';

function Autocomplete({ onSelect }) {
  const [text, setText] = useState(''); // what the input shows
  const [search, setSearch] = useState(''); // what was typed: only this triggers a request
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const query = search.trim();
    if (!query) {
      setStatus('idle');
      setResults([]);
      return;
    }
    setStatus('loading');
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://dummyjson.com/products/search?q=${encodeURIComponent(query)}&limit=8&select=title`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setResults(data.products);
        setActive(-1);
        setStatus('success');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  const select = (item) => {
    setText(item.title); // not setSearch: selecting must not search again
    setOpen(false);
    onSelect(item);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') return setOpen(false);
    if (status !== 'success' || results.length === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); // don't move the text cursor
      setOpen(true);
      const last = results.length - 1;
      if (e.key === 'ArrowDown') setActive((i) => (i >= last ? 0 : i + 1));
      else setActive((i) => (i <= 0 ? last : i - 1));
    }
    if (e.key === 'Enter' && open && active >= 0) {
      e.preventDefault();
      select(results[active]);
    }
  };

  const showPopup = open && status !== 'idle';

  return (
    <div className="mc-popup-box">
      <input
        style={{ width: '100%' }}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSearch(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
        placeholder="Search products, e.g. phone"
        aria-label="Search products"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPopup}
        aria-controls="products-list"
        aria-activedescendant={showPopup && active >= 0 ? `product-${active}` : undefined}
      />
      {showPopup && (
        <ul id="products-list" role="listbox" className="mc-popup">
          {status === 'loading' && <li className="mc-muted">Loading...</li>}
          {status === 'error' && <li className="mc-error">Something went wrong</li>}
          {status === 'success' && results.length === 0 && (
            <li className="mc-muted">No results</li>
          )}
          {status === 'success' &&
            results.map((item, i) => (
              <li
                key={item.id}
                id={`product-${i}`}
                role="option"
                aria-selected={i === active}
                className={`mc-option ${i === active ? 'active' : ''}`}
                onMouseDown={(e) => e.preventDefault()} // stop blur closing the list first
                onClick={() => select(item)}
              >
                {item.title}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

export default function Q36Autocomplete() {
  const [selected, setSelected] = useState(null);
  return (
    <main className="app mc">
      <h1>Autocomplete</h1>
      <Autocomplete onSelect={setSelected} />
      <p>Selected: {selected?.title ?? 'none'}</p>
    </main>
  );
}
