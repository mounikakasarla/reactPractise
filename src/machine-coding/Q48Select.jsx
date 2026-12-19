// Q48. Accessible dropdown / select
//
// Input:  <Select label="Fruit" options={options} value={fruit} onChange={setFruit} />
//         Tab to it, press ArrowDown, ArrowDown, Enter
// Output: opens -> moves to the next option -> onChange(value), list closes
//         Escape closes without changing, and typing "m" jumps to Mango
//
// Key points:
// - Focus stays on the button; aria-activedescendant points to the active option
// - Roles: combobox + listbox + option, with aria-expanded and aria-selected
// - Controlled: the parent owns the value
// - Prefer the native <select> unless you need custom styling
import { useEffect, useId, useRef, useState } from 'react';

function Select({ label, options, value, onChange, placeholder = 'Select...' }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef(null);
  const id = useId();

  const selectedIndex = options.findIndex((o) => o.value === value);

  const openList = () => {
    setActive(Math.max(0, selectedIndex));
    setOpen(true);
  };

  const choose = (index) => {
    onChange(options[index].value);
    setOpen(false);
  };

  // Keep the active option visible in a long list
  useEffect(() => {
    if (open) listRef.current.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  // Type a letter to jump to the next option that starts with it
  const jumpTo = (letter) => {
    const ordered = [...options.slice(active + 1), ...options.slice(0, active + 1)];
    const match = ordered.find((o) => o.label.toLowerCase().startsWith(letter.toLowerCase()));
    if (match) setActive(options.indexOf(match));
  };

  const handleKeyDown = (e) => {
    const isSelectKey = e.key === 'Enter' || e.key === ' ';
    const isMoveKey = ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key);
    // Stop page scrolling, and the click a button fires for Enter and Space
    if (isSelectKey || isMoveKey) e.preventDefault();

    if (!open) {
      if (isSelectKey || isMoveKey) openList();
      return;
    }
    const last = options.length - 1;
    if (isSelectKey) choose(active);
    else if (e.key === 'ArrowDown') setActive(Math.min(active + 1, last));
    else if (e.key === 'ArrowUp') setActive(Math.max(active - 1, 0));
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(last);
    else if (e.key === 'Escape') setOpen(false);
    else if (e.key.length === 1) jumpTo(e.key);
  };

  return (
    <div className="mc-popup-box">
      <span id={`${id}-label`}>{label}</span>{' '}
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span id={`${id}-value`}>{options[selectedIndex]?.label ?? placeholder}</span> ▾
      </button>
      {open && (
        <ul ref={listRef} id={`${id}-list`} role="listbox" aria-label={label} className="mc-popup">
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={o.value === value}
              className={`mc-option ${i === active ? 'active' : ''}`}
              onMouseMove={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()} // keep focus on the button
              onClick={() => choose(i)}
            >
              {o.label} {o.value === value && '✓'}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const FRUITS = ['Apple', 'Banana', 'Cherry', 'Grape', 'Mango', 'Orange'].map((label) => ({
  label,
  value: label.toLowerCase(),
}));

export default function Q48Select() {
  const [fruit, setFruit] = useState(null);
  return (
    <main className="app mc">
      <h1>Accessible select</h1>
      <Select label="Fruit" options={FRUITS} value={fruit} onChange={setFruit} />
      <p>Value: {fruit ?? 'none'}</p>
    </main>
  );
}
