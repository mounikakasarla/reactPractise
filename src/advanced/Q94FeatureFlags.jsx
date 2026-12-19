// Q94. Feature-flag-driven UI
//
// Input:  <Feature name="newCheckout" fallback={<OldCheckout />}>
//           <NewCheckout />
//         </Feature>
// Output: flag at 50% -> about half of the users see the new checkout,
//         and the same user always sees the same version
//         switch the flag off -> everyone is back on the old one, without a deploy
//
// Key points:
// - Rollout by hashing flag + user id. Math.random() would change on every visit.
// - Include the flag name in the hash, or the same users get every experiment first
// - Unknown flag or failed request -> off. The safe path must be the default.
// - Wait for the flags before rendering, so the UI doesn't switch while loading
// - Delete old flags: every flag doubles the number of versions to test
// - Flags are not security: the browser can change them
// In production: LaunchDarkly, Unleash, or your own endpoint.
import { createContext, useContext, useEffect, useState } from 'react';

// Same text -> same number from 0 to 99 (FNV-1a hash)
function getBucket(text) {
  let hash = 2166136261;
  for (const char of text) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) % 100;
}

function isEnabled(flags, name, userId) {
  const flag = flags[name];
  if (!flag?.enabled) return false;
  return getBucket(`${name}:${userId}`) < (flag.rollout ?? 100);
}

const FlagContext = createContext(null);

function useFlag(name) {
  const { flags, userId } = useContext(FlagContext);
  return isEnabled(flags, name, userId);
}

function Feature({ name, fallback = null, children }) {
  return useFlag(name) ? children : fallback;
}

// Fake API
async function fetchFlags() {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return {
    newCheckout: { enabled: true, rollout: 50 },
    banner: { enabled: true },
  };
}

function Shop() {
  return (
    <section className="mc-card" aria-label="Shop">
      <Feature name="banner">
        <p>🎉 Sale this week</p>
      </Feature>
      <Feature name="newCheckout" fallback={<button>Old checkout</button>}>
        <button>New one-click checkout</button>
      </Feature>
      <Feature name="notCreatedYet">
        <p>Nobody sees this</p>
      </Feature>
    </section>
  );
}

const USERS = Array.from({ length: 1000 }, (_, i) => `user-${i + 1}`);

export default function Q94FeatureFlags() {
  const [flags, setFlags] = useState(null);
  const [userId, setUserId] = useState('user-1');

  useEffect(() => {
    let ignore = false;
    fetchFlags()
      .catch(() => ({})) // request failed: everything off
      .then((result) => {
        if (!ignore) setFlags(result);
      });
    return () => {
      ignore = true;
    };
  }, []);

  if (!flags) {
    return (
      <main className="app mc">
        <h1>Feature flags</h1>
        <p>Loading...</p>
      </main>
    );
  }

  const { enabled, rollout } = flags.newCheckout;
  const updateCheckout = (change) =>
    setFlags((f) => ({ ...f, newCheckout: { ...f.newCheckout, ...change } }));
  const share = USERS.filter((u) => isEnabled(flags, 'newCheckout', u)).length / 10;

  return (
    <FlagContext value={{ flags, userId }}>
      <main className="app mc">
        <h1>Feature flags</h1>
        <label className="mc-field">
          User
          <select value={userId} onChange={(e) => setUserId(e.target.value)}>
            {USERS.slice(0, 8).map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <Shop />
        <h2>Admin</h2>
        <label>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => updateCheckout({ enabled: e.target.checked })}
          />{' '}
          New checkout enabled
        </label>
        <label className="mc-field">
          Rollout: {rollout}%
          <input
            type="range"
            step="10"
            value={rollout}
            onChange={(e) => updateCheckout({ rollout: Number(e.target.value) })}
          />
        </label>
        <p>{share}% of 1,000 users see the new checkout</p>
      </main>
    </FlagContext>
  );
}
