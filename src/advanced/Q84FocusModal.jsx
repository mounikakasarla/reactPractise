// Q84. Portal-based modal with focus management
//
// Input:  open "Edit profile", then open "Discard changes?" on top of it
// Output: focus goes to the field you choose (initialFocusRef)
//         everything behind the top modal can't be clicked, focused or read
//         Escape closes only the top one, and focus returns to what opened it
//
// Key points:
// - Q41 traps Tab by hand. Here `inert` switches off everything behind the modal:
//   less code, and it also works for screen readers and the mouse.
// - Remember who had focus BEFORE, and remove `inert` before giving it back
//   (an inert element can't receive focus)
// - React events bubble through the REACT tree, even out of a portal. So a nested
//   modal must stop Escape, or its parent closes as well.
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Render <Modal> only while it is open: {open && <Modal ... />}
function Modal({ title, onClose, initialFocusRef, children }) {
  const overlayRef = useRef(null);
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const previousFocus = document.activeElement;

    // Switch off the page and any modal below. Skip what is already off,
    // so closing this modal doesn't switch it back on too early.
    const others = [...document.body.children].filter(
      (el) => el !== overlayRef.current && !el.inert
    );
    others.forEach((el) => (el.inert = true));
    (initialFocusRef?.current ?? dialogRef.current).focus();

    return () => {
      others.forEach((el) => (el.inert = false));
      previousFocus?.focus();
    };
  }, [initialFocusRef]);

  return createPortal(
    <div
      ref={overlayRef}
      className="mc mc-overlay"
      onMouseDown={(e) => {
        e.stopPropagation(); // don't reach a parent modal's overlay
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="mc-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>,
    document.body
  );
}

export default function Q84FocusModal() {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const nameRef = useRef(null);
  const keepRef = useRef(null);

  return (
    <main className="app mc">
      <h1>Focus-managed modal</h1>
      <button onClick={() => setEditing(true)}>Edit profile</button>

      {editing && (
        <Modal title="Edit profile" onClose={() => setEditing(false)} initialFocusRef={nameRef}>
          <input ref={nameRef} aria-label="Name" defaultValue="Sam" />
          <div className="mc-row">
            <button onClick={() => setEditing(false)}>Save</button>
            <button onClick={() => setConfirming(true)}>Discard</button>
          </div>

          {confirming && (
            // For a risky action, focus the safe button
            <Modal
              title="Discard changes?"
              onClose={() => setConfirming(false)}
              initialFocusRef={keepRef}
            >
              <div className="mc-row">
                <button ref={keepRef} onClick={() => setConfirming(false)}>
                  Keep editing
                </button>
                <button
                  onClick={() => {
                    setConfirming(false);
                    setEditing(false);
                  }}
                >
                  Yes, discard
                </button>
              </div>
            </Modal>
          )}
        </Modal>
      )}
    </main>
  );
}
