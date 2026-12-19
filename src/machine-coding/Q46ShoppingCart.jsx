// Q46. Shopping cart with global state
//
// Input:  add Mouse twice, add Keyboard once
// Output: Cart (3)
//         Mouse x 2 = $39.98, Keyboard x 1 = $49.99, Total $89.97
//         reducing a quantity to 0 removes the item
//
// Key points:
// - Context + useReducer: all the cart rules are in one pure, testable function
// - Store only id -> quantity. Names, prices and totals are calculated.
// - Keep money in cents: 0.1 + 0.2 !== 0.3
// Follow-up "why Redux?": every user of a context re-renders when it changes.
// Redux or Zustand selectors re-render only what uses the changed part.
import { createContext, useContext, useReducer } from 'react';

const PRODUCTS = [
  { id: 'mouse', name: 'Mouse', cents: 1999 },
  { id: 'keyboard', name: 'Keyboard', cents: 4999 },
  { id: 'monitor', name: 'Monitor', cents: 19900 },
];

const formatPrice = (cents) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });

// state: { mouse: 2, keyboard: 1 }
function cartReducer(cart, action) {
  switch (action.type) {
    case 'add':
      return { ...cart, [action.id]: (cart[action.id] ?? 0) + 1 };
    case 'decrease':
      if (cart[action.id] > 1) return { ...cart, [action.id]: cart[action.id] - 1 };
      return cartReducer(cart, { type: 'remove', id: action.id });
    case 'remove': {
      const next = { ...cart };
      delete next[action.id]; // safe: this is our copy
      return next;
    }
    case 'clear':
      return {};
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

const CartContext = createContext(null);

function CartProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, {});

  const items = PRODUCTS.filter((p) => cart[p.id]).map((p) => ({ ...p, qty: cart[p.id] }));
  const count = items.reduce((sum, i) => sum + i.qty, 0);
  const total = items.reduce((sum, i) => sum + i.qty * i.cents, 0);

  return <CartContext value={{ items, count, total, dispatch }}>{children}</CartContext>;
}

function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}

function ProductList() {
  const { dispatch } = useCart();
  return PRODUCTS.map((p) => (
    <div key={p.id} className="mc-row">
      <span style={{ flex: 1 }}>
        {p.name} {formatPrice(p.cents)}
      </span>
      <button aria-label={`Add ${p.name}`} onClick={() => dispatch({ type: 'add', id: p.id })}>
        Add
      </button>
    </div>
  ));
}

function Cart() {
  const { items, count, total, dispatch } = useCart();
  return (
    <section>
      <h2>Cart ({count})</h2>
      {items.length === 0 && <p className="mc-muted">Your cart is empty</p>}
      {items.map((i) => (
        <div key={i.id} className="mc-row">
          <span style={{ flex: 1 }}>{i.name}</span>
          <button
            aria-label={`Decrease ${i.name}`}
            onClick={() => dispatch({ type: 'decrease', id: i.id })}
          >
            -
          </button>
          <span>{i.qty}</span>
          <button
            aria-label={`Increase ${i.name}`}
            onClick={() => dispatch({ type: 'add', id: i.id })}
          >
            +
          </button>
          <span>{formatPrice(i.qty * i.cents)}</span>
          <button
            aria-label={`Remove ${i.name}`}
            onClick={() => dispatch({ type: 'remove', id: i.id })}
          >
            Remove
          </button>
        </div>
      ))}
      <p>
        <strong>Total {formatPrice(total)}</strong>
      </p>
      <button disabled={count === 0} onClick={() => dispatch({ type: 'clear' })}>
        Clear cart
      </button>
    </section>
  );
}

export default function Q46ShoppingCart() {
  return (
    <CartProvider>
      <main className="app mc">
        <h1>Shopping cart</h1>
        <ProductList />
        <Cart />
      </main>
    </CartProvider>
  );
}
