// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Theo, TRICKS, pickTrick, trickPause } from '../src/theo.js';
import { MOVES } from '../../planning/design-language/tools/figure-sheets.mjs';

/** A stand-in for the SVG group Theo is drawn into. */
const host = () => /** @type {any} */ ({ innerHTML: '' });
/** @param {Theo} theo @param {number} frames */
const run = (theo, frames) => { for (let i = 0; i < frames; i++) theo.tick(1 / 9 + 1e-6); };
/** @param {string[]} moves */
const length = (moves) => moves.reduce((n, m) => n + /** @type {any} */ (MOVES)[m].n, 0);

test('there are three tricks: juggling, rope skipping and reading', () => {
  assert.deepEqual(Object.keys(TRICKS).sort(), ['juggle', 'read', 'skip']);
  for (const [name, moves] of Object.entries(TRICKS)) {
    for (const m of moves) assert.ok(/** @type {any} */ (MOVES)[m], `${name}: the move ${m} is drawn`);
    const seconds = length(moves) / 9;
    assert.ok(seconds >= 5 && seconds <= 10, `${name} takes ${seconds.toFixed(1)} s`);
  }
});

test('every frame of every trick can be drawn', () => {
  for (const [name, moves] of Object.entries(TRICKS)) {
    const h = host(), theo = new Theo(h, { x: 0, y: 638, h: 128 });
    theo.play(moves, null, 'trick');
    const pictures = new Set();
    for (let i = 0; i < length(moves) - 1; i++) {
      run(theo, 1);
      assert.equal(theo.act, 'trick');
      assert.doesNotMatch(h.innerHTML, /NaN|undefined|Infinity/, `${name}, frame ${i}`);
      pictures.add(h.innerHTML.length);
    }
    assert.ok(pictures.size > 5, `${name} moves`);
  }
});

test('the things of a trick are in the picture: balls, a rope, a book', () => {
  const h = host(), theo = new Theo(h, { x: 0, y: 638, h: 128 });
  const plain = h.innerHTML;
  theo.play(TRICKS.juggle, null, 'trick');
  assert.equal((h.innerHTML.match(/fill="#(e8736b|4fb3a3|f0c24b)"/g) ?? []).length, 3, 'three balls');
  theo.play(TRICKS.skip, null, 'trick');
  assert.match(h.innerHTML, /stroke="#e8736b"/, 'the handles of the rope');
  theo.play(TRICKS.read, null, 'trick');
  assert.match(h.innerHTML, /\^\^/, 'the book, with its title');
  theo.play([]);
  assert.doesNotMatch(h.innerHTML, /\^\^|#4fb3a3/);
  assert.equal(h.innerHTML.length > 0 && plain.length > 0, true);
});

test('a trick ends by itself, and at once when it is stopped', () => {
  const theo = new Theo(host(), { x: 0, y: 638, h: 128 });
  let ended = 0;
  theo.play(TRICKS.skip, () => { ended++; }, 'trick');
  run(theo, length(TRICKS.skip) - 1);
  assert.equal(theo.busy, true);
  run(theo, 1);
  assert.equal(theo.busy, false);
  assert.equal(theo.act, '');
  assert.equal(ended, 1);

  theo.play(TRICKS.read, () => { ended++; }, 'trick');
  run(theo, 7);
  theo.play([]);                                  // a key or a tap
  assert.equal(theo.busy, false);
  assert.equal(theo.act, '');
  run(theo, 200);
  assert.equal(ended, 1, 'a stopped trick does not report that it ended');
});

test('a dance is not a trick', () => {
  const theo = new Theo(host(), { x: 0, y: 638, h: 128 });
  theo.play(['jump']);
  assert.equal(theo.busy, true);
  assert.equal(theo.act, '');
});

test('the next trick is never the one before', () => {
  for (const last of ['', ...Object.keys(TRICKS)]) {
    const seen = new Set();
    for (let r = 0; r < 1; r += 0.01) {
      const next = pickTrick(last, r);
      assert.ok(TRICKS[next]);
      assert.notEqual(next, last);
      seen.add(next);
    }
    assert.equal(seen.size, last ? 2 : 3, 'each of the others has its turn');
  }
  assert.ok(TRICKS[pickTrick('juggle', 0.999999)]);
});

test('a trick comes after two to five quiet minutes', () => {
  assert.equal(trickPause(0), 2 * 60e3);
  assert.equal(trickPause(0.5), 3.5 * 60e3);
  assert.ok(trickPause(0.999999) < 5 * 60e3);
});
