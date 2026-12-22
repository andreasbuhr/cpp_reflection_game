// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY, VERSION, fresh, load, store, migrate, fromBackup, replaceWith } from '../src/save.js';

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

test('a save of version 2 keeps everything and starts with no lesson looked up', () => {
  const st = memory();
  const log = [{ skill: 'reflect-type', t: 1000, result: 'first', kind: 'learn' }];
  const old = { version: 2, created: 1, log, sitting: { start: 900, served: 1 }, lastVisit: 5, clockOffset: 0, testing: true, asked: { 'reflect-type': 1 }, recent: { 'reflect-type': 'k' } };
  st.setItem(KEY, JSON.stringify(old));
  const { save, problem } = load(st, 2000);
  assert.equal(problem, null);
  assert.deepEqual(save, { ...old, version: VERSION, looked: {} });
  assert.deepEqual(fromBackup(JSON.stringify(old), 1).looked, {});
  assert.deepEqual(fresh(1).looked, {});
});

test('a save of version 1 keeps its progress, and its test clock only if it was used', () => {
  const st = memory();
  const log = [{ skill: 'reflect-type', t: 1000, result: 'first', kind: 'learn' }];
  st.setItem(KEY, JSON.stringify({ version: 1, created: 1, log, sitting: null, lastVisit: 5, clockOffset: 0, asked: { 'reflect-type': 1 }, recent: {} }));
  const plain = load(st, 2000);
  assert.equal(plain.problem, null);
  assert.equal(plain.save.version, VERSION);
  assert.deepEqual(plain.save.log, log);
  assert.deepEqual(plain.save.asked, { 'reflect-type': 1 });
  assert.equal(plain.save.testing, false);
  st.setItem(KEY, JSON.stringify({ version: 1, created: 1, log, sitting: null, lastVisit: 5, clockOffset: 14400000, asked: {}, recent: {} }));
  const moved = load(st, 2000);
  assert.equal(moved.save.testing, true);
  assert.equal(moved.save.clockOffset, 14400000);
  assert.equal(fromBackup(JSON.stringify({ version: 1, log, clockOffset: 0 }), 1).testing, false);
  assert.equal(fresh(1).testing, false);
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

test('a backup file brings the progress back, and the replaced progress is kept aside', () => {
  const st = memory();
  const mine = fresh(10);
  mine.log.push({ skill: 'a', t: 10, result: 'first', kind: 'learn' });
  store(st, mine);
  const backup = fresh(5);
  backup.log.push({ skill: 'a', t: 5, result: 'retry', kind: 'learn' }, { skill: 'b', t: 6, result: 'first', kind: 'learn' });
  const restored = fromBackup(JSON.stringify(backup), 99);
  assert.deepEqual(restored, backup);
  assert.ok(replaceWith(st, restored, 99));
  assert.deepEqual(load(st, 100).save.log, backup.log);
  assert.deepEqual(JSON.parse(st.m.get(`${KEY}.before-restore-99`)).log, mine.log);
});

test('a file that is not a backup is refused', () => {
  assert.throws(() => fromBackup('hello', 1));
  assert.throws(() => fromBackup('{"version":1,"log":"x"}', 1), /not a save/);
  assert.throws(() => fromBackup('{"version":1,"log":[{"skill":"a"}]}', 1), /not a save/);
  assert.throws(() => fromBackup('{"version":99,"log":[]}', 1), /newer/);
});
