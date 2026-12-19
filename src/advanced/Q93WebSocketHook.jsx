// Q93. WebSocket hook with reconnection
//
// Input:  const { status, send, reconnect } = useWebSocket(url, { onMessage });
// Output: connecting -> open
//         connection drops -> reconnecting (waits 0.5s, 1s, 2s, 4s...) -> open
//         messages sent while offline are kept and sent after reconnecting
//         too many failures -> closed, until you call reconnect()
//
// Key points:
// - Exponential backoff, so a broken server isn't flooded.
//   Jitter (a random extra), so all the users don't return at the same moment.
// - Reset the retry count only after a successful open
// - On unmount: mark it as stopped, or closing the socket would start a reconnect
// - onMessage goes in a ref, so a new function doesn't reopen the connection
// Follow-ups: a ping every 30s finds dead connections that never fire onclose;
// after reconnecting, ask the server for the messages you missed.
import { useCallback, useEffect, useRef, useState } from 'react';

function useWebSocket(url, { onMessage, maxRetries = 5, baseDelay = 500, SocketClass } = {}) {
  const [status, setStatus] = useState('connecting');
  const [attempt, setAttempt] = useState(0); // changes on reconnect(), to run the effect again
  const socketRef = useRef(null);
  const queueRef = useRef([]);
  const latestOnMessage = useRef(onMessage);

  useEffect(() => {
    latestOnMessage.current = onMessage;
  });

  useEffect(() => {
    const Socket = SocketClass ?? WebSocket; // a fake one can be passed in tests
    let retries = 0;
    let timer;
    let stopped = false;

    function connect() {
      const socket = new Socket(url);
      socketRef.current = socket;

      socket.onopen = () => {
        if (stopped) return;
        retries = 0;
        setStatus('open');
        queueRef.current.forEach((message) => socket.send(message));
        queueRef.current = [];
      };
      socket.onmessage = (event) => {
        if (!stopped) latestOnMessage.current?.(event.data);
      };
      // onerror is always followed by onclose, so one handler is enough
      socket.onclose = () => {
        if (stopped) return;
        if (retries >= maxRetries) return setStatus('closed');
        setStatus('reconnecting');
        const backoff = Math.min(baseDelay * 2 ** retries, 30_000);
        retries++;
        timer = setTimeout(connect, backoff + Math.random() * baseDelay);
      };
    }

    setStatus('connecting');
    connect();

    return () => {
      stopped = true;
      clearTimeout(timer);
      socketRef.current.close();
    };
  }, [url, maxRetries, baseDelay, SocketClass, attempt]);

  const send = useCallback((message) => {
    const socket = socketRef.current;
    if (socket?.readyState === 1) socket.send(message); // 1 = OPEN
    else queueRef.current.push(message);
  }, []);

  const reconnect = useCallback(() => setAttempt((a) => a + 1), []);

  return { status, send, reconnect };
}

// --- Fake server: echoes messages, and can be switched off ----------------------
const server = { up: true, sockets: new Set() };

class FakeSocket {
  constructor() {
    this.readyState = 0;
    setTimeout(() => {
      if (this.readyState !== 0) return;
      if (!server.up) return this.close();
      this.readyState = 1;
      server.sockets.add(this);
      this.onopen();
    }, 200);
  }
  send(message) {
    setTimeout(() => {
      if (this.readyState === 1) this.onmessage({ data: `echo: ${message}` });
    }, 100);
  }
  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    server.sockets.delete(this);
    setTimeout(() => this.onclose(), 0);
  }
}

export default function Q93WebSocketHook() {
  const [messages, setMessages] = useState([]);
  const [serverUp, setServerUp] = useState(true);
  const count = useRef(0);
  const { status, send, reconnect } = useWebSocket('wss://demo', {
    SocketClass: FakeSocket, // remove this line to use a real server
    maxRetries: 3,
    baseDelay: 300,
    onMessage: (message) => setMessages((list) => [...list, message]),
  });

  // Switch the server back on when leaving the page
  useEffect(() => () => void (server.up = true), []);

  const toggleServer = () => {
    server.up = !serverUp;
    setServerUp(!serverUp);
    if (!server.up) [...server.sockets].forEach((socket) => socket.close());
  };

  return (
    <main className="app mc">
      <h1>WebSocket hook</h1>
      <p>
        Status: <strong>{status}</strong>
      </p>
      <div className="mc-row">
        <button onClick={() => send(`message ${++count.current}`)}>Send message</button>
        <button onClick={toggleServer}>{serverUp ? 'Stop server' : 'Start server'}</button>
        {status === 'closed' && <button onClick={reconnect}>Reconnect</button>}
      </div>
      <ul aria-label="Messages">
        {messages.map((m, i) => (
          <li key={i}>{m}</li>
        ))}
      </ul>
    </main>
  );
}
