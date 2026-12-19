// Q49. Virtualized list for 100,000 records
//
// Input:  <VirtualList items={items} height={400} rowHeight={40} renderRow={...} />
// Output: 100,000 items, but only about 20 rows in the DOM at any time
//
// Key points:
// - A tall inner div gives the scrollbar its full size: 100,000 * 40px
// - first visible row = scrollTop / rowHeight
// - Overscan: a few extra rows above and below, so fast scrolling shows fewer gaps
// Follow-ups: rows of different heights need measuring, so use TanStack Virtual.
// Browsers also limit element height (tens of millions of px; here it is 4 million).
import { useState } from 'react';

function VirtualList({ items, height, rowHeight, renderRow, overscan = 5 }) {
  const [scrollTop, setScrollTop] = useState(0);

  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const end = Math.min(
    items.length,
    Math.ceil((scrollTop + height) / rowHeight) + overscan
  );

  return (
    <div
      className="mc-scroll"
      style={{ height }}
      tabIndex={0} // scroll with the keyboard
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * rowHeight, position: 'relative' }}>
        {items.slice(start, end).map((item, i) => (
          <div
            key={item.id}
            className="virtual-row"
            style={{
              position: 'absolute',
              top: (start + i) * rowHeight,
              height: rowHeight,
              left: 0,
              right: 0,
              padding: '10px 12px',
            }}
          >
            {renderRow(item)}
          </div>
        ))}
      </div>
    </div>
  );
}

// Outside the component, so it's created once
const ITEMS = Array.from({ length: 100_000 }, (_, i) => ({ id: i, name: `Record ${i + 1}` }));

export default function Q49VirtualList() {
  return (
    <main className="app mc">
      <h1>Virtualized list</h1>
      <p className="mc-muted">{ITEMS.length.toLocaleString('en-US')} records</p>
      <VirtualList items={ITEMS} height={400} rowHeight={40} renderRow={(item) => item.name} />
    </main>
  );
}
