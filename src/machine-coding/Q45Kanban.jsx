// Q45. Drag-and-drop Kanban board
//
// Input:  drag "Write tests" from To do and drop it on a card in Done
// Output: it moves to Done, just above that card
//         drop on empty space -> goes to the end of the column
//
// Key points:
// - One flat array with a `column` on each card: a move is one simple update
// - onDragOver must call preventDefault, or the browser doesn't allow the drop
// - Dragging doesn't work with a keyboard, so there are arrow buttons too
// Follow-up: HTML5 drag is unreliable on touch screens. Use dnd-kit in production.
import { useState } from 'react';

const COLUMNS = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing' },
  { id: 'done', title: 'Done' },
];

const INITIAL = [
  { id: '1', text: 'Write tests', column: 'todo' },
  { id: '2', text: 'Fix login bug', column: 'todo' },
  { id: '3', text: 'Build table', column: 'doing' },
  { id: '4', text: 'Set up project', column: 'done' },
];

// Take the card out, then put it back before `beforeId` (or at the end)
function moveCard(cards, id, column, beforeId = null) {
  const card = cards.find((c) => c.id === id);
  if (!card || id === beforeId) return cards;
  const rest = cards.filter((c) => c.id !== id);
  const index = beforeId ? rest.findIndex((c) => c.id === beforeId) : rest.length;
  return [...rest.slice(0, index), { ...card, column }, ...rest.slice(index)];
}

export default function Q45Kanban() {
  const [cards, setCards] = useState(INITIAL);

  const move = (id, column, beforeId) =>
    setCards((list) => moveCard(list, id, column, beforeId));

  const handleDrop = (e, column, beforeId) => {
    e.preventDefault();
    e.stopPropagation(); // a drop on a card must not also count for its column
    move(e.dataTransfer.getData('text/plain'), column, beforeId);
  };

  return (
    <main className="app wide mc">
      <h1>Kanban board</h1>
      <div className="mc-board">
        {COLUMNS.map((col, colIndex) => {
          const colCards = cards.filter((c) => c.column === col.id);
          const prev = COLUMNS[colIndex - 1];
          const next = COLUMNS[colIndex + 1];
          return (
            <section
              key={col.id}
              className="mc-column"
              aria-label={col.title}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              <h3>
                {col.title} ({colCards.length})
              </h3>
              {colCards.map((card) => (
                <div
                  key={card.id}
                  className="mc-card"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', card.id)}
                  onDrop={(e) => handleDrop(e, col.id, card.id)}
                >
                  <div>{card.text}</div>
                  {prev && (
                    <button
                      aria-label={`Move ${card.text} to ${prev.title}`}
                      onClick={() => move(card.id, prev.id)}
                    >
                      ←
                    </button>
                  )}
                  {next && (
                    <button
                      aria-label={`Move ${card.text} to ${next.title}`}
                      onClick={() => move(card.id, next.id)}
                    >
                      →
                    </button>
                  )}
                </div>
              ))}
            </section>
          );
        })}
      </div>
    </main>
  );
}
