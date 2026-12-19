// Q53. Tree view with checkboxes
//
// Input:  tick "Frontend" (children: React, Vue)
// Output: React and Vue are ticked too
//         untick Vue -> Frontend shows a dash (some children ticked)
//         tick Vue again -> Frontend is fully ticked
//
// Key points:
// - Store ONLY the ticked leaves. A parent's state is calculated from its leaves,
//   so parent and child can never disagree.
// - `indeterminate` (the dash) isn't an HTML attribute: set it through a ref
// Follow-up "a huge tree": getLeafIds runs for every node, so calculate it once.
import { useState } from 'react';

const TREE = [
  {
    id: 'frontend',
    label: 'Frontend',
    children: [
      { id: 'react', label: 'React' },
      { id: 'vue', label: 'Vue' },
    ],
  },
  {
    id: 'backend',
    label: 'Backend',
    children: [
      { id: 'node', label: 'Node' },
      {
        id: 'databases',
        label: 'Databases',
        children: [
          { id: 'postgres', label: 'Postgres' },
          { id: 'mongo', label: 'MongoDB' },
        ],
      },
    ],
  },
];

const getLeafIds = (node) =>
  node.children?.length ? node.children.flatMap(getLeafIds) : [node.id];

function TreeNode({ node, checked, onToggle }) {
  const [open, setOpen] = useState(true);
  const hasChildren = node.children?.length > 0;

  const leafIds = getLeafIds(node);
  const checkedCount = leafIds.filter((id) => checked.has(id)).length;
  const isChecked = checkedCount === leafIds.length;
  const isPartial = checkedCount > 0 && !isChecked;

  return (
    <li>
      <div className="mc-row" style={{ margin: '4px 0' }}>
        {hasChildren && (
          <button
            aria-expanded={open}
            aria-label={`${open ? 'Collapse' : 'Expand'} ${node.label}`}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? '▾' : '▸'}
          </button>
        )}
        <label>
          <input
            type="checkbox"
            checked={isChecked}
            ref={(el) => {
              if (el) el.indeterminate = isPartial;
            }}
            onChange={() => onToggle(leafIds, !isChecked)}
          />{' '}
          {node.label}
        </label>
      </div>
      {hasChildren && open && (
        <ul>
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} checked={checked} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Q53CheckboxTree() {
  const [checked, setChecked] = useState(() => new Set(['react']));

  const handleToggle = (leafIds, shouldCheck) =>
    setChecked((prev) => {
      const next = new Set(prev); // copy: React needs a new reference
      leafIds.forEach((id) => (shouldCheck ? next.add(id) : next.delete(id)));
      return next;
    });

  return (
    <main className="app mc">
      <h1>Checkbox tree</h1>
      <ul style={{ paddingLeft: 0 }}>
        {TREE.map((node) => (
          <TreeNode key={node.id} node={node} checked={checked} onToggle={handleToggle} />
        ))}
      </ul>
      <p>Selected: {[...checked].sort().join(', ') || 'none'}</p>
    </main>
  );
}
