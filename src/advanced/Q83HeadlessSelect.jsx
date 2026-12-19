// Q83. Reusable headless component
//
// Input:  const select = useSelect({ options, value, onChange });
//         <button {...select.getTriggerProps()}>
//         <li {...select.getOptionProps(i)}>
// Output: the hook gives state, keyboard and ARIA. You write all the markup and CSS.
//         Below, one hook powers a text dropdown and a colour picker.
//
// Key points:
// - Headless = behaviour without any look
// - "Prop getters" return everything an element needs, so nobody forgets an ARIA attribute
// - Compared with Q82: compound components share state between parts,
//   headless goes further and renders nothing at all
// Real examples: Radix, Headless UI, TanStack Table, Downshift.
import { useId, useState } from 'react';

function useSelect({ options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const id = useId();
  const last = options.length - 1;

  const openList = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const choose = (index) => {
    onChange(options[index].value);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    const isSelectKey = e.key === 'Enter' || e.key === ' ';
    const isNext = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    const isPrev = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
    if (e.key === 'Escape') setOpen(false);
    if (!isSelectKey && !isNext && !isPrev) return;
    e.preventDefault();
    if (!open) openList();
    else if (isSelectKey) choose(active);
    else if (isNext) setActive(Math.min(active + 1, last));
    else setActive(Math.max(active - 1, 0));
  };

  return {
    open,
    active,
    selected: options.find((o) => o.value === value),
    getTriggerProps: () => ({
      type: 'button',
      role: 'combobox',
      'aria-haspopup': 'listbox',
      'aria-expanded': open,
      'aria-controls': `${id}-list`,
      'aria-activedescendant': open ? `${id}-${active}` : undefined,
      onClick: () => (open ? setOpen(false) : openList()),
      onKeyDown: handleKeyDown,
      onBlur: () => setOpen(false),
    }),
    getListProps: () => ({ id: `${id}-list`, role: 'listbox' }),
    getOptionProps: (index) => ({
      id: `${id}-${index}`,
      role: 'option',
      'aria-selected': options[index].value === value,
      onMouseDown: (e) => e.preventDefault(), // keep focus on the trigger
      onMouseMove: () => setActive(index),
      onClick: () => choose(index),
    }),
  };
}

// Look 1: a plain dropdown
const SIZES = ['Small', 'Medium', 'Large'].map((label) => ({ label, value: label }));

function SizeSelect({ value, onChange }) {
  const select = useSelect({ options: SIZES, value, onChange });
  return (
    <div className="mc-popup-box">
      <button {...select.getTriggerProps()} aria-label={`Size: ${select.selected.label}`}>
        {select.selected.label} ▾
      </button>
      {select.open && (
        <ul {...select.getListProps()} aria-label="Sizes" className="mc-popup">
          {SIZES.map((o, i) => (
            <li
              key={o.value}
              {...select.getOptionProps(i)}
              className={`mc-option ${i === select.active ? 'active' : ''}`}
            >
              {o.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Look 2: colour circles in a row. Same behaviour, no shared markup.
const COLORS = [
  { label: 'Red', value: '#dc2626' },
  { label: 'Green', value: '#16a34a' },
  { label: 'Blue', value: '#2563eb' },
];

function ColorPicker({ value, onChange }) {
  const select = useSelect({ options: COLORS, value, onChange });
  return (
    <div className="mc-row">
      <button
        {...select.getTriggerProps()}
        aria-label={`Colour: ${select.selected.label}`}
        className="swatch"
        style={{ background: value }}
      />
      {select.open && (
        <div {...select.getListProps()} aria-label="Colours" className="mc-row">
          {COLORS.map((o, i) => (
            <div
              key={o.value}
              {...select.getOptionProps(i)}
              aria-label={o.label}
              className={`swatch ${i === select.active ? 'active' : ''}`}
              style={{ background: o.value }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Q83HeadlessSelect() {
  const [size, setSize] = useState('Medium');
  const [color, setColor] = useState('#2563eb');
  return (
    <main className="app mc">
      <h1>Headless select</h1>
      <SizeSelect value={size} onChange={setSize} />
      <ColorPicker value={color} onChange={setColor} />
      <p>
        Chosen: {size}, {color}
      </p>
    </main>
  );
}
