// Q92. Reusable design-system component
//
// Input:  <Button variant="danger" size="sm" isLoading onClick={remove}>Delete</Button>
//         <Button as="a" href="/docs">Docs</Button>
// Output: consistent styles; clicks are ignored while loading; the second is a real link
//         switching the theme changes the colours without touching the component
//
// Key points:
// - Design tokens (CSS variables) hold the values, so a theme changes only tokens
// - A few named variants instead of free styling keep the product consistent
// - Pass ...rest and ref through, so aria-*, data-* and focus() work as on a normal button
// - type="button" by default: the browser's default is "submit"
// - aria-disabled instead of disabled while loading, so keyboard focus isn't lost
// Around it in a real system: Storybook, visual tests, accessibility tests,
// TypeScript types for the props, and versioned releases.
import { useRef, useState } from 'react';

function Button({
  as: Component = 'button', // a capital letter, so JSX treats it as a variable
  variant = 'primary', // primary | outline | danger
  size = 'md', // sm | md
  isLoading = false,
  className = '',
  onClick,
  children,
  ...rest // includes ref in React 19; before that, use forwardRef
}) {
  const handleClick = (e) => {
    if (isLoading) return e.preventDefault(); // also stops a submit or a link
    onClick?.(e);
  };

  return (
    <Component
      {...(Component === 'button' && { type: 'button' })}
      {...rest}
      className={`ds-button ${variant} ${size} ${className}`}
      aria-disabled={isLoading || undefined}
      aria-busy={isLoading || undefined}
      onClick={handleClick}
    >
      {isLoading && <span aria-hidden="true">⏳</span>}
      {children}
    </Component>
  );
}

export default function Q92DesignSystemButton() {
  const [theme, setTheme] = useState('light');
  const [loading, setLoading] = useState(false);
  const [saves, setSaves] = useState(0);
  const saveRef = useRef(null);

  const save = () => {
    setSaves((n) => n + 1);
    setLoading(true);
    setTimeout(() => setLoading(false), 1000);
  };

  return (
    <main className="app mc">
      <h1>Design system button</h1>
      <div className="ds" data-theme={theme}>
        <div className="mc-row">
          <Button ref={saveRef} isLoading={loading} onClick={save}>
            Save
          </Button>
          <Button variant="outline">Cancel</Button>
          <Button variant="danger" size="sm">
            Delete
          </Button>
          <Button as="a" href="#q92" variant="outline" size="sm">
            Docs link
          </Button>
        </div>
        <p>Saved {saves} times</p>
      </div>
      <div className="mc-row">
        <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          Switch theme
        </button>
        <button onClick={() => saveRef.current.focus()}>Focus Save</button>
      </div>
    </main>
  );
}
