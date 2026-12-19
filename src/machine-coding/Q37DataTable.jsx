// Q37. Data table with sorting, filtering and pagination
//
// Input:  <DataTable columns={columns} rows={rows} />
//         filter "engineer", click the "Age" header, click Next
// Output: only engineers, sorted by age (click again to reverse), page 2
//
// Key points:
// - Order matters: filter -> sort -> paginate
// - Store only the filter, sort and page. The visible rows are calculated.
// - Copy before sorting: arr.sort() changes the original
// - Go back to page 1 when the filter changes
// Follow-up "a million rows": do all three on the server and send them as query params.
import { useMemo, useState } from 'react';

const ROLES = ['Engineer', 'Designer', 'Manager'];
const NAMES = ['Sam', 'Ana', 'Raj', 'Mei', 'Tom', 'Zoe', 'Ali'];
const ROWS = Array.from({ length: 57 }, (_, i) => ({
  id: i + 1,
  name: `${NAMES[i % NAMES.length]} ${i + 1}`,
  role: ROLES[i % ROLES.length],
  age: 22 + ((i * 7) % 40),
}));

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'role', label: 'Role' },
  { key: 'age', label: 'Age' },
];

function compare(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  // numeric: "Sam 2" comes before "Sam 10"
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

function DataTable({ columns, rows, pageSize = 10 }) {
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState({ key: null, dir: 1 }); // 1 = asc, -1 = desc
  const [page, setPage] = useState(1);

  const processed = useMemo(() => {
    const term = filter.trim().toLowerCase();
    const filtered = rows.filter((row) =>
      columns.some((c) => String(row[c.key]).toLowerCase().includes(term))
    );
    if (!sort.key) return filtered;
    return [...filtered].sort((a, b) => compare(a[sort.key], b[sort.key]) * sort.dir);
  }, [rows, columns, filter, sort]);

  const pageCount = Math.max(1, Math.ceil(processed.length / pageSize));
  const currentPage = Math.min(page, pageCount); // rows may shrink
  const visible = processed.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key) =>
    setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }));

  return (
    <>
      <input
        value={filter}
        onChange={(e) => {
          setFilter(e.target.value);
          setPage(1);
        }}
        placeholder="Filter..."
        aria-label="Filter rows"
      />
      <table className="mc-table">
        <thead>
          <tr>
            {columns.map((c) => {
              const dir = sort.key === c.key ? sort.dir : 0;
              return (
                <th
                  key={c.key}
                  aria-sort={dir === 0 ? 'none' : dir === 1 ? 'ascending' : 'descending'}
                >
                  <button onClick={() => toggleSort(c.key)}>
                    {c.label} {dir === 1 && '▲'}
                    {dir === -1 && '▼'}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {visible.map((row) => (
            <tr key={row.id}>
              {columns.map((c) => (
                <td key={c.key}>{row[c.key]}</td>
              ))}
            </tr>
          ))}
          {visible.length === 0 && (
            <tr>
              <td colSpan={columns.length}>No matching rows</td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="mc-row">
        <button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
          Previous
        </button>
        <span>
          Page {currentPage} of {pageCount} ({processed.length} rows)
        </span>
        <button disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>
          Next
        </button>
      </div>
    </>
  );
}

export default function Q37DataTable() {
  return (
    <main className="app wide mc">
      <h1>Data table</h1>
      <DataTable columns={COLUMNS} rows={ROWS} />
    </main>
  );
}
