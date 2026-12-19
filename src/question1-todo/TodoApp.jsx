import { useState } from 'react';

export default function TodoApp() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState('');

  const addTodo = (e) => {
    e.preventDefault(); // stop the form from reloading the page
    if (!text.trim()) return;
    setTodos([
      ...todos,
      { id: crypto.randomUUID(), text: text.trim(), completed: false },
    ]);
    setText('');
  };

  // Never mutate state: map/filter return new arrays
  const toggleTodo = (id) =>
    setTodos(
      todos.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );

  const deleteTodo = (id) => setTodos(todos.filter((t) => t.id !== id));

  // Derived from todos, so it doesn't need its own state
  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <main className="app">
      <h1>Todos</h1>

      <form onSubmit={addTodo} className="form">
        {/* Controlled input: React state holds the value */}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What needs to be done?"
        />
        <button type="submit">Add</button>
      </form>

      <ul className="list">
        {todos.map((todo) => (
          // Stable id as key, not the array index
          <li key={todo.id} className={`item ${todo.completed ? 'done' : ''}`}>
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => toggleTodo(todo.id)}
            />
            <span className="text">{todo.text}</span>
            <button onClick={() => deleteTodo(todo.id)}>Delete</button>
          </li>
        ))}
      </ul>

      <p>{remaining} left</p>
    </main>
  );
}
