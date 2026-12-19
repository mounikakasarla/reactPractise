// React hooks coding questions: answers 21 to 35.
// Import one into a component: import { useDebounce } from '<path>/react-hooks-questions/hooks.js';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

// ---------------------------------------------------------------------------
// Helper: always holds the latest value (the "latest ref" pattern)
// Lets an effect call the newest callback without re-subscribing every render.
// React 19.2+ has this built in: useEffectEvent.
// ---------------------------------------------------------------------------
function useLatest(value) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

// ---------------------------------------------------------------------------
// 21. useDebounce: the value updates only after it stops changing
//
// Input:  const [search, setSearch] = useState('');
//         const debounced = useDebounce(search, 500); 
//         // user types r, re, react quickly
// Output: search    -> 'r', 're', 'react'
//         debounced -> '' ... then 'react' 500ms after the last key
// ---------------------------------------------------------------------------
export function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // a new value cancels the old timer
  }, [value, delay]);

  return debounced;
}

// ---------------------------------------------------------------------------
// 22. useThrottle: the value updates at most once per `limit` ms
//
// Input:  const throttledY = useThrottle(scrollY, 200);
//         // scrollY changes every 20ms for one second
// Output: throttledY changes about 5 times, and ends on the final scrollY
// ---------------------------------------------------------------------------
export function useThrottle(value, limit) {
  const [throttled, setThrottled] = useState(value);
  const lastRun = useRef(0);

  useEffect(() => {
    // Wait only for what is LEFT of the window. Debounce waits the full delay.
    const remaining = Math.max(0, limit - (Date.now() - lastRun.current));
    const timer = setTimeout(() => {
      lastRun.current = Date.now();
      setThrottled(value);
    }, remaining);
    return () => clearTimeout(timer);
  }, [value, limit]);

  return throttled;
}

// ---------------------------------------------------------------------------
// 23. usePrevious: the value from the previous render
//     Works because effects run AFTER render, so the ref is one step behind.
//
// Input:  const [count, setCount] = useState(0);
//         const prev = usePrevious(count);
//         // click +1 twice
// Output: count 0, prev undefined  ->  count 1, prev 0  ->  count 2, prev 1
// ---------------------------------------------------------------------------
export function usePrevious(value) {
  const ref = useRef(undefined);
  useEffect(() => {
    ref.current = value;
  });
  return ref.current;
}

// Follow-up: above, an unrelated re-render makes prev equal to the current
// value. This version remembers the last DIFFERENT value.
export function usePreviousDistinct(value) {
  const [current, setCurrent] = useState(value);
  const [previous, setPrevious] = useState(undefined);
  if (!Object.is(value, current)) {
    setPrevious(current); // setting state during render is OK behind a condition
    setCurrent(value);
  }
  return previous;
}

// ---------------------------------------------------------------------------
// 24. useLocalStorage: useState that survives a reload and syncs between tabs
//     Assumes `key` doesn't change while mounted.
//
// Input:  const [theme, setTheme] = useLocalStorage('theme', 'light');
//         setTheme('dark');   // then reload the page
// Output: theme -> 'light', then 'dark', and still 'dark' after the reload
// ---------------------------------------------------------------------------
export function useLocalStorage(key, initialValue) {
  // Function initializer: read storage once, not on every render
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initialValue : JSON.parse(saved);
    } catch {
      return initialValue; // bad JSON, or storage is blocked
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage full or blocked: keep working from state
    }
  }, [key, value]);

  // The 'storage' event fires only in OTHER tabs
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key || e.newValue === null) return;
      try {
        setValue(JSON.parse(e.newValue));
      } catch {
        // ignore bad JSON from elsewhere
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]);

  return [value, setValue];
}

// ---------------------------------------------------------------------------
// 25. useFetch: data, loading, error, and abort
//     In production use TanStack Query: caching, retries, dedupe.
//
// Input:  const { data, loading, error } = useFetch('/api/users/1');
// Output: first   { data: null, loading: true, error: null }
//         success { data: { id: 1, name: 'Sam' }, loading: false, error: null }
//         404     { data: null, loading: false, error: Error('HTTP 404') }
// ---------------------------------------------------------------------------
export function useFetch(url) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      setState({ data: null, loading: true, error: null });
      try {
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`); // fetch won't throw on 404
        const data = await res.json();
        if (!signal.aborted) setState({ data, loading: false, error: null });
      } catch (error) {
        if (!signal.aborted) setState({ data: null, loading: false, error });
      }
    }
    load();

    // url changed or unmounted: an old response can't overwrite a newer one
    return () => controller.abort();
  }, [url]);

  return state;
}

// ---------------------------------------------------------------------------
// 26. useOutsideClick: close a dropdown or modal
//
// Input:  const ref = useRef(null);
//         useOutsideClick(ref, () => setOpen(false));
//         <div ref={ref}>menu</div>
// Output: click inside the menu  -> nothing
//         click anywhere else    -> setOpen(false) runs
// ---------------------------------------------------------------------------
export function useOutsideClick(ref, handler) {
  const latestHandler = useLatest(handler);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        latestHandler.current(e);
      }
    };
    document.addEventListener('pointerdown', onPointerDown); // mouse + touch
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [ref, latestHandler]);
}

// ---------------------------------------------------------------------------
// 27. useIntersectionObserver: is the element on screen?
//     `once` stops watching after the first time (lazy images).
//
// Input:  const [ref, isVisible] = useIntersectionObserver({ once: true });
//         <div ref={ref}>{isVisible && <img src={src} />}</div>
// Output: isVisible -> false, then true when the div scrolls into view
// ---------------------------------------------------------------------------
export function useIntersectionObserver({
  root = null,
  rootMargin = '0px',
  threshold = 0,
  once = false,
} = {}) {
  // State as the ref: the effect re-runs when the element appears later
  const [node, setNode] = useState(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.at(-1).isIntersecting; // the newest entry
        setIsVisible(visible);
        if (visible && once) observer.disconnect();
      },
      { root, rootMargin, threshold }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, root, rootMargin, threshold, once]);

  return [setNode, isVisible];
}

// ---------------------------------------------------------------------------
// 28. useInfiniteScroll: load more when an element at the list's end appears
//     After an error, pass hasMore: false, or it will keep retrying.
//
// Input:  const endRef = useInfiniteScroll({ loadMore, hasMore, loading });
//         <ul>{items.map(...)}</ul>
//         <div ref={endRef} />
// Output: scroll near the end -> loadMore() runs once
//         while loading, or when hasMore is false -> nothing
// ---------------------------------------------------------------------------
export function useInfiniteScroll({
  loadMore,
  hasMore,
  loading,
  rootMargin = '200px', // start early, before the user reaches the end
}) {
  const [node, setNode] = useState(null);
  const latestLoadMore = useLatest(loadMore);

  useEffect(() => {
    if (!node || !hasMore || loading) return;
    // A new observer reports once straight away. So if a short page leaves the
    // end still visible after loading, the next page loads too.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.at(-1).isIntersecting) latestLoadMore.current();
      },
      { rootMargin }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, hasMore, loading, rootMargin, latestLoadMore]);

  return setNode;
}

// ---------------------------------------------------------------------------
// 29. useWindowSize
//     Resize fires a lot: throttle it if the component is expensive.
//
// Input:  const { width, height } = useWindowSize();
//         // window goes from 1024x768 to 500x600
// Output: { width: 1024, height: 768 }  ->  { width: 500, height: 600 }
// ---------------------------------------------------------------------------
export function useWindowSize() {
  const [size, setSize] = useState({ width: 0, height: 0 }); // safe for SSR

  useLayoutEffect(() => {
    const update = () =>
      setSize({ width: window.innerWidth, height: window.innerHeight });
    update(); // before paint, so 0x0 is never seen
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return size;
}

// ---------------------------------------------------------------------------
// 30. useMediaQuery
//     useSyncExternalStore is React's hook for reading values outside React.
//
// Input:  const isMobile = useMediaQuery('(max-width: 600px)');
// Output: false on a 1024px window, true after shrinking to 500px
// ---------------------------------------------------------------------------
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query]
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false // value during server rendering
  );
}

// ---------------------------------------------------------------------------
// 31. useAsync: run any async function on demand (save, delete, login)
//
// Input:  const { run, data, error, loading } = useAsync(saveUser);
//         <button disabled={loading} onClick={() => run({ name: 'Sam' })}>
// Output: before  { data: null, error: null, loading: false }
//         running { data: null, error: null, loading: true }
//         success { data: { id: 1, name: 'Sam' }, error: null, loading: false }
//         failure { data: null, error: Error('Save failed'), loading: false }
// ---------------------------------------------------------------------------
export function useAsync(asyncFn) {
  const [state, setState] = useState({ data: null, error: null, loading: false });
  const latestFn = useLatest(asyncFn);
  const lastCallId = useRef(0);

  const run = useCallback(
    async (...args) => {
      const callId = ++lastCallId.current;
      setState({ data: null, error: null, loading: true });
      try {
        const data = await latestFn.current(...args);
        // Ignore this result if a newer call has started
        if (callId === lastCallId.current) {
          setState({ data, error: null, loading: false });
        }
      } catch (error) {
        if (callId === lastCallId.current) {
          setState({ data: null, error, loading: false });
        }
      }
    },
    [latestFn]
  );

  return { ...state, run };
}

// ---------------------------------------------------------------------------
// 32. useUndoRedo: past, present and future in ONE state object
//     For long sessions, cap the history: past.slice(-100).
//
// Input:  const { value, set, undo, redo } = useUndoRedo('');
//         set('a'); set('ab'); undo(); redo(); undo(); set('ax'); redo();
// Output: value -> 'a', 'ab', 'a', 'ab', 'a', 'ax', 'ax'
//         // the last redo does nothing: a new change clears the future
// ---------------------------------------------------------------------------
export function useUndoRedo(initialValue) {
  const [history, setHistory] = useState({
    past: [],
    present: initialValue,
    future: [],
  });

  const set = useCallback((next) => {
    setHistory(({ past, present, future }) => {
      const value = typeof next === 'function' ? next(present) : next;
      if (Object.is(value, present)) return { past, present, future };
      return { past: [...past, present], present: value, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      return {
        past: h.past.slice(0, -1),
        present: h.past.at(-1),
        future: [h.present, ...h.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      return {
        past: [...h.past, h.present],
        present: h.future[0],
        future: h.future.slice(1),
      };
    });
  }, []);

  return {
    value: history.present,
    set,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

// ---------------------------------------------------------------------------
// 33. useEventListener: listens on window, or on a ref's element
//     The element must exist when the component mounts.
//
// Input:  useEventListener('keydown', (e) => console.log(e.key));
//         // press Escape
// Output: 'Escape'   (the listener is removed on unmount)
// ---------------------------------------------------------------------------
export function useEventListener(type, handler, targetRef) {
  const latestHandler = useLatest(handler);

  useEffect(() => {
    const target = targetRef ? targetRef.current : window;
    if (!target) return;
    const listener = (e) => latestHandler.current(e);
    target.addEventListener(type, listener);
    return () => target.removeEventListener(type, listener);
  }, [type, targetRef, latestHandler]);
}

// ---------------------------------------------------------------------------
// 34. useInterval: no stale closure, and delay = null pauses
//     A plain setInterval(() => setCount(count + 1)) in useEffect(..., [])
//     sticks at 1, because it only ever sees the first count.
//
// Input:  useInterval(() => setCount(count + 1), running ? 1000 : null);
// Output: count -> 0, 1, 2, 3 (one per second), stops when running is false
// ---------------------------------------------------------------------------
export function useInterval(callback, delay) {
  const latestCallback = useLatest(callback);

  useEffect(() => {
    if (delay === null) return;
    const id = setInterval(() => latestCallback.current(), delay);
    return () => clearInterval(id);
  }, [delay, latestCallback]);
}

// ---------------------------------------------------------------------------
// 35. useForm: reusable form validation
//     `validate` gets all the values and returns { field: message }.
//     Errors are calculated from values, not stored, so they can't go stale.
//
// Input:  const form = useForm({
//           initialValues: { email: '' },
//           validate: (v) => (v.email.includes('@') ? {} : { email: 'Invalid email' }),
//           onSubmit: (values) => console.log(values),
//         });
//         <form onSubmit={form.handleSubmit}>
//           <input name="email" value={form.values.email}
//                  onChange={form.handleChange} onBlur={form.handleBlur} />
//           {form.errors.email}
//         </form>
// Output: page opens              -> no error shown yet
//         type 'sam', leave field -> 'Invalid email'
//         submit                  -> blocked, onSubmit not called
//         type 'sam@x.com', submit -> { email: 'sam@x.com' }
// ---------------------------------------------------------------------------
export function useForm({ initialValues, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const allErrors = validate(values);
  const isValid = Object.keys(allErrors).length === 0;
  // Show an error only after the user has visited that field
  const errors = Object.fromEntries(
    Object.entries(allErrors).filter(([name]) => touched[name])
  );

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((t) => ({ ...t, [name]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Mark every field as touched, so all errors show
    setTouched(Object.fromEntries(Object.keys(values).map((k) => [k, true])));
    if (!isValid || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      setSubmitError(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setValues(initialValues);
    setTouched({});
    setSubmitError(null);
  };

  return {
    values,
    errors,
    isValid,
    isSubmitting,
    submitError,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
  };
}
