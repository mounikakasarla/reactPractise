// Q55. Real-time chat
//
// Input:  type "hello", press Enter
// Output: "hello" appears at once, marked "sending", then "sent"
//         "Bot is typing..." -> "You said: hello"
//
// Key points:
// - Open the socket in an effect and close it in the cleanup
// - Optimistic update: show the message now, confirm it when the server replies
// - Scroll to the bottom only if the user is already there,
//   so reading old messages isn't interrupted
// Follow-ups: reconnect with backoff, fetch messages missed while offline,
// mark a message "failed" if no confirmation comes, virtualize long histories.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Stands in for a server. With a real one: new WebSocket('wss://...'),
// socket.onmessage = (e) => handle(JSON.parse(e.data)), socket.send(JSON.stringify(...))
class FakeSocket {
  constructor(onEvent) {
    this.onEvent = onEvent;
    this.timers = [];
    this.later(300, { type: 'open' });
  }
  later(ms, event) {
    this.timers.push(setTimeout(() => this.onEvent(event), ms));
  }
  send({ id, text }) {
    this.later(400, { type: 'ack', id });
    this.later(600, { type: 'typing' });
    this.later(1500, {
      type: 'message',
      message: { id: crypto.randomUUID(), from: 'bot', text: `You said: ${text}` },
    });
  }
  close() {
    this.timers.forEach(clearTimeout);
  }
}

export default function Q55Chat() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const socketRef = useRef(null);
  const boxRef = useRef(null);
  const atBottom = useRef(true);

  useEffect(() => {
    const socket = new FakeSocket((event) => {
      if (event.type === 'open') setConnected(true);
      if (event.type === 'typing') setTyping(true);
      if (event.type === 'ack') {
        setMessages((list) =>
          list.map((m) => (m.id === event.id ? { ...m, status: 'sent' } : m))
        );
      }
      if (event.type === 'message') {
        setTyping(false);
        setMessages((list) => [...list, event.message]);
      }
    });
    socketRef.current = socket;
    return () => socket.close();
  }, []);

  useLayoutEffect(() => {
    if (atBottom.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [messages, typing]);

  const handleScroll = (e) => {
    const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
    atBottom.current = scrollHeight - scrollTop - clientHeight < 40;
  };

  const handleSend = (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || !connected) return;
    const message = { id: crypto.randomUUID(), from: 'me', text: trimmed, status: 'sending' };
    atBottom.current = true; // always show your own message
    setMessages((list) => [...list, message]);
    socketRef.current.send(message);
    setText('');
  };

  return (
    <main className="app mc">
      <h1>Chat</h1>
      <p className="mc-muted">{connected ? 'Connected' : 'Connecting...'}</p>
      <div ref={boxRef} className="mc-scroll" onScroll={handleScroll} tabIndex={0}>
        <div className="mc-chat" role="log" aria-label="Messages">
          {messages.map((m) => (
            <div key={m.id} className={`mc-bubble ${m.from}`}>
              {m.text} {m.status && <small className="mc-muted">{m.status}</small>}
            </div>
          ))}
          {typing && <div className="mc-muted">Bot is typing...</div>}
        </div>
      </div>
      <form onSubmit={handleSend} className="mc-row">
        <input
          style={{ flex: 1 }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message"
          aria-label="Message"
        />
        <button type="submit" disabled={!connected || !text.trim()}>
          Send
        </button>
      </form>
    </main>
  );
}
