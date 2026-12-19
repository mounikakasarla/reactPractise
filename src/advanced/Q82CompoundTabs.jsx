// Q82. Compound component API
//
// Input:  <Tabs defaultValue="profile">
//           <Tabs.List label="Settings">
//             <Tabs.Tab value="profile">Profile</Tabs.Tab>
//             <Tabs.Tab value="billing">Billing</Tabs.Tab>
//           </Tabs.List>
//           <Tabs.Panel value="profile">...</Tabs.Panel>
//           <Tabs.Panel value="billing">...</Tabs.Panel>
//         </Tabs>
// Output: click Billing, or press ArrowRight -> the Billing panel shows
//
// Key points:
// - The parts share state through context, so the user arranges the layout freely.
//   Compare <Tabs items={[...]} />, which needs a new prop for every variation.
// - Context works at any depth; React.Children + cloneElement only for direct children
// - Support both uncontrolled (defaultValue) and controlled (value + onChange)
import { createContext, useContext, useId, useState } from 'react';

const TabsContext = createContext(null);

function useTabs() {
  const context = useContext(TabsContext);
  if (!context) throw new Error('Tabs parts must be used inside <Tabs>');
  return context;
}

function Tabs({ defaultValue, value, onChange, children }) {
  const [internal, setInternal] = useState(defaultValue);
  const baseId = useId();
  const isControlled = value !== undefined;
  const active = isControlled ? value : internal;

  const select = (next) => {
    if (!isControlled) setInternal(next);
    onChange?.(next);
  };

  return <TabsContext value={{ active, select, baseId }}>{children}</TabsContext>;
}

function List({ label, children }) {
  // Arrow keys move between tabs, as the ARIA tabs pattern asks
  const handleKeyDown = (e) => {
    const tabs = [...e.currentTarget.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(document.activeElement);
    let next;
    if (e.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
    if (e.key === 'ArrowLeft') next = tabs.at(index - 1); // at(-1) is the last one
    if (!next) return;
    next.focus();
    next.click();
  };
  return (
    <div role="tablist" aria-label={label} className="mc-row" onKeyDown={handleKeyDown}>
      {children}
    </div>
  );
}

function Tab({ value, children }) {
  const { active, select, baseId } = useTabs();
  const isActive = active === value;
  return (
    <button
      role="tab"
      className="tab"
      id={`${baseId}-tab-${value}`}
      aria-controls={`${baseId}-panel-${value}`}
      aria-selected={isActive}
      tabIndex={isActive ? 0 : -1} // Tab key enters the group once
      onClick={() => select(value)}
    >
      {children}
    </button>
  );
}

function Panel({ value, children }) {
  const { active, baseId } = useTabs();
  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${value}`}
      aria-labelledby={`${baseId}-tab-${value}`}
      hidden={active !== value}
    >
      {children}
    </div>
  );
}

Tabs.List = List;
Tabs.Tab = Tab;
Tabs.Panel = Panel;

export default function Q82CompoundTabs() {
  const [plan, setPlan] = useState('free');
  return (
    <main className="app mc">
      <h1>Compound tabs</h1>

      <h2>Uncontrolled</h2>
      <Tabs defaultValue="profile">
        <Tabs.List label="Settings">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="billing">Billing</Tabs.Tab>
          <Tabs.Tab value="team">Team</Tabs.Tab>
        </Tabs.List>
        <hr /> {/* anything can go between the parts */}
        <Tabs.Panel value="profile">Profile settings</Tabs.Panel>
        <Tabs.Panel value="billing">Billing settings</Tabs.Panel>
        <Tabs.Panel value="team">Team settings</Tabs.Panel>
      </Tabs>

      <h2>Controlled</h2>
      <Tabs value={plan} onChange={setPlan}>
        <Tabs.List label="Plan">
          <Tabs.Tab value="free">Free</Tabs.Tab>
          <Tabs.Tab value="pro">Pro</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <p>The parent knows the plan: {plan}</p>
    </main>
  );
}
