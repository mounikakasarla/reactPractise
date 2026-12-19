// Q41. Reusable modal
//
// Input:  <Modal isOpen={open} onClose={() => setOpen(false)} title="Delete item?">
//           any content
//         </Modal>
// Output: opens above the page with focus inside it
//         Escape, the Close button or a click outside -> onClose()
//         after closing, focus returns to the button that opened it
//
// Key points:
// - createPortal, so a parent's overflow or z-index can't cut it off
// - role="dialog", aria-modal, and a label
// - Keep Tab inside the modal, and stop the page behind from scrolling
// Follow-up: the native <dialog> with showModal() does most of this (see Q51).
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

function Modal({ isOpen, onClose, title, children }) {
  const modalRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalRef.current.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation(); // a nested modal closes only itself
      onClose();
    }
    if (e.key !== 'Tab') return;

    // Focus trap: wrap around at both ends
    const items = modalRef.current.querySelectorAll(FOCUSABLE);
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    if (e.shiftKey && (current === first || current === modalRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && current === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="mc mc-overlay"
      // target === currentTarget: the overlay itself, not something inside it
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={modalRef}
        className="mc-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId}>{title}</h2>
        {children}
        <button onClick={onClose}>Close</button>
      </div>
    </div>,
    document.body
  );
}

export default function Q41Modal() {
  const [open, setOpen] = useState(false);
  return (
    <main className="app mc">
      <h1>Modal</h1>
      <button onClick={() => setOpen(true)}>Open modal</button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Delete item?">
        <p>This can't be undone.</p>
        <input aria-label="Reason" placeholder="Reason" />{' '}
      </Modal>
    </main>
  );
}
