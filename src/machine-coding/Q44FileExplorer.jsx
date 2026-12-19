// Q44. File explorer with nested folders
//
// Input:  click "+ File" on src, type "App.jsx", press Enter
// Output: src opens and App.jsx appears inside it
//         folders come first, then files, both A to Z
//
// Key points:
// - Recursion: a folder renders its children with the same component
// - Open/closed is UI state, so it lives in each folder, not in the data
// - A name can't be empty or already used in the same folder
import { useState } from 'react';

const ROOT = {
  id: 'root',
  name: 'project',
  type: 'folder',
  children: [
    {
      id: 'src',
      name: 'src',
      type: 'folder',
      children: [
        { id: 'main', name: 'main.jsx', type: 'file' },
        { id: 'hooks', name: 'hooks', type: 'folder', children: [] },
      ],
    },
    { id: 'pkg', name: 'package.json', type: 'file' },
  ],
};

const addNode = (node, parentId, child) => {
  if (node.type === 'file') return node;
  if (node.id === parentId) return { ...node, children: [...node.children, child] };
  return { ...node, children: node.children.map((c) => addNode(c, parentId, child)) };
};

const removeNode = (node, id) => {
  if (node.type === 'file') return node;
  return {
    ...node,
    children: node.children.filter((c) => c.id !== id).map((c) => removeNode(c, id)),
  };
};

const byTypeThenName = (a, b) => {
  if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
  return a.name.localeCompare(b.name);
};

function Node({ node, isRoot = false, onAdd, onDelete }) {
  const [open, setOpen] = useState(isRoot);
  const [adding, setAdding] = useState(null); // null | 'file' | 'folder'
  const [error, setError] = useState('');
  const isFolder = node.type === 'folder';

  const startAdding = (type) => {
    setOpen(true);
    setError('');
    setAdding(type);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get('name').trim();
    if (!name) return setError('Enter a name');
    if (node.children.some((c) => c.name === name)) return setError('Name already exists');
    const child = { id: crypto.randomUUID(), name, type: adding };
    if (adding === 'folder') child.children = [];
    onAdd(node.id, child);
    setAdding(null);
  };

  return (
    <li>
      <div className="mc-row" style={{ margin: '4px 0' }}>
        {isFolder ? (
          <button aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? '📂' : '📁'} {node.name}
          </button>
        ) : (
          <span>📄 {node.name}</span>
        )}
        {isFolder && (
          <>
            <button aria-label={`New file in ${node.name}`} onClick={() => startAdding('file')}>
              + File
            </button>
            <button aria-label={`New folder in ${node.name}`} onClick={() => startAdding('folder')}>
              + Folder
            </button>
          </>
        )}
        {!isRoot && (
          <button aria-label={`Delete ${node.name}`} onClick={() => onDelete(node.id)}>
            Delete
          </button>
        )}
      </div>

      {isFolder && open && (
        <ul>
          {adding && (
            <li>
              <form onSubmit={handleAdd} className="mc-row">
                <input
                  name="name"
                  autoFocus
                  aria-label={`New ${adding} name`}
                  placeholder={`New ${adding} name`}
                  onKeyDown={(e) => e.key === 'Escape' && setAdding(null)}
                />
                <button type="submit">Add</button>
                {error && <span role="alert" className="mc-error">{error}</span>}
              </form>
            </li>
          )}
          {[...node.children].sort(byTypeThenName).map((child) => (
            <Node key={child.id} node={child} onAdd={onAdd} onDelete={onDelete} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Q44FileExplorer() {
  const [root, setRoot] = useState(ROOT);
  return (
    <main className="app mc">
      <h1>File explorer</h1>
      <ul style={{ paddingLeft: 0 }}>
        <Node
          node={root}
          isRoot
          onAdd={(parentId, child) => setRoot((r) => addNode(r, parentId, child))}
          onDelete={(id) => setRoot((r) => removeNode(r, id))}
        />
      </ul>
    </main>
  );
}
