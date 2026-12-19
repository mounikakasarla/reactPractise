// Q89. Token refresh with concurrent requests
//
// Input:  the access token has expired, and 3 requests go out together
// Output: all 3 get a 401 -> only ONE refresh call -> all 3 are repeated and succeed
//         if the refresh fails -> logged out once, and all 3 reject
//
// Key points:
// - Share ONE refresh promise. The first 401 creates it and the others wait for it.
//   Without this, 3 refreshes run, and servers that allow each refresh token
//   only once would log the user out.
// - A slow request can get its 401 AFTER the refresh is done. If the token has
//   changed since it was sent, just repeat it with the new token.
// - Repeat only once, or a permanent 401 loops forever
// - Keep the access token in memory and the refresh token in an httpOnly cookie
import { useRef, useState } from 'react';

function createAuthFetch({ send, getToken, refreshToken }) {
  let refreshPromise = null;

  return async function authFetch(path) {
    const usedToken = getToken();
    const response = await send(path, usedToken);
    if (response.status !== 401) return response;

    if (getToken() === usedToken) {
      // ??= : start a refresh only if none is running
      refreshPromise ??= refreshToken().finally(() => {
        refreshPromise = null;
      });
      await refreshPromise; // throws if the refresh failed
    }
    return send(path, getToken());
  };
}

// --- Fake server ---------------------------------------------------------------
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createServer(log) {
  let validToken = 'token-1';
  let count = 1;
  return {
    expireToken: () => {
      validToken = null;
    },
    async send(path, token) {
      // /messages is slow, so its 401 arrives after the refresh has finished
      await wait({ '/profile': 100, '/orders': 200, '/messages': 900 }[path]);
      const status = token !== null && token === validToken ? 200 : 401;
      log(`${path} with ${token}: ${status}`);
      return { status };
    },
    async refresh(sessionEnded) {
      log('REFRESH called');
      await wait(300);
      if (sessionEnded) throw new Error('Session ended');
      validToken = `token-${++count}`;
      return validToken;
    },
  };
}

export default function Q89TokenRefresh() {
  const [lines, setLines] = useState([]);
  const [result, setResult] = useState('');
  const [running, setRunning] = useState(false);
  const sessionEnded = useRef(false);

  // Create the server and client once
  const [client] = useState(() => {
    let token = 'token-1'; // in memory, not in localStorage
    const log = (line) => setLines((l) => [...l, line]);
    const server = createServer(log);
    const authFetch = createAuthFetch({
      send: server.send,
      getToken: () => token,
      refreshToken: async () => {
        try {
          token = await server.refresh(sessionEnded.current);
        } catch (error) {
          token = null;
          log('LOGGED OUT');
          throw error;
        }
      },
    });
    return { authFetch, expireToken: server.expireToken };
  });

  const run = async (endSession) => {
    sessionEnded.current = endSession;
    setRunning(true);
    setLines([]);
    setResult('');
    client.expireToken();
    const results = await Promise.allSettled(
      ['/profile', '/orders', '/messages'].map(client.authFetch)
    );
    const ok = results.filter((r) => r.value?.status === 200).length;
    setResult(`${ok} of 3 succeeded`);
    setRunning(false);
  };

  return (
    <main className="app mc">
      <h1>Token refresh</h1>
      <div className="mc-row">
        <button disabled={running} onClick={() => run(false)}>
          3 requests, expired token
        </button>
        <button disabled={running} onClick={() => run(true)}>
          3 requests, session ended
        </button>
      </div>
      <ol aria-label="Log">
        {lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
      <p>{result}</p>
    </main>
  );
}
