// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mouse, planRun, mousePause, MOUSE_SHY, MOUSE_APART } from '../src/mouse.js';

/** A stand-in for the SVG group the mouse is drawn into. */
function host() {
  /** @type {Record<string, string>} */
  const attrs = {};
  return /** @type {any} */ ({ innerHTML: '', attrs, setAttribute: (/** @type {string} */ k, /** @type {string} */ v) => { attrs[k] = v; }, removeAttribute: (/** @type {string} */ k) => { delete attrs[k]; } });
}
/** Random numbers that can be repeated. @param {number} seed */
function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const VIEW = { from: 400, to: 1680 };
const far = { x: -5000, walking: false };

test('the mouse comes seldom: every four to twelve minutes', () => {
  assert.equal(mousePause(0), 4 * 60e3);
  assert.equal(mousePause(0.5), 8 * 60e3);
  assert.ok(mousePause(0.999999) < 12 * 60e3);
});

test('a run starts out of sight, stops in view to sniff, and leaves', () => {
  const ways = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const { x, steps } = planRun(VIEW, dice(seed));
    assert.ok(x < VIEW.from || x > VIEW.to, 'it starts outside the view');
    const stops = steps.filter((s) => 'go' in s);
    assert.ok(stops.length >= 1 && stops.length <= 2);
    for (const s of stops) assert.ok('go' in s && s.go > VIEW.from + 100 && s.go < VIEW.to - 100, 'it stops well inside the view');
    assert.equal(steps.filter((s) => 'sit' in s).length, stops.length, 'it sits up at every stop');
    const last = steps[steps.length - 1];
    assert.ok('leave' in last);
    ways.add(`${x < VIEW.from ? 'L' : 'R'}${stops.length}${'leave' in last && (last.leave > 0) === (x < VIEW.from) ? 'across' : 'back'}`);
  }
  assert.deepEqual([...ways].sort(), ['L1across', 'L1back', 'L2across', 'R1across', 'R1back', 'R2across']);
});

test('the mouse does not stop where Theo stands in front of it', () => {
  // A phone shows a narrow part of the workshop, with Theo in the middle of it.
  for (const view of [VIEW, { from: 300, to: 760 }, { from: 0, to: 460 }]) {
    for (const theoX of [view.from + 199, (view.from + view.to) / 2, view.to - 150]) {
      for (let seed = 1; seed <= 100; seed++) {
        for (const s of planRun(view, dice(seed), theoX).steps) {
          if (!('go' in s)) continue;
          assert.ok(Math.abs(s.go - theoX) >= MOUSE_APART, `a stop ${Math.abs(s.go - theoX).toFixed(0)} from Theo`);
          assert.ok(s.go > view.from + 30 && s.go < view.to - 30, 'and still in view');
        }
      }
    }
  }
});

test('the mouse runs through the view and is gone', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const h = host(), mouse = new Mouse(h, 631);
    assert.equal(h.innerHTML, '', 'no mouse before its run');
    mouse.start(VIEW, dice(seed));
    assert.equal(mouse.running, true);
    let seen = 0, sat = 0, t = 0;
    while (mouse.running && t < 60) {
      mouse.tick(1 / 60, VIEW, far);
      t += 1 / 60;
      if (mouse.running && mouse.x > VIEW.from && mouse.x < VIEW.to) seen += 1 / 60;
      if (mouse.pose === 'sit') sat += 1 / 60;
      if (mouse.running) {
        assert.match(h.innerHTML, /<path/);
        assert.doesNotMatch(h.innerHTML, /NaN|undefined/);
        assert.match(h.attrs.transform, /^translate\(-?[\d.]+ 631\) scale\(-?1 1\)$/);
      }
    }
    assert.equal(mouse.running, false, 'the run ends');
    assert.ok(t > 2.5 && t < 15, `a run takes ${t.toFixed(1)} s`);
    assert.ok(seen > 2, 'it is to be seen for a while');
    assert.ok(sat >= 0.9, 'it sits up and sniffs');
    assert.equal(h.innerHTML, '', 'nothing of it stays');
    assert.equal(h.attrs.transform, undefined);
  }
});

test('the mouse looks the way it runs', () => {
  const h = host(), mouse = new Mouse(h, 631);
  mouse.start(VIEW, dice(3));
  let last = mouse.x;
  while (mouse.running) {
    mouse.tick(1 / 60, VIEW, far);
    if (mouse.running && mouse.x !== last) assert.equal(mouse.dir, Math.sign(mouse.x - last));
    last = mouse.x;
  }
});

test('when Theo walks up to it, the mouse is off, away from him', () => {
  for (const side of [-1, 1]) {
    const mouse = new Mouse(host(), 631);
    mouse.start(VIEW, dice(5));
    while (mouse.pose !== 'sit') mouse.tick(1 / 60, VIEW, far);
    const at = mouse.x, theo = { x: at + side * (MOUSE_SHY - 10), walking: false };
    mouse.tick(1 / 60, VIEW, theo);
    assert.equal(mouse.pose, 'sit', 'Theo standing near does not scare it');
    theo.walking = true;
    mouse.tick(1 / 60, VIEW, theo);
    assert.equal(mouse.fled, true);
    assert.equal(mouse.pose, 'hop', 'a startled hop');
    assert.equal(mouse.dir, -side, 'away from Theo');
    let t = 0;
    while (mouse.running) { mouse.tick(1 / 60, VIEW, theo); t += 1 / 60; }
    assert.ok(t < 1.8, `it is out of sight after ${t.toFixed(2)} s`);
  }
});

test('the mouse is gone at once when the workshop is left', () => {
  const h = host(), mouse = new Mouse(h, 631);
  mouse.start(VIEW, dice(9));
  for (let i = 0; i < 30; i++) mouse.tick(1 / 60, VIEW, far);
  mouse.stop();
  assert.equal(mouse.running, false);
  assert.equal(h.innerHTML, '');
  mouse.tick(1, VIEW, far);
  assert.equal(h.innerHTML, '');
});
