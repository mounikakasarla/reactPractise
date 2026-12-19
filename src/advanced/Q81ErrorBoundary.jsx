// Q81. Error Boundary
//
// Input:  <ErrorBoundary fallback={({ error, reset }) => ...}>
//           <Widget />      // throws while rendering
//         </ErrorBoundary>
// Output: the fallback replaces only this widget; the rest of the page works
//         "Try again" -> reset() renders the widget again
//
// Key points:
// - Must be a class: there is no hook for getDerivedStateFromError
// - getDerivedStateFromError shows the fallback; componentDidCatch is for logging
// - It does NOT catch errors in event handlers, async code or server rendering.
//   For those use try/catch, or pass the error to the boundary (see below).
// - Use several small boundaries, so one crash doesn't take the whole page
// In production: the react-error-boundary package.
import { Component, useState } from 'react';

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    this.props.onError?.(error, info.componentStack); // send to Sentry etc.
  }

  reset = () => {
    this.props.onReset?.(); // fix the cause first, e.g. clear bad data
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (error) return this.props.fallback({ error, reset: this.reset });
    return this.props.children;
  }
}

// Throwing inside a state updater happens during render, so the boundary catches it
function useThrowToBoundary() {
  const [, setState] = useState();
  return (error) =>
    setState(() => {
      throw error;
    });
}

function Widget({ name }) {
  const [broken, setBroken] = useState(false);
  const throwToBoundary = useThrowToBoundary();

  if (broken) throw new Error(`${name} failed to render`);

  const loadAsync = async () => {
    try {
      await Promise.reject(new Error(`${name} failed to load`));
    } catch (error) {
      throwToBoundary(error);
    }
  };

  return (
    <div className="mc-row">
      <span>{name} works</span>
      <button onClick={() => setBroken(true)}>Break {name}</button>
      <button onClick={loadAsync}>Async error in {name}</button>
    </div>
  );
}

export default function Q81ErrorBoundary() {
  const [log, setLog] = useState([]);

  return (
    <main className="app mc">
      <h1>Error boundary</h1>
      {['Chart', 'Table'].map((name) => (
        <section key={name} className="mc-card" style={{ marginBottom: 12 }}>
          <ErrorBoundary
            onError={(error) => setLog((l) => [...l, error.message])}
            fallback={({ error, reset }) => (
              <div role="alert">
                <p className="mc-error">{error.message}</p>
                <button onClick={reset}>Try again</button>
              </div>
            )}
          >
            <Widget name={name} />
          </ErrorBoundary>
        </section>
      ))}
      <p>Logged errors: {log.length}</p>
    </main>
  );
}
