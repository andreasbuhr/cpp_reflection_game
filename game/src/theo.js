// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Theo, drawn live. Each frame is drawn afresh with the drawing code of the
// design language, so the line "boils" a little, as in hand-drawn film.

import { Sketch, INK, FONT } from '../../planning/design-language/tools/sketch.mjs';
import { drawFigure } from '../../planning/design-language/tools/figure.mjs';
import { MOVES, reflectFrame } from '../../planning/design-language/tools/figure-sheets.mjs';
import { drawToken, C } from '../../planning/design-language/tools/glyphs.mjs';

/** @type {Record<string, { n: number, frame: (i: number) => { pose: any, under?: (s: any, o: any, k: number) => void, extra?: (s: any, a: any, o: any) => void } }>} */
const MOVE = MOVES;
const FPS = 9;
const REFLECT_FRAMES = 22;

/** Wraps drawing output in the group that carries the hand-drawn stroke style. @param {string} inner */
export const inked = (inner) => `<g fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" font-family='${FONT}'>${inner}</g>`;

/** The dances, by how much there is to celebrate. */
const SINGLE = ['jump', 'wiggle', 'spin', 'browWave'];
/** @param {'none' | 'move' | 'two' | 'celebrate' | 'gold'} dance @param {number} n a counter, to vary the moves */
export function danceMoves(dance, n) {
  const a = SINGLE[n % 4], b = SINGLE[(n + 1) % 4];
  if (dance === 'none') return [];
  if (dance === 'move') return [a];
  if (dance === 'two') return [a, b, b];
  if (dance === 'celebrate') return ['jump', 'wiggle', 'wiggle', 'spin', 'browWave', 'browWave', 'jump'];
  return ['jump', 'spin', 'wiggle', 'wiggle', 'browWave', 'browWave', 'jump', 'spin', 'wiggle', 'wiggle', 'jump'];
}

/**
 * What Theo does to pass the time when nobody has touched the game for a
 * while. Each trick is a few seconds long and ends with a small bow of its own.
 * @type {Record<string, string[]>}
 */
export const TRICKS = {
  juggle: ['juggle', 'juggle', 'juggle', 'juggleEnd'],
  skip: ['skip', 'skip', 'skip', 'skip', 'skip', 'skip', 'skip', 'skip', 'skip', 'skipEnd'],
  read: ['read', 'read', 'readEnd'],
};
/** The next trick: any but the last one. @param {string} last @param {number} r a random number from 0 up to 1 */
export function pickTrick(last, r) {
  const names = Object.keys(TRICKS).filter((n) => n !== last);
  return names[Math.min(names.length - 1, Math.floor(r * names.length))];
}
/** How long nobody has to touch the game before the next trick: two to five minutes, in milliseconds. @param {number} r a random number from 0 up to 1 */
export function trickPause(r) { return (120 + 180 * r) * 1000; }

export class Theo {
  /**
   * @param {Element} host an SVG <g> that Theo is drawn into
   * @param {{ x: number, y: number, h: number }} at feet position and height, in the host's coordinates
   */
  constructor(host, at) {
    this.host = host;
    this.x = at.x; this.y = at.y; this.h = at.h;
    this.dir = 0;                 // -1 walking left, 1 walking right, 0 standing
    this.gold = false;            // gold sparkles while dancing
    this.watch = 0;               // -1 or 1: something to look at on that side while standing
    /** @type {string} */ this.loop = 'idle';
    /** @type {string[]} */ this.queue = [];
    /** @type {(() => void) | null} */ this.onDone = null;
    /** What the moves that play now are for; empty when none play. */
    this.act = '';
    this.frame = 0; this.clock = 0; this.boil = 0;
    this.draw();
  }

  /** The move that repeats when nothing else plays. @param {string} move */
  setLoop(move) {
    if (this.loop === move) return;
    this.loop = move;
    if (!this.queue.length) { this.frame = 0; this.draw(); }
  }

  /**
   * Plays moves once, one after another, then goes back to the loop.
   * @param {string[]} moves @param {(() => void) | null} [onDone] @param {string} [act] what the moves are for
   */
  play(moves, onDone = null, act = '') {
    this.queue = [...moves];
    this.onDone = onDone;
    this.act = moves.length ? act : '';
    this.frame = 0;
    if (!moves.length) { onDone?.(); this.onDone = null; }
    this.draw();
  }

  get busy() { return this.queue.length > 0; }

  /** @param {number} dt seconds */
  tick(dt) {
    this.clock += dt;
    if (this.clock < 1 / FPS) return;
    this.clock %= 1 / FPS;
    this.frame++;
    const current = this.queue[0];
    if (current && this.frame >= frames(current)) {
      this.queue.shift();
      this.frame = 0;
      if (!this.queue.length) { const done = this.onDone; this.onDone = null; this.act = ''; done?.(); }
    }
    this.draw();
  }

  draw() {
    const move = this.queue[0] ?? this.loop;
    const s = /** @type {any} */ (new Sketch(`theo:${this.boil++ % 4}`, 400, 300));
    if (move === 'reflect') {
      drawToken(s, 'int:3', this.x - 88, this.y - 20, 19);
      s.raw(`<g transform="translate(${this.x - 150} ${this.y - 208})">`);
      reflectFrame(s, Math.min(this.frame, 19));
      s.raw('</g>');
    } else {
      const m = MOVE[move] ?? MOVE.idle;
      const fr = m.frame(this.frame % m.n);
      const pose = { light: true, ...fr.pose };
      if (move === 'walk' && this.dir) { pose.look = [1.7 * this.dir, 0.3]; pose.lean = (pose.lean ?? 0) + 4 * this.dir; }
      if (move === 'idle' && this.watch) pose.look = [1.8 * this.watch, 1.6];
      const at = { x: this.x, y: this.y };
      fr.under?.(s, at, this.h / 100);
      const a = drawFigure(s, this.x, this.y, this.h, pose);
      fr.extra?.(s, a, at);
      if (this.gold && this.queue.length) goldRain(s, this.x, this.y, this.h, this.frame + this.queue.length * 3);
    }
    this.host.innerHTML = inked(s.out.join(''));
  }
}

/** @param {string} move */
function frames(move) { return move === 'reflect' ? REFLECT_FRAMES : (MOVE[move]?.n ?? 8); }

/** @param {any} s @param {number} x @param {number} y @param {number} h @param {number} t */
function goldRain(s, x, y, h, t) {
  for (let i = 0; i < 7; i++) {
    const px = x + ((i * 53 + 17) % 200 - 100) * (h / 110), py = y - h * 1.5 + ((t * 13 + i * 37) % 100) / 100 * h * 1.5;
    const r = 3 + (i % 3) * 1.5, pts = [];
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, q = k % 2 ? r * 0.4 : r; pts.push([px + Math.cos(a) * q, py + Math.sin(a) * q]); }
    s.poly(pts, { fill: C.gold, single: true, width: 1 });
  }
}
