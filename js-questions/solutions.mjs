// JavaScript coding questions: 20 answers.
// Check them all: node --test js-questions/solutions.test.mjs

// ---------------------------------------------------------------------------
// 1. debounce: run only after calls have STOPPED for `delay` ms (search box)
//
// Input:  const search = debounce(console.log, 300);
//         search('r'); search('re'); search('react');   // typed quickly
// Output: 'react'   (once, 300ms after the last call)
// ---------------------------------------------------------------------------
export function debounce(fn, delay) {
  let timer;
  function debounced(...args) {
    clearTimeout(timer); // every new call restarts the wait
    timer = setTimeout(() => fn.apply(this, args), delay);
  }
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

// ---------------------------------------------------------------------------
// 2. throttle: run at most once per `limit` ms (scroll, resize)
//    Runs the first call now, and the latest skipped call when the window ends.
//
// Input:  const onScroll = throttle(console.log, 1000);
//         onScroll(1); onScroll(2); onScroll(3);   // all at once
// Output: 1 (immediately), 3 (after 1000ms); 2 is skipped
// ---------------------------------------------------------------------------
export function throttle(fn, limit) {
  let waiting = false;
  let lastCall = null;

  return function throttled(...args) {
    if (waiting) {
      lastCall = { ctx: this, args }; // remember only the latest
      return;
    }
    fn.apply(this, args);
    waiting = true;
    setTimeout(() => {
      waiting = false;
      if (lastCall) {
        const { ctx, args } = lastCall;
        lastCall = null;
        throttled.apply(ctx, args); // also starts the next window
      }
    }, limit);
  };
}

// ---------------------------------------------------------------------------
// 3. Promise.all: results in INPUT order, reject on the first failure
//
// Input:  await promiseAll([Promise.resolve(1), 2, Promise.resolve(3)])
// Output: [1, 2, 3]
// Input:  await promiseAll([Promise.resolve(1), Promise.reject('failed')])
// Output: rejects with 'failed'
// ---------------------------------------------------------------------------
export function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const items = [...iterable];
    const results = new Array(items.length);
    let done = 0;
    if (items.length === 0) return resolve(results);

    items.forEach((item, i) => {
      // Promise.resolve lets plain values work too
      Promise.resolve(item).then((value) => {
        results[i] = value; // by index, not push: finish order can differ
        if (++done === items.length) resolve(results);
      }, reject);
    });
  });
}

// ---------------------------------------------------------------------------
// 4. Promise.race: first to SETTLE wins, whether it resolves or rejects
//    Only the first resolve/reject counts. An empty input stays pending.
//
// Input:  const slow = new Promise((r) => setTimeout(r, 500, 'slow'));
//         const fast = new Promise((r) => setTimeout(r, 100, 'fast'));
//         await promiseRace([slow, fast])
// Output: 'fast'
// ---------------------------------------------------------------------------
export function promiseRace(iterable) {
  return new Promise((resolve, reject) => {
    for (const item of iterable) Promise.resolve(item).then(resolve, reject);
  });
}

// ---------------------------------------------------------------------------
// 5. Deep clone: WeakMap handles circular references
//    In production: structuredClone(value) (it throws on functions)
//
// Input:  const user = { name: 'Sam', address: { city: 'Pune' } };
//         const copy = deepClone(user);
//         copy.address.city = 'Delhi';
// Output: user.address.city -> 'Pune'   (original unchanged)
//         copy.address.city -> 'Delhi'
// ---------------------------------------------------------------------------
export function deepClone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (value instanceof Date) return new Date(value);
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);

  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    value.forEach((v, k) => copy.set(deepClone(k, seen), deepClone(v, seen)));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    value.forEach((v) => copy.add(deepClone(v, seen)));
    return copy;
  }

  const copy = Array.isArray(value)
    ? new Array(value.length)
    : Object.create(Object.getPrototypeOf(value));
  seen.set(value, copy); // save BEFORE recursing, or cycles never end
  for (const key of Object.keys(value)) copy[key] = deepClone(value[key], seen);
  return copy;
}

// ---------------------------------------------------------------------------
// 6. Flatten a nested array
//
// Input:  flattenArray([1, [2, [3, [4]]]])
// Output: [1, 2, 3, 4]
// Input:  flattenArray([1, [2, [3, [4]]]], 1)
// Output: [1, 2, [3, [4]]]
// ---------------------------------------------------------------------------
export function flattenArray(arr, depth = Infinity) {
  const result = [];
  for (const item of arr) {
    if (Array.isArray(item) && depth > 0) {
      for (const inner of flattenArray(item, depth - 1)) result.push(inner);
    } else {
      result.push(item);
    }
  }
  return result;
}

// Follow-up "without recursion": use a stack
export function flattenIterative(arr) {
  const stack = [...arr];
  const result = [];
  while (stack.length) {
    const item = stack.pop();
    if (Array.isArray(item)) for (const inner of item) stack.push(inner);
    else result.push(item);
  }
  return result.reverse(); // pop reads from the end
}

// ---------------------------------------------------------------------------
// 7. Flatten an object: { a: { b: 1 }, c: [2] } -> { 'a.b': 1, 'c.0': 2 }
//
// Input:  flattenObject({ user: { name: 'Sam', address: { city: 'Pune' } }, tags: ['a', 'b'] })
// Output: { 'user.name': 'Sam', 'user.address.city': 'Pune', 'tags.0': 'a', 'tags.1': 'b' }
// ---------------------------------------------------------------------------
export function flattenObject(obj, prefix = '', result = {}) {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const isNested =
      (Array.isArray(value) ||
        Object.prototype.toString.call(value) === '[object Object]') &&
      Object.keys(value).length > 0; // keep empty {} and [] as values
    if (isNested) flattenObject(value, path, result);
    else result[path] = value;
  }
  return result;
}

// ---------------------------------------------------------------------------
// 8. groupBy: accepts a property name or a function
//    Modern built-in: Object.groupBy(arr, fn)
//
// Input:  groupBy([{ n: 'Sam', dept: 'IT' }, { n: 'Ana', dept: 'HR' }, { n: 'Raj', dept: 'IT' }], 'dept')
// Output: { IT: [{ n: 'Sam', dept: 'IT' }, { n: 'Raj', dept: 'IT' }], HR: [{ n: 'Ana', dept: 'HR' }] }
// ---------------------------------------------------------------------------
export function groupBy(arr, keyOrFn) {
  const getKey = typeof keyOrFn === 'function' ? keyOrFn : (x) => x[keyOrFn];
  // No prototype, so a key like 'constructor' is safe
  const groups = Object.create(null);
  for (const item of arr) {
    const key = getKey(item);
    (groups[key] ??= []).push(item);
  }
  return groups;
}

// ---------------------------------------------------------------------------
// 9. map, filter, reduce
//    In an interview you may write Array.prototype.myMap and use `this` as arr.
//    `i in arr` skips holes in sparse arrays, like the built-ins do.
//
// Input:  myMap([1, 2, 3], (x) => x * 2)
// Output: [2, 4, 6]
// Input:  myFilter([1, 2, 3, 4], (x) => x % 2 === 0)
// Output: [2, 4]
// Input:  myReduce([1, 2, 3, 4], (acc, x) => acc + x, 0)
// Output: 10
// ---------------------------------------------------------------------------
export function myMap(arr, cb, thisArg) {
  const result = new Array(arr.length);
  for (let i = 0; i < arr.length; i++) {
    if (i in arr) result[i] = cb.call(thisArg, arr[i], i, arr);
  }
  return result;
}

export function myFilter(arr, cb, thisArg) {
  const result = [];
  for (let i = 0; i < arr.length; i++) {
    if (i in arr && cb.call(thisArg, arr[i], i, arr)) result.push(arr[i]);
  }
  return result;
}

// Rest args show whether an initial value was passed, even if it's undefined
export function myReduce(arr, cb, ...initial) {
  let i = 0;
  let acc;
  if (initial.length > 0) {
    acc = initial[0];
  } else {
    while (i < arr.length && !(i in arr)) i++;
    if (i >= arr.length) {
      throw new TypeError('Reduce of empty array with no initial value');
    }
    acc = arr[i++];
  }
  for (; i < arr.length; i++) {
    if (i in arr) acc = cb(acc, arr[i], i, arr);
  }
  return acc;
}

// ---------------------------------------------------------------------------
// 10. Currying: add(1)(2)(3), add(1, 2)(3) and add(1, 2, 3) all work
//     fn.length doesn't count default or rest parameters.
//
// Input:  const add = curry((a, b, c) => a + b + c);
//         add(1)(2)(3); add(1, 2)(3); add(1, 2, 3);
// Output: 6, 6, 6
// ---------------------------------------------------------------------------
export function curry(fn) {
  return function curried(...args) {
    if (args.length >= fn.length) return fn.apply(this, args);
    return function (...more) {
      return curried.apply(this, [...args, ...more]);
    };
  };
}

// Follow-up "infinite currying": sum(1)(2)(3)() -> 6
export const sum = (a) => (b) => (b === undefined ? a : sum(a + b));

// ---------------------------------------------------------------------------
// 11. Memoize: cache results by arguments
//     JSON keys fail for functions and circular objects, so allow a custom key.
//     The cache has no size limit: use an LRU (Q12) to bound it.
//
// Input:  const square = memoize((n) => { console.log('computing'); return n * n; });
//         square(4); square(4);
// Output: 16, 16   ('computing' is logged only once)
// ---------------------------------------------------------------------------
export function memoize(fn, getKey = (...args) => JSON.stringify(args)) {
  const cache = new Map();
  return function (...args) {
    const key = getKey(...args);
    if (cache.has(key)) return cache.get(key); // has(): undefined is cacheable
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
}

// ---------------------------------------------------------------------------
// 12. LRU cache: O(1) get and put
//     Map keeps insertion order, so the first key is the least recently used.
//     If Map order isn't allowed: hash map + doubly linked list.
//
// Input:  const lru = new LRUCache(2);
//         lru.put('a', 1); lru.put('b', 2);
//         lru.get('a');      // 1, and 'a' is now the most recent
//         lru.put('c', 3);   // full, so 'b' is removed
//         lru.get('b'); lru.get('a'); lru.get('c');
// Output: undefined, 1, 3
// ---------------------------------------------------------------------------
export class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  get(key) {
    if (!this.cache.has(key)) return undefined; // LeetCode wants -1
    const value = this.cache.get(key);
    this.cache.delete(key); // delete + set moves it to the newest end
    this.cache.set(key, value);
    return value;
  }

  put(key, value) {
    this.cache.delete(key);
    this.cache.set(key, value);
    if (this.cache.size > this.capacity) {
      this.cache.delete(this.cache.keys().next().value);
    }
  }
}

// ---------------------------------------------------------------------------
// 13. Retry with exponential backoff + jitter
//     Retry network errors, 429 and 5xx, not other 4xx. fetch doesn't reject
//     on HTTP errors, so fn must throw when !res.ok.
//
// Input:  let calls = 0;
//         const api = async () => {
//           if (++calls < 3) throw new Error('500');
//           return 'data';
//         };
//         await retry(api, { retries: 3 })
// Output: 'data'   (calls is 3: two failures, then success)
// ---------------------------------------------------------------------------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function retry(
  fn,
  { retries = 3, baseDelay = 300, shouldRetry = () => true } = {}
) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(); // await is needed for catch to see the rejection
    } catch (error) {
      if (attempt >= retries || !shouldRetry(error)) throw error;
      const backoff = baseDelay * 2 ** attempt; // 300, 600, 1200...
      await sleep(backoff + Math.random() * baseDelay); // jitter spreads clients
    }
  }
}

// ---------------------------------------------------------------------------
// 14. Concurrency limiter: at most `limit` tasks at once, results in order
//     Tasks are FUNCTIONS: an existing promise has already started.
//
// Input:  const task = (id, ms) => () => new Promise((r) => setTimeout(r, ms, id));
//         await runWithLimit([task('A', 300), task('B', 100), task('C', 100)], 2)
// Output: ['A', 'B', 'C']   (A and B start together; C starts when B finishes)
// ---------------------------------------------------------------------------
export async function runWithLimit(tasks, limit) {
  const results = new Array(tasks.length);
  let next = 0;

  // Each worker takes the next task as soon as it is free
  async function worker() {
    while (next < tasks.length) {
      const i = next++; // safe: no await between the check and the increment
      results[i] = await tasks[i]();
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, worker)
  );
  return results;
}

// ---------------------------------------------------------------------------
// 15. Event emitter / pub-sub
//
// Input:  const bus = new EventEmitter();
//         const off = bus.on('login', (name) => console.log('Hi', name));
//         bus.emit('login', 'Sam');
//         off();
//         bus.emit('login', 'Ana');
// Output: 'Hi Sam'   (nothing for Ana: already unsubscribed)
// ---------------------------------------------------------------------------
export class EventEmitter {
  #events = new Map(); // event -> Set of handlers

  on(event, handler) {
    if (!this.#events.has(event)) this.#events.set(event, new Set());
    this.#events.get(event).add(handler);
    return () => this.off(event, handler); // handy for useEffect cleanup
  }

  once(event, handler) {
    const off = this.on(event, (...args) => {
      off();
      handler(...args);
    });
    return off;
  }

  off(event, handler) {
    this.#events.get(event)?.delete(handler);
  }

  emit(event, ...args) {
    // Copy, so handlers can subscribe/unsubscribe while we loop
    [...(this.#events.get(event) ?? [])].forEach((handler) => handler(...args));
  }
}

// ---------------------------------------------------------------------------
// 16. call, apply, bind
//     Trick: obj.fn() sets `this` to obj, so attach fn to the object briefly.
//     In an interview: Function.prototype.myCall, with `this` as fn.
//
// Input:  function greet(hi, mark) { return `${hi} ${this.name}${mark}`; }
//         const user = { name: 'Sam' };
//         myCall(greet, user, 'Hello', '!');
//         myApply(greet, user, ['Hello', '!']);
//         myBind(greet, user, 'Hello')('!');
// Output: 'Hello Sam!' for all three
// ---------------------------------------------------------------------------
export function myCall(fn, context, ...args) {
  const target = context == null ? globalThis : Object(context);
  const key = Symbol(); // can't clash with an existing property
  target[key] = fn;
  try {
    return target[key](...args);
  } finally {
    delete target[key];
  }
}

export function myApply(fn, context, args) {
  return myCall(fn, context, ...(args ?? []));
}

export function myBind(fn, context, ...preset) {
  return function bound(...args) {
    // new bound() ignores the bound context
    if (new.target) return new fn(...preset, ...args);
    return myCall(fn, context, ...preset, ...args);
  };
}

// ---------------------------------------------------------------------------
// 17. Dedupe objects. new Set(arr) fails: it compares references.
//
// Input:  uniqueBy([{ id: 1, n: 'Sam' }, { id: 2, n: 'Ana' }, { id: 1, n: 'Sam' }], (u) => u.id)
// Output: [{ id: 1, n: 'Sam' }, { id: 2, n: 'Ana' }]
// Input:  uniqueDeep([{ a: { b: 1 } }, { a: { b: 1 } }, { a: { b: 2 } }])
// Output: [{ a: { b: 1 } }, { a: { b: 2 } }]
// ---------------------------------------------------------------------------
// By key, O(n), keeps the first: uniqueBy(users, (u) => u.id)
export function uniqueBy(arr, getKey) {
  const seen = new Set();
  return arr.filter((item) => {
    const key = getKey(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// No unique key: compare whole objects, O(n^2)
export function uniqueDeep(arr) {
  const result = [];
  for (const item of arr) {
    if (!result.some((r) => deepEqual(r, item))) result.push(item);
  }
  return result;
}

// ---------------------------------------------------------------------------
// 18. Deep equality
//     Not handled: circular references, and Sets compare members by reference.
//
// Input:  deepEqual({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 })
// Output: true   (key order doesn't matter)
// Input:  deepEqual({ a: 1 }, { a: '1' })
// Output: false
// ---------------------------------------------------------------------------
export function deepEqual(a, b) {
  if (a === b || Object.is(a, b)) return true; // Object.is: NaN equals NaN
  if (a === null || b === null) return false;
  if (typeof a !== 'object' || typeof b !== 'object') return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;

  if (a instanceof Date) return Object.is(a.getTime(), b.getTime());
  if (a instanceof RegExp) return String(a) === String(b);
  if (a instanceof Map) {
    return (
      a.size === b.size &&
      [...a].every(([k, v]) => b.has(k) && deepEqual(v, b.get(k)))
    );
  }
  if (a instanceof Set) {
    return a.size === b.size && [...a].every((v) => b.has(v));
  }

  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  // hasOwn: { a: undefined } is not equal to { b: undefined }
  return keys.every((k) => Object.hasOwn(b, k) && deepEqual(a[k], b[k]));
}

// ---------------------------------------------------------------------------
// 19. Priority scheduler: higher number first, ties in the order added
//     Sorted insert is O(n). With many tasks use a binary heap, O(log n).
//
// Input:  const scheduler = new PriorityScheduler();
//         scheduler.add(() => console.log('low'), 1);
//         scheduler.add(() => console.log('high'), 10);
//         scheduler.add(() => console.log('medium'), 5);
// Output: high, medium, low
// ---------------------------------------------------------------------------
export class PriorityScheduler {
  #queue = [];
  #running = 0;

  constructor(concurrency = 1) {
    this.concurrency = concurrency;
  }

  add(task, priority = 0) {
    return new Promise((resolve, reject) => {
      const job = { task, priority, resolve, reject };
      const i = this.#queue.findIndex((j) => j.priority < priority);
      if (i === -1) this.#queue.push(job);
      else this.#queue.splice(i, 0, job);
      // Start after the current code, so tasks added together get sorted first
      queueMicrotask(() => this.#runNext());
    });
  }

  async #runNext() {
    if (this.#running >= this.concurrency || !this.#queue.length) return;
    this.#running++;
    const { task, resolve, reject } = this.#queue.shift();
    try {
      resolve(await task());
    } catch (error) {
      reject(error);
    } finally {
      this.#running--;
      this.#runNext();
    }
  }
}

// ---------------------------------------------------------------------------
// 20. Async queue with cancellation
//     const { promise, cancel } = queue.add((signal) => fetch(url, { signal }))
//     Waiting task: removed. Running task: JS can't force it to stop, so it
//     must use the signal. Its slot stays busy until it really finishes.
//
// Input:  const queue = new AsyncQueue(1);
//         const job = (id) => () => new Promise((r) => setTimeout(r, 100, id));
//         const a = queue.add(job('A'));
//         const b = queue.add(job('B'));
//         b.promise.catch((e) => console.log(e.name));   // attach catch first
//         b.cancel();   // B is still waiting
//         console.log(await a.promise);
// Output: AbortError, then A   (B never runs)
// ---------------------------------------------------------------------------
export class AsyncQueue {
  #pending = [];
  #running = 0;

  constructor(concurrency = 1) {
    this.concurrency = concurrency;
  }

  add(task) {
    const controller = new AbortController();
    const { signal } = controller;

    const promise = new Promise((resolve, reject) => {
      const job = { task, signal, resolve, reject };
      signal.addEventListener('abort', () => {
        this.#pending = this.#pending.filter((j) => j !== job);
        reject(signal.reason); // an AbortError
      });
      this.#pending.push(job);
      this.#runNext();
    });

    return { promise, cancel: () => controller.abort() };
  }

  async #runNext() {
    if (this.#running >= this.concurrency || !this.#pending.length) return;
    this.#running++;
    const { task, signal, resolve, reject } = this.#pending.shift();
    try {
      resolve(await task(signal));
    } catch (error) {
      reject(error);
    } finally {
      this.#running--;
      this.#runNext();
    }
  }
}
