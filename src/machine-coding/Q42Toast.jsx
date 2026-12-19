// Q42. Toast notification system
//
// Input:  const toast = useToast();
//         toast('Saved', 'success');
// Output: "Saved" appears bottom right and disappears after 3 seconds
//         hovering pauses it, and x closes it straight away
//
// Key points:
// - Context, so any component can show a toast without passing props
// - Each toast owns its timer and clears it on unmount
// - useCallback on the context function, so a new toast doesn't re-render its users
// - aria-live, so screen readers announce it
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const ToastContext = createContext(null);

function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

function Toast({ toast, onClose }) {
  const { id, message, type, duration } = toast;
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [paused, id, duration, onClose]);

  return (
    <div
      className={`mc-toast ${type}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {message}
      <button onClick={() => onClose(id)} aria-label="Close notification">
        ✕
      </button>
    </div>
  );
}

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    setToasts((list) => [...list, { id: crypto.randomUUID(), message, type, duration }]);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext value={addToast}>
      {children}
      {createPortal(
        <div className="mc-toasts" aria-live="polite">
          {toasts.map((t) => (
            <Toast key={t.id} toast={t} onClose={removeToast} />
          ))}
        </div>,
        document.body
      )}
    </ToastContext>
  );
}

function DemoButtons() {
  const toast = useToast();
  return (
    <div className="mc-row">
      <button onClick={() => toast('Saved', 'success')}>Success</button>
      <button onClick={() => toast('Something failed', 'error')}>Error</button>
      <button onClick={() => toast('New message')}>Info</button>
    </div>
  );
}

export default function Q42Toast() {
  return (
    <ToastProvider>
      <main className="app mc">
        <h1>Toasts</h1>
        <DemoButtons />
      </main>
    </ToastProvider>
  );
}
