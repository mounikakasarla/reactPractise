import test from 'node:test';
import assert from 'node:assert/strict';
import * as s from './solutions.mjs';

const eq = assert.deepEqual;
const wait = (ms, v) => new Promise((r) => setTimeout(r, ms, v));
const fail = (ms, m) => wait(ms).then(() => { throw new Error(m); });

test('1 debounce', async () => {
  const calls = [];
  const d = s.debounce((x) => calls.push(x), 30);
  d(1); d(2); d(3);
  eq(calls, []);
  await wait(80);
  eq(calls, [3]);
  d(4); d.cancel();
  await wait(80);
  eq(calls, [3]);
});

test('2 throttle', async () => {
  const calls = [];
  const t = s.throttle((x) => calls.push(x), 30);
  t(1); t(2); t(3);
  eq(calls, [1]);
  await wait(120);
  eq(calls, [1, 3]);
  t(4);
  eq(calls, [1, 3, 4]);
});

test('3 promiseAll', async () => {
  eq(await s.promiseAll([wait(30, 'a'), 'b', wait(5, 'c')]), ['a', 'b', 'c']);
  eq(await s.promiseAll([]), []);
  await assert.rejects(s.promiseAll([wait(5), fail(1, 'x')]), /x/);
});

test('4 promiseRace', async () => {
  eq(await s.promiseRace([wait(60, 'slow'), wait(5, 'fast')]), 'fast');
  await assert.rejects(s.promiseRace([wait(60), fail(5, 'x')]), /x/);
});

test('5 deepClone', () => {
  const o = { d: new Date(0), r: /a/gi, m: new Map([['k', { z: 1 }]]), s: new Set([1]), a: [1, { b: 2 }], f() {} };
  o.self = o;
  const c = s.deepClone(o);
  eq(c, o);
  assert.notEqual(c, o);
  assert.equal(c.self, c);
  assert.notEqual(c.a[1], o.a[1]);
  assert.notEqual(c.m.get('k'), o.m.get('k'));
});

test('6 flatten array', () => {
  const a = [1, [2, [3, [4]], []], 5];
  eq(s.flattenArray(a), [1, 2, 3, 4, 5]);
  eq(s.flattenArray(a, 1), a.flat(1));
  eq(s.flattenIterative(a), [1, 2, 3, 4, 5]);
});

test('7 flatten object', () => {
  const d = new Date(0);
  eq(s.flattenObject({ a: { b: { c: 1 } }, l: [2, { x: 3 }], n: null, e: {}, d }),
    { 'a.b.c': 1, 'l.0': 2, 'l.1.x': 3, n: null, e: {}, d });
});

test('8 groupBy', () => {
  eq({ ...s.groupBy([{ t: 'a' }, { t: 'constructor' }, { t: 'a' }], 't') },
    { a: [{ t: 'a' }, { t: 'a' }], constructor: [{ t: 'constructor' }] });
  eq({ ...s.groupBy([1, 2, 3], (n) => (n % 2 ? 'odd' : 'even')) }, { odd: [1, 3], even: [2] });
});

test('9 map/filter/reduce', () => {
  const sparse = [1, , 3];
  eq(s.myMap(sparse, (x) => x * 2), sparse.map((x) => x * 2));
  eq(s.myFilter(sparse, () => true), [1, 3]);
  eq(s.myReduce([1, 2, 3], (a, b) => a + b), 6);
  eq(s.myReduce([], (a, b) => a + b, 0), 0);
  eq(s.myReduce([1], (a) => a, undefined), undefined);
  assert.throws(() => s.myReduce([], () => {}), TypeError);
});

test('10 curry', () => {
  const add = s.curry((a, b, c) => a + b + c);
  eq([add(1)(2)(3), add(1, 2)(3), add(1, 2, 3)], [6, 6, 6]);
  eq(s.sum(1)(2)(3)(), 6);
});

test('11 memoize', () => {
  let n = 0;
  const f = s.memoize((a, b) => { n++; return a + b; });
  eq([f(1, 2), f(1, 2), f(2, 1), n], [3, 3, 3, 2]);
});

test('12 LRU', () => {
  const c = new s.LRUCache(2);
  c.put('a', 1); c.put('b', 2); c.get('a'); c.put('c', 3);
  eq([c.get('a'), c.get('b'), c.get('c')], [1, undefined, 3]);
});

test('13 retry', async () => {
  let n = 0;
  eq(await s.retry(async () => { if (++n < 3) throw new Error('x'); return 'ok'; }, { baseDelay: 1 }), 'ok');
  eq(n, 3);
  n = 0;
  await assert.rejects(s.retry(() => { n++; throw new Error('x'); }, { retries: 2, baseDelay: 1 }));
  eq(n, 3);
  n = 0;
  await assert.rejects(s.retry(() => { n++; throw new Error('x'); }, { shouldRetry: () => false }));
  eq(n, 1);
});

test('14 concurrency limit', async () => {
  let active = 0, max = 0;
  const tasks = [20, 5, 10, 1].map((ms, i) => async () => {
    max = Math.max(max, ++active);
    await wait(ms);
    active--;
    return i;
  });
  eq(await s.runWithLimit(tasks, 2), [0, 1, 2, 3]);
  eq(max, 2);
});

test('15 emitter', () => {
  const e = new s.EventEmitter(), got = [];
  const off = e.on('x', (v) => got.push(v));
  e.once('x', (v) => got.push(`once${v}`));
  e.emit('x', 1); e.emit('x', 2); off(); e.emit('x', 3); e.emit('none');
  eq(got, [1, 'once1', 2]);
});

test('16 call/apply/bind', () => {
  function hi(a, b) { return `${this.n}${a}${b}`; }
  const o = { n: 'N' };
  eq([s.myCall(hi, o, 1, 2), s.myApply(hi, o, [1, 2]), s.myBind(hi, o, 1)(2)], ['N12', 'N12', 'N12']);
  eq(Reflect.ownKeys(o), ['n']);
  function P(n) { this.n = n; }
  const B = s.myBind(P, o, 'new');
  assert.ok(new B() instanceof P);
  eq(new B().n, 'new');
  eq(o.n, 'N');
});

test('17 unique', () => {
  eq(s.uniqueBy([{ id: 1, v: 1 }, { id: 1, v: 2 }, { id: 2 }], (x) => x.id), [{ id: 1, v: 1 }, { id: 2 }]);
  eq(s.uniqueDeep([{ a: 1, b: { c: 2 } }, { b: { c: 2 }, a: 1 }, { a: 2 }]).length, 2);
});

test('18 deepEqual', () => {
  const t = [[{ a: [1, { b: NaN }] }, { a: [1, { b: NaN }] }], [new Date(1), new Date(1)],
    [new Map([[1, { a: 1 }]]), new Map([[1, { a: 1 }]])], [new Set([1]), new Set([1])], [/a/g, /a/g], [0, -0]];
  const f = [[{ a: undefined }, { b: undefined }], [[], {}], [null, {}], [1, '1'], [new Date(1), new Date(2)],
    [new Set([1]), new Set([2])], [{ a: 1 }, { a: 1, b: 2 }]];
  for (const [a, b] of t) assert.ok(s.deepEqual(a, b));
  for (const [a, b] of f) assert.ok(!s.deepEqual(a, b));
});

test('19 priority scheduler', async () => {
  const q = new s.PriorityScheduler(), order = [];
  const job = (n) => async () => { await wait(1); order.push(n); };
  const bad = q.add(() => { throw new Error('x'); }, 9);
  await Promise.all([assert.rejects(bad), q.add(job('low'), 1), q.add(job('high'), 5), q.add(job('low2'), 1)]);
  eq(order, ['high', 'low', 'low2']);
});

test('20 async queue', async () => {
  const q = new s.AsyncQueue(1), ran = [];
  let aborted = false;
  const a = q.add(async (signal) => { signal.addEventListener('abort', () => { aborted = true; }); await wait(20); ran.push('a'); });
  const b = q.add(async () => ran.push('b'));
  const c = q.add(async () => { ran.push('c'); return 'C'; });
  b.cancel(); a.cancel();
  await assert.rejects(a.promise, { name: 'AbortError' });
  await assert.rejects(b.promise, { name: 'AbortError' });
  eq(await c.promise, 'C');
  eq(ran, ['a', 'c']);
  assert.ok(aborted);
});
