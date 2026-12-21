import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY, VERSION, fresh, load, store, migrate } from '../src/save.js';

const memory = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } }; };

test('a save survives storing and loading', () => {
  const st = memory();
  const save = fresh(1000);
  save.log.push({ skill: 'reflect-type', t: 1000, result: 'first', kind: 'learn' });
  assert.ok(store(st, save));
  const back = load(st, 2000);
  assert.equal(back.problem, null);
  assert.deepEqual(back.save, save);
});

test('no save gives a fresh one', () => {
  const { save, problem } = load(memory(), 5);
  assert.equal(problem, null);
  assert.equal(save.version, VERSION);
  assert.deepEqual(save.log, []);
});

test('old data is carried forward one version at a time, and nothing is lost', () => {
  const migrations = {
    1: (d) => ({ ...d, log: d.log.map((x) => ({ ...x, kind: x.kind ?? 'order' })) }),
    2: (d) => ({ ...d, settings: { sound: false } }),
  };
  const old = { version: 1, log: [{ skill: 'a', t: 1, result: 'first' }] };
  const now = migrate(old, migrations, 3);
  assert.equal(now.version, 3);
  assert.deepEqual(now.log, [{ skill: 'a', t: 1, result: 'first', kind: 'order' }]);
  assert.deepEqual(now.settings, { sound: false });
});

test('a missing migration and a save from a newer game are errors, not silent losses', () => {
  assert.throws(() => migrate({ version: 1 }, {}, 2), /no migration/);
  assert.throws(() => migrate({ version: 9 }, {}, 2), /newer/);
  assert.throws(() => migrate('nonsense'), /not a save/);
});

test('data that cannot be read is kept aside', () => {
  const st = memory();
  st.setItem(KEY, '{broken');
  const { save, problem } = load(st, 77);
  assert.match(problem ?? '', /kept aside/);
  assert.deepEqual(save.log, []);
  assert.equal(st.m.get(`${KEY}.unreadable-77`), '{broken');
});

test('a browser that refuses storage does not stop the game', () => {
  const refusing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
  const { save, problem } = load(refusing, 1);
  assert.ok(problem);
  assert.equal(store(refusing, save), false);
});
