// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The welcome when Theo comes back: what was earned greets him. It grows with
// the absence and never counts it. It is short, and it ends at once on any
// key or tap.
//
//   a few hours   a few tools nod on their hooks
//   a day         a wave runs along the tool wall
//   a week        the wave, and the gold tools gleam
//   a month       the wall waves twice, the gold tools gleam, bubbles rise from the benches
//
// What Theo himself does is decided in main.js.

import { Sketch } from '../../planning/design-language/tools/sketch.mjs';
import { OUT } from '../../planning/design-language/tools/glyphs.mjs';
import { inked } from './theo.js';

/** @typedef {'none' | 'hours' | 'day' | 'week' | 'month'} Kind */

/** How long each welcome lasts, in seconds. */
export const LENGTH = { none: 0, hours: 1.5, day: 1.7, week: 2.7, month: 4.8 };
/** When the second wave of the long welcome starts, and when the gold gleams. */
const SECOND_WAVE = 1.6, GLEAM_AT = { week: 1.5, month: 3.1 };
const STILL = Object.freeze({ dy: 0, rot: 0, scale: 1, gleam: 0 });

/**
 * Which of n earned tools nod after a few hours: a few, spread along the wall.
 * @param {number} n @returns {number[]} positions among the earned tools
 */
export function nodders(n) {
  const count = Math.min(5, Math.ceil(n / 4));
  return Array.from({ length: count }, (_, j) => Math.floor(((j + 0.5) * n) / count));
}

/** One wave: a card lifts and tips as the wave passes it. @param {number} t @param {number} u */
function wave(t, u) {
  const p = (t - u * 0.9) / 0.55;
  if (p <= 0 || p >= 1) return null;
  return { dy: -10 * Math.sin(Math.PI * p), rot: 5 * Math.sin(2 * Math.PI * p), scale: 1, gleam: 0 };
}

/**
 * How one earned card hangs at a moment of the welcome.
 * @param {Kind} kind
 * @param {number} t seconds since the welcome began
 * @param {{ i: number, n: number, u: number, gold: boolean }} card its position among the n earned tools,
 *   how far along the wall it hangs (0 to 1), and whether it is gold
 * @returns {{ dy: number, rot: number, scale: number, gleam: number }} lift, tilt in degrees, size, and how bright its sparkles are
 */
export function cardPose(kind, t, card) {
  if (kind === 'none' || t <= 0 || t >= LENGTH[kind]) return STILL;
  if (kind === 'hours') {
    const j = nodders(card.n).indexOf(card.i), p = t - j * 0.16;
    if (j < 0 || p <= 0 || p >= 1.1) return STILL;
    return { ...STILL, rot: 8 * Math.sin(2 * Math.PI * 2.2 * p) * Math.exp(-3.2 * p) };
  }
  let pose = wave(t, card.u) ?? (kind === 'month' ? wave(t - SECOND_WAVE, card.u) : null) ?? STILL;
  if (card.gold && kind !== 'day') {
    const p = (t - GLEAM_AT[kind] - card.u * 0.3) / 0.8;
    if (p > 0 && p < 1) pose = { ...pose, scale: 1 + 0.12 * Math.sin(Math.PI * p), gleam: Math.sin(Math.PI * p) };
  }
  return pose;
}

/**
 * Where one bubble of the long welcome is.
 * @param {{ x: number, delay: number, life: number, sway: number }} b
 * @param {number} t
 * @returns {{ x: number, y: number, opacity: number } | null} null while it is not to be seen
 */
export function bubbleAt(b, t) {
  const p = (t - b.delay) / b.life;
  if (p <= 0 || p >= 1) return null;
  return { x: b.x + Math.sin(p * 5 + b.sway) * 9, y: 528 - 215 * p, opacity: Math.min(1, p * 6, (1 - p) * 2.5) };
}

/** A soap bubble of the design language, drawn around the point (0, 0). They come in four sizes. @param {number} i */
export function bubbleSvg(i) {
  const s = /** @type {any} */ (new Sketch(`greet:${i}`, 60, 60));
  /** @type {any} */ (OUT).bubble[1](s, 0, 0, 10 + (i % 4) * 4);
  return inked(s.out.join(''));
}

/** Random numbers that come out the same every time. @param {number} seed */
function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Welcome {
  /**
   * @param {Element} wall the SVG group that holds the cards of the tool wall
   * @param {Element} world the SVG group of the long workshop; bubbles are added in front of `before`
   * @param {Element} before
   */
  constructor(wall, world, before) {
    this.wall = wall; this.world = world; this.before = before;
    /** @type {Kind} */ this.kind = 'none';
    this.t = 0;
    /** @type {{ x: number, delay: number, life: number, sway: number }[]} */ this.bubbles = [];
    /** @type {Element | null} */ this.air = null;
  }

  get running() { return this.kind !== 'none'; }

  /**
   * @param {Kind} kind
   * @param {number[]} benches where in the workshop tools were earned: bubbles rise there
   */
  start(kind, benches) {
    this.stop();
    if (kind === 'none') return;
    this.kind = kind; this.t = 0;
    if (kind === 'month' && benches.length) {
      const rnd = dice(benches.length * 7919 + 13);
      this.bubbles = Array.from({ length: 26 }, (_, i) => ({
        x: benches[i % benches.length] + (rnd() - 0.5) * 84, delay: 0.25 + rnd() * 2.4, life: 1.7 + rnd() * 0.5, sway: rnd() * 6,
      }));
      this.air = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      this.air.setAttribute('id', 'greet');
      this.air.setAttribute('pointer-events', 'none');
      this.air.innerHTML = this.bubbles.map((_, i) => `<g opacity="0">${bubbleSvg(i)}</g>`).join('');
      this.world.insertBefore(this.air, this.before);
    }
    this.draw();
  }

  /** @param {number} dt seconds */
  tick(dt) {
    if (!this.running) return;
    this.t += dt;
    if (this.t >= LENGTH[this.kind]) this.stop(); else this.draw();
  }

  /** Everything goes back to its place. */
  stop() {
    this.kind = 'none'; this.t = 0;
    for (const g of this.wall.querySelectorAll('.hang[transform]')) g.removeAttribute('transform');
    for (const g of this.wall.querySelectorAll('.gleam')) g.setAttribute('opacity', '0');
    this.air?.remove();
    this.air = null; this.bubbles = [];
  }

  draw() {
    // The wall is drawn afresh now and then, so the cards are looked up each time.
    const cards = [...this.wall.querySelectorAll('.hang')].filter((g) => g.getAttribute('data-tier') !== '0');
    cards.forEach((g, i) => {
      const num = (/** @type {string} */ name) => Number(g.getAttribute(name));
      const pose = cardPose(this.kind, this.t, { i, n: cards.length, u: num('data-u'), gold: g.getAttribute('data-tier') === '3' });
      if (pose === STILL) { if (g.hasAttribute('transform')) g.removeAttribute('transform'); } else {
        const cx = num('data-cx'), cy = num('data-cy');
        g.setAttribute('transform', `translate(0 ${pose.dy.toFixed(2)}) rotate(${pose.rot.toFixed(2)} ${cx} ${num('data-top')})`
          + (pose.scale === 1 ? '' : ` translate(${cx} ${cy}) scale(${pose.scale.toFixed(3)}) translate(${-cx} ${-cy})`));
      }
      g.querySelector('.gleam')?.setAttribute('opacity', pose.gleam.toFixed(2));
    });
    if (this.air) {
      [...this.air.children].forEach((g, i) => {
        const at = bubbleAt(this.bubbles[i], this.t);
        g.setAttribute('opacity', at ? at.opacity.toFixed(2) : '0');
        if (at) g.setAttribute('transform', `translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`);
      });
    }
  }
}
