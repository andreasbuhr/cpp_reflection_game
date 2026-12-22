// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, WORLD, W, CARD, wallGrid, drawWall, drawWorkshop, placeAt, cardParts } from '../src/world.js';
import { CORNERS, ORDER, PLAYABLE } from '../src/content.js';

test('every area of the curriculum has a bench, and the benches do not overlap', () => {
  for (const c of CORNERS) assert.ok(PLACES.some((p) => p.corner === c.id), `no bench for ${c.id}`);
  for (const s of ORDER) assert.ok(PLACES.some((p) => p.corner === s.area), `${s.id}: no bench`);
  PLACES.forEach((p, i) => { if (i) assert.ok(p.x - PLACES[i - 1].x >= 2 * 56, 'two benches share a spot'); });
  for (const p of PLACES) assert.equal(placeAt(p.x)?.id, p.id);
  assert.ok(WORLD > W, 'the workshop is longer than the view');
});

test('the tool wall has room for any number of cards up to all skills', () => {
  for (let n = 1; n <= ORDER.length; n++) {
    const g = wallGrid(n, 980, 268), rows = Math.ceil(n / g.cols);
    assert.ok((g.cols - 1) * g.dx + 120 * g.k <= 980 - 20, `${n} cards: too wide`);
    assert.ok(rows * g.dy <= 268, `${n} cards: too high`);
    assert.ok(g.k >= 0.39, `${n} cards: too small to read (${g.k})`);
  }
});

test('every playable skill has a card, and the workshop draws', () => {
  for (const s of PLAYABLE) assert.ok(CARD[s.id], `${s.id}: no card`);
  const cards = PLAYABLE.map((s, i) => ({ id: s.id, tier: i % 4 }));
  assert.match(drawWall(cards), /<path|<circle|<rect/);
  const floor = drawWorkshop({ cards, newAt: 'tiles', orders: 3, backRoom: 2, earnedAt: { bubbles: 7 } });
  for (const p of PLACES) assert.ok(floor.includes(`>${p.short.replace('&', '&amp;')}<`), `${p.short}: no sign`);
});

test('every card of the wall hangs in a group of its own, so the welcome can move it', () => {
  const cards = PLAYABLE.map((s, i) => ({ id: s.id, tier: i % 4 }));
  const html = drawWall(cards);
  const hangs = [...html.matchAll(/<g class="hang" data-tier="(\d)" data-cx="([\d.]+)" data-top="([\d.]+)" data-cy="([\d.]+)" data-u="([\d.]+)">/g)];
  assert.equal(hangs.length, cards.length);
  hangs.forEach((m, i) => {
    assert.equal(Number(m[1]), cards[i].tier);
    assert.ok(Number(m[5]) > 0 && Number(m[5]) < 1, 'its place along the wall');
    assert.ok(Number(m[3]) < Number(m[4]), 'the hooks are above the middle');
  });
  // Only gold cards can gleam.
  assert.equal(html.split('class="gleam"').length - 1, cards.filter((c) => c.tier === 3).length);
});

test('every card can be explained: each glyph on it has a picture and words', () => {
  for (const s of PLAYABLE) {
    const parts = cardParts(s.id);
    assert.ok(parts.length >= 1 && parts.length <= 3, `${s.id}: ${parts.length} parts`);
    for (const p of parts) {
      assert.match(p.svg, /^<svg /, s.id);
      assert.ok(p.text.length >= 5 && p.text.length <= 80, `${s.id}: "${p.text}"`);
    }
    assert.equal(new Set(parts.map((p) => p.text)).size, parts.length, `${s.id}: the same words twice`);
  }
});

test('the door says that more waits in the back, but never how much', () => {
  const draw = (backRoom) => drawWorkshop({ cards: [], newAt: null, orders: 5, backRoom, earnedAt: {} });
  assert.ok(!draw(0).includes('in the back'));
  for (const n of [1, 7, 65]) {
    assert.ok(draw(n).includes('>more in the back<'), `${n} in the back room`);
    assert.equal(draw(n), draw(1), 'the picture is the same for every number');
  }
});

test('the sign of the counter can be told from the other signs', () => {
  const html = drawWorkshop({ cards: [], newAt: null, orders: 0, backRoom: 0, earnedAt: {} });
  assert.equal(html.split('data-sign="counter"').length, 2);
});

test('a sign in the window of the door says when the sitting is done, and only then', () => {
  const draw = (closed) => drawWorkshop({ cards: [], newAt: null, closed, orders: 0, backRoom: 0, earnedAt: {} });
  assert.match(draw(true), /data-sign="closed"/);
  assert.match(draw(true), />done</);
  assert.doesNotMatch(draw(false), /data-sign="closed"/);
  assert.doesNotMatch(drawWorkshop({ cards: [], newAt: null, orders: 0, backRoom: 0, earnedAt: {} }), /data-sign="closed"/);
});
