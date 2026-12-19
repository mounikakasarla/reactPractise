// Q52. Reusable accordion
//
// Input:  <Accordion items={items} />                 one section open at a time
//         <Accordion items={items} allowMultiple />   any number open
// Output: click a title -> it opens (the others close, unless allowMultiple)
//         click it again -> it closes
//
// Key points:
// - State is a list of open ids: it works for both modes
// - A real <button> inside the heading gives keyboard support for free
// - aria-expanded and aria-controls connect the button to its panel
// Follow-up: <details name="faq"> does the single mode with no JavaScript.
import { useId, useState } from 'react';

function Accordion({ items, allowMultiple = false }) {
  const [openIds, setOpenIds] = useState([]);
  const baseId = useId();

  const toggle = (id) =>
    setOpenIds((open) => {
      if (open.includes(id)) return open.filter((x) => x !== id);
      return allowMultiple ? [...open, id] : [id];
    });

  return items.map((item) => {
    const isOpen = openIds.includes(item.id);
    const headerId = `${baseId}-header-${item.id}`;
    const panelId = `${baseId}-panel-${item.id}`;
    return (
      <div key={item.id}>
        <h3 style={{ margin: '4px 0' }}>
          <button
            id={headerId}
            style={{ width: '100%', textAlign: 'left' }}
            aria-expanded={isOpen}
            aria-controls={panelId}
            onClick={() => toggle(item.id)}
          >
            {isOpen ? '−' : '+'} {item.title}
          </button>
        </h3>
        <div id={panelId} role="region" aria-labelledby={headerId} hidden={!isOpen}>
          <p style={{ padding: '0 12px' }}>{item.content}</p>
        </div>
      </div>
    );
  });
}

const FAQ = [
  { id: 'jsx', title: 'What is JSX?', content: 'Syntax that looks like HTML inside JavaScript.' },
  { id: 'state', title: 'What is state?', content: 'Data that re-renders the component when it changes.' },
  { id: 'props', title: 'What are props?', content: 'Inputs passed from a parent component.' },
];

export default function Q52Accordion() {
  return (
    <main className="app mc">
      <h1>Accordion</h1>
      <section aria-label="Single">
        <h2>One at a time</h2>
        <Accordion items={FAQ} />
      </section>
      <section aria-label="Multiple">
        <h2>Many at once</h2>
        <Accordion items={FAQ} allowMultiple />
      </section>
    </main>
  );
}
