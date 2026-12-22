// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY, VERSION, fresh, load, store, migrate, fromBackup, replaceWith, startOver, combine, Keeper } from '../src/save.js';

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
  assert.deepEqual(save, { ...old, version: VERSION, looked: {}, game: 0 });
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

// ------------------------------------------------------------- several tabs

const ans = (skill, t, result = 'first', kind = 'order') => ({ skill, t, result, kind });
const storedLog = (st) => JSON.parse(st.m.get(KEY)).log.map((e) => `${e.skill}@${e.t}`);

test('two tabs: the tab with the older copy does not overwrite what the other one stored', () => {
  const st = memory();
  const first = new Keeper(st, 1000);
  first.save.log.push(ans('a', 1000, 'first', 'learn'));
  assert.equal(first.store(1000), 'stored');
  // Both tabs open with the same progress.
  const a = new Keeper(st, 2000), b = new Keeper(st, 2000);
  a.save.log.push(ans('b', 3000, 'first', 'learn'));
  a.save.asked.b = 1;
  assert.equal(a.store(3000), 'stored');
  // The other tab never heard of it, and plays on from its older copy.
  b.save.log.push(ans('a', 4000));
  b.save.asked.a = 2;
  assert.equal(b.store(4000), 'stored');
  assert.deepEqual(storedLog(st), ['a@1000', 'b@3000', 'a@4000']);
  assert.deepEqual(b.save.log.map((e) => e.skill), ['a', 'b', 'a'], 'the writing tab has taken the other answer in');
  assert.deepEqual(JSON.parse(st.m.get(KEY)).asked, { a: 2, b: 1 });
  // The first tab hears of it and has everything too, in the same object as before.
  const held = a.save;
  assert.equal(a.sync(5000), 'changed');
  assert.equal(a.save, held);
  assert.deepEqual(a.save.log.map((e) => e.t), [1000, 3000, 4000]);
  assert.equal(a.sync(5000), 'same');
  assert.equal(a.store(5000), 'stored');
  assert.deepEqual(storedLog(st), ['a@1000', 'b@3000', 'a@4000']);
});

test('two tabs: nothing goes back, whichever tab writes last', () => {
  const mine = { ...fresh(10), log: [ans('a', 100), ans('c', 300)], clockOffset: 0, testing: false, lastVisit: 300, sitting: { start: 100, served: 2 }, asked: { a: 3 }, recent: { a: 'x' }, looked: { a: 50, b: 400 } };
  const theirs = { ...fresh(20), log: [ans('a', 100), ans('b', 200)], clockOffset: 7200, testing: true, lastVisit: 200, sitting: { start: 100, served: 1 }, asked: { a: 1, b: 2 }, recent: { a: 'y', b: 'z' }, looked: { c: 250, d: 500 } };
  for (const [x, y] of [[mine, theirs], [theirs, mine]]) {
    const both = combine(x, y);
    assert.deepEqual(both.log.map((e) => e.t), [100, 200, 300]);
    assert.equal(both.created, 10);
    assert.equal(both.clockOffset, 7200);
    assert.equal(both.testing, true);
    assert.equal(both.lastVisit, 300);
    assert.deepEqual(both.sitting, { start: 100, served: 2 });
    assert.deepEqual(both.asked, { a: 3, b: 2 });
    // A look counts until the next answer for that tool: a and c were answered since, b and d were not.
    assert.deepEqual(both.looked, { b: 400, d: 500 });
    assert.equal(both.version, VERSION);
  }
  assert.equal(combine(mine, theirs).recent.a, 'x');
  assert.deepEqual(combine(mine, { ...theirs, sitting: { start: 900, served: 0 } }).sitting, { start: 900, served: 0 }, 'the later sitting is the current one');
  assert.deepEqual(combine({ ...mine, sitting: null }, theirs).sitting, { start: 100, served: 1 });
});

test('two tabs: progress deleted in one tab is not written back by the other', () => {
  const st = memory();
  const first = new Keeper(st, 1000);
  first.save.log.push(ans('a', 1000, 'first', 'learn'));
  first.store(1000);
  const a = new Keeper(st, 2000), b = new Keeper(st, 2000);
  assert.ok(startOver(st, 3000));
  const gone = st.m.get(KEY);
  // The other tab still holds the old game. It must not write, neither its old answers nor a new one.
  assert.equal(b.sync(3500), 'other');
  b.save.log.push(ans('a', 4000));
  assert.equal(b.store(4000), 'other');
  assert.equal(st.m.get(KEY), gone);
  // Started again, both tabs hold the new game and keep it together.
  const a2 = new Keeper(st, 5000), b2 = new Keeper(st, 5000);
  assert.deepEqual(a2.save.log, []);
  a2.save.log.push(ans('a', 6000, 'first', 'learn'));
  assert.equal(a2.store(6000), 'stored');
  assert.equal(b2.sync(6500), 'changed');
  assert.equal(b2.save.log.length, 1);
  assert.equal(a.sync(7000), 'other', 'a tab of the old game stays out for good');
});

test('two tabs: progress loaded from a file in one tab is not mixed with the game before', () => {
  const st = memory();
  const first = new Keeper(st, 1000);
  first.save.log.push(ans('a', 1000, 'first', 'learn'), ans('a', 2000));
  first.store(2000);
  const backup = st.m.get(KEY);
  first.save.log.push(ans('b', 3000, 'first', 'learn'));
  first.store(3000);
  const b = new Keeper(st, 3500);
  // The older backup is loaded in another tab: the answer of 3000 is meant to be gone.
  assert.ok(replaceWith(st, fromBackup(backup, 4000), 4000));
  assert.equal(b.store(4500), 'other');
  assert.deepEqual(storedLog(st), ['a@1000', 'a@2000']);
  assert.deepEqual(new Keeper(st, 5000).save.log.map((e) => e.t), [1000, 2000]);
});

test('two tabs: a tab that still runs an older game and writes its whole copy loses nothing for anyone', () => {
  const st = memory();
  const first = new Keeper(st, 1000);
  first.save.log.push(ans('a', 1000, 'first', 'learn'));
  first.store(1000);
  const tab = new Keeper(st, 2000);
  tab.save.log.push(ans('b', 3000, 'first', 'learn'));
  tab.store(3000);
  // The old game knows no game number and no other tabs: it writes what it has, in its own format.
  st.setItem(KEY, JSON.stringify({ version: 3, created: 1000, log: [ans('a', 1000, 'first', 'learn'), ans('a', 3500)], sitting: null, lastVisit: 3500, clockOffset: 0, testing: false, asked: {}, recent: {}, looked: {} }));
  assert.equal(tab.sync(4000), 'changed');
  assert.deepEqual(tab.save.log.map((e) => e.t), [1000, 3000, 3500]);
  assert.equal(tab.store(4000), 'stored');
  assert.deepEqual(storedLog(st), ['a@1000', 'b@3000', 'a@3500']);
  assert.equal(JSON.parse(st.m.get(KEY)).version, VERSION);
});

test('the save of a newer version of the game is never overwritten', () => {
  const st = memory();
  const tab = new Keeper(st, 1000);
  tab.save.log.push(ans('a', 1000, 'first', 'learn'));
  tab.store(1000);
  const newer = JSON.stringify({ version: VERSION + 1, created: 1, game: 0, log: [ans('a', 1000, 'first', 'learn'), ans('z', 2000, 'first', 'learn')], future: true });
  st.setItem(KEY, newer);
  // A tab that was open before: it is told to start again, and does not write.
  assert.equal(tab.sync(3000), 'other');
  tab.save.log.push(ans('a', 3500));
  assert.equal(tab.store(3500), 'other');
  assert.equal(st.m.get(KEY), newer);
  // A tab that starts with the older game, for example without a connection: it plays, but stores nothing.
  const old = new Keeper(st, 4000);
  assert.equal(old.frozen, true);
  assert.match(old.problem ?? '', /newer version/);
  old.save.log.push(ans('a', 4500, 'first', 'learn'));
  assert.equal(old.store(4500), 'failed');
  assert.equal(old.sync(4600), 'same');
  assert.equal(st.m.get(KEY), newer);
  assert.equal([...st.m.keys()].length, 1, 'nothing is put aside either: the newer game finds its save where it left it');
});

test('a tab whose storage was emptied by the browser writes its progress again', () => {
  const st = memory();
  const tab = new Keeper(st, 1000);
  tab.save.log.push(ans('a', 1000, 'first', 'learn'));
  tab.store(1000);
  st.m.delete(KEY);
  assert.equal(tab.sync(2000), 'same');
  assert.equal(tab.store(2000), 'stored');
  assert.deepEqual(storedLog(st), ['a@1000']);
});
