// Q43. Nested comments
//
// Input:  click Reply on "Great post", type "Agreed", click Post
// Output: "Agreed" appears indented under "Great post", at any depth
//         Delete removes the comment and all its replies
//
// Key points:
// - Recursive component for showing, recursive function for updating
// - Immutable update: build new objects, never push into `replies`
// Follow-up "thousands of comments": store them flat as { id: { text, childIds } },
// so an update is a direct lookup instead of a tree search.
import { useState } from 'react';

const INITIAL = [
  {
    id: '1',
    text: 'Great post',
    replies: [{ id: '2', text: 'Thanks!', replies: [] }],
  },
  { id: '3', text: 'What about hooks?', replies: [] },
];

const newComment = (text) => ({ id: crypto.randomUUID(), text, replies: [] });

const addReply = (comments, parentId, reply) =>
  comments.map((c) =>
    c.id === parentId
      ? { ...c, replies: [...c.replies, reply] }
      : { ...c, replies: addReply(c.replies, parentId, reply) }
  );

const removeComment = (comments, id) =>
  comments
    .filter((c) => c.id !== id)
    .map((c) => ({ ...c, replies: removeComment(c.replies, id) }));

function CommentForm({ label, onSubmit }) {
  const [text, setText] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSubmit(text.trim());
    setText('');
  };
  return (
    <form onSubmit={handleSubmit} className="mc-row">
      <input
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit">Post</button>
    </form>
  );
}

function Comment({ comment, onReply, onDelete }) {
  const [replying, setReplying] = useState(false);
  return (
    <li>
      <div className="mc-row">
        <span>{comment.text}</span>
        <button onClick={() => setReplying((r) => !r)}>Reply</button>
        <button onClick={() => onDelete(comment.id)}>Delete</button>
      </div>
      {replying && (
        <CommentForm
          label="Write a reply"
          onSubmit={(text) => {
            onReply(comment.id, text);
            setReplying(false);
          }}
        />
      )}
      {comment.replies.length > 0 && (
        <CommentList comments={comment.replies} onReply={onReply} onDelete={onDelete} />
      )}
    </li>
  );
}

function CommentList({ comments, onReply, onDelete }) {
  return (
    <ul>
      {comments.map((c) => (
        <Comment key={c.id} comment={c} onReply={onReply} onDelete={onDelete} />
      ))}
    </ul>
  );
}

export default function Q43NestedComments() {
  const [comments, setComments] = useState(INITIAL);
  return (
    <main className="app mc">
      <h1>Nested comments</h1>
      <CommentForm
        label="Write a comment"
        onSubmit={(text) => setComments((list) => [...list, newComment(text)])}
      />
      <CommentList
        comments={comments}
        onReply={(id, text) => setComments((list) => addReply(list, id, newComment(text)))}
        onDelete={(id) => setComments((list) => removeComment(list, id))}
      />
    </main>
  );
}
