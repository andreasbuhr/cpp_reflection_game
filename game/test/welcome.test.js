// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LENGTH, cardPose, nodders, bubbleAt, bubbleSvg } from '../src/welcome.js';

/** Every pose of one card during a welcome, 50 times a second. */
const poses = (kind, card) => Array.from({ length: Math.ceil(LENGTH[kind] * 50) }, (_, i) => cardPose(kind, i / 50, card));
const moves = (p) => p.dy !== 0 || p.rot !== 0 || p.scale !== 1;
const wall = (n, gold = []) => Array.from({ length: n }, (_, i) => ({ i, n, u: (i + 0.5) / n, gold: gold.includes(i) }));

test('a welcome is short, and afterwards every card hangs still again', () => {
  for (const kind of ['hours', 'day', 'week', 'month']) {
    assert.ok(LENGTH[kind] >= 1 && LENGTH[kind] <= 5, kind);
    for (const card of wall(12, [3])) {
      for (const t of [0, LENGTH[kind], LENGTH[kind] + 1]) assert.deepEqual(cardPose(kind, t, card), { dy: 0, rot: 0, scale: 1, gleam: 0 }, `${kind} at ${t}`);
    }
  }
  assert.ok(LENGTH.hours < LENGTH.day && LENGTH.day < LENGTH.week && LENGTH.week < LENGTH.month, 'the longer away, the longer the welcome');
});

test('after a few hours a few tools nod, and the others hang still', () => {
  for (const n of [1, 2, 5, 16, 76]) {
    const pick = nodders(n);
    assert.ok(pick.length >= 1 && pick.length <= 5, `${n}: ${pick.length} nod`);
    assert.equal(new Set(pick).size, pick.length);
    for (const i of pick) assert.ok(Number.isInteger(i) && i >= 0 && i < n);
    for (const card of wall(n)) assert.equal(poses('hours', card).some(moves), pick.includes(card.i), `${n} tools, tool ${card.i}`);
  }
});

test('after a day a wave runs along the whole wall, from left to right', () => {
  const firstMove = wall(20).map((card) => poses('day', card).findIndex(moves));
  for (const at of firstMove) assert.ok(at >= 0, 'every earned tool takes part');
  for (let i = 1; i < firstMove.length; i++) assert.ok(firstMove[i] >= firstMove[i - 1], 'the wave runs to the right');
  assert.ok(firstMove[19] > firstMove[0]);
  for (const card of wall(20, [4])) assert.ok(poses('day', card).every((p) => p.gleam === 0), 'nothing gleams after a day');
});

test('after a week the gold tools gleam, and only they', () => {
  for (const kind of ['week', 'month']) {
    const [plain, gold] = wall(2, [1]);
    assert.ok(poses(kind, gold).some((p) => p.gleam > 0.9), kind);
    assert.ok(poses(kind, plain).every((p) => p.gleam === 0), kind);
  }
});

test('after a month the wall waves twice', () => {
  const lifts = (kind) => {
    let n = 0, up = false;
    for (const p of poses(kind, { i: 0, n: 10, u: 0.05, gold: false })) { if (p.dy < -1 && !up) n++; up = p.dy < -1; }
    return n;
  };
  assert.equal(lifts('week'), 1);
  assert.equal(lifts('month'), 2);
});

test('a bubble rises, fades in and out, and is gone when its time is over', () => {
  const b = { x: 300, delay: 1, life: 2, sway: 0 };
  assert.equal(bubbleAt(b, 0.5), null);
  assert.equal(bubbleAt(b, 3.1), null);
  const early = bubbleAt(b, 1.2), late = bubbleAt(b, 2.8);
  assert.ok(early && late && late.y < early.y - 100, 'it rises');
  assert.ok(early.opacity > 0 && early.opacity <= 1 && late.opacity > 0 && late.opacity < 1);
  assert.ok(late.y > 300, 'it stays below the tool wall');
});

test('the bubbles of the long welcome can be drawn', () => {
  for (let i = 0; i < 4; i++) assert.match(bubbleSvg(i), /<path|<circle/);
});
