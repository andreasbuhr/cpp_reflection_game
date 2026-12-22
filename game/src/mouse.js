// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The mouse of the workshop. Every few minutes, and never when it is expected,
// it runs through the part of the workshop that is in view: in from one side,
// a stop to sit up and sniff, and out again. It gives nothing and wants
// nothing. If Theo walks up to it, it is off.

import { Sketch } from '../../planning/design-language/tools/sketch.mjs';
import { drawMouse } from '../../planning/design-language/tools/mouse.mjs';
import { inked } from './theo.js';

const FPS = 10;
/** Small: about 36 units long, where Theo is 128 high. */
const SIZE = 1.2;
/** Units per second: quick, and quicker still when startled. */
export const MOUSE_SPEED = 430, MOUSE_FLEES = 900;
/** How close Theo may walk before the mouse is off. */
export const MOUSE_SHY = 120;
/** How far outside the view a run starts and ends. */
const MARGIN = 60;
/** It does not stop to sniff closer to Theo than this: he would stand in front of it. */
export const MOUSE_APART = 90;

/** The time between two runs of the mouse: four to twelve minutes, in milliseconds. @param {number} r a random number from 0 up to 1 */
export function mousePause(r) { return (240 + 480 * r) * 1000; }

/**
 * A run through the view, as a list of steps.
 * @typedef {{ go: number } | { sit: number } | { leave: -1 | 1 }} Step
 * @param {{ from: number, to: number }} view the part of the workshop that is to be seen
 * @param {() => number} rnd random numbers from 0 up to 1
 * @param {number | null} [theoX] where Theo stands: the mouse stops a little away from him
 * @returns {{ x: number, steps: Step[] }} where the mouse starts, outside the view, and what it does
 */
export function planRun(view, rnd, theoX = null) {
  const dir = rnd() < 0.5 ? 1 : -1, width = view.to - view.from;
  const start = dir > 0 ? view.from - MARGIN : view.to + MARGIN;
  /** A place in the view, as a share of the way across it, seen from where the mouse comes in. @param {number} share */
  const at = (share) => {
    const x = dir > 0 ? view.from + width * share : view.to - width * share;
    if (theoX === null || Math.abs(x - theoX) >= MOUSE_APART) return x;
    // Beside Theo, on the side that has more room.
    const left = theoX - MOUSE_APART, right = theoX + MOUSE_APART;
    return (x >= theoX && right < view.to - 30) || left < view.from + 30 ? right : left;
  };
  const way = rnd(), sit = () => 1 + 1.4 * rnd();
  /** @type {Step[]} */
  let steps;
  if (way < 0.4) steps = [{ go: at(0.3 + 0.4 * rnd()) }, { sit: sit() }, { leave: dir }];                 // across, with a stop
  else if (way < 0.7) steps = [{ go: at(0.2 + 0.35 * rnd()) }, { sit: sit() }, { leave: dir > 0 ? -1 : 1 }];   // in, a look, and back
  else {                                                                                                    // across, with two stops
    const first = 0.18 + 0.22 * rnd();
    steps = [{ go: at(first) }, { sit: sit() }, { go: at(first + 0.25 + 0.25 * rnd()) }, { sit: sit() }, { leave: dir }];
  }
  return { x: start, steps };
}

export class Mouse {
  /**
   * @param {Element} host an SVG <g> in the long workshop that the mouse is drawn into
   * @param {number} ground where its feet are
   */
  constructor(host, ground) {
    this.host = host; this.ground = ground;
    this.x = 0;
    /** @type {-1 | 1} */ this.dir = 1;
    /** @type {Step[]} */ this.steps = [];
    /** @type {'run' | 'sit' | 'hop'} */ this.pose = 'run';
    this.sat = 0;                   // how long it has been sitting
    this.fled = false;
    this.frame = 0; this.clock = 0; this.boil = 0;
  }

  get running() { return this.steps.length > 0; }

  /** @param {{ from: number, to: number }} view @param {() => number} [rnd] @param {number | null} [theoX] where Theo stands */
  start(view, rnd = Math.random, theoX = null) {
    const plan = planRun(view, rnd, theoX);
    this.x = plan.x; this.steps = plan.steps;
    this.sat = 0; this.fled = false; this.frame = 0; this.clock = 0;
    this.face();
    this.draw();
  }

  /** The mouse is gone, at once. */
  stop() {
    if (!this.running && !this.host.innerHTML) return;
    this.steps = [];
    this.host.innerHTML = '';
    this.host.removeAttribute('transform');
  }

  /** Which way the next step leads. */
  face() {
    const step = this.steps[0];
    if (!step) return;
    if ('leave' in step) this.dir = step.leave;
    else if ('go' in step && step.go !== this.x) this.dir = step.go > this.x ? 1 : -1;
    this.pose = 'sit' in step ? 'sit' : this.fled && this.frame < 2 ? 'hop' : 'run';
  }

  /**
   * @param {number} dt seconds
   * @param {{ from: number, to: number }} view the part of the workshop that is to be seen now
   * @param {{ x: number, walking: boolean }} theo
   */
  tick(dt, view, theo) {
    if (!this.running) return;
    // Theo comes close: a hop, and away from him, out of sight.
    if (!this.fled && theo.walking && Math.abs(theo.x - this.x) < MOUSE_SHY) {
      this.fled = true;
      this.steps = [{ leave: this.x >= theo.x ? 1 : -1 }];
      this.frame = 0; this.clock = 0;
    }
    const step = this.steps[0];
    if ('sit' in step) {
      this.sat += dt;
      if (this.sat >= step.sit) { this.sat = 0; this.steps.shift(); }
    } else if ('go' in step) {
      const d = step.go - this.x, reach = MOUSE_SPEED * dt;
      if (Math.abs(d) <= reach) { this.x = step.go; this.steps.shift(); } else this.x += Math.sign(d) * reach;
    } else {
      this.x += step.leave * (this.fled ? MOUSE_FLEES : MOUSE_SPEED) * dt;
      if (this.x < view.from - MARGIN || this.x > view.to + MARGIN) { this.stop(); return; }
    }
    this.face();
    this.clock += dt;
    if (this.clock >= 1 / FPS) { this.clock %= 1 / FPS; this.frame++; this.draw(); }
    this.place();
  }

  place() { this.host.setAttribute('transform', `translate(${this.x.toFixed(1)} ${this.ground}) scale(${this.dir} 1)`); }

  draw() {
    const s = /** @type {any} */ (new Sketch(`mouse:${this.boil++ % 4}`, 80, 40));
    drawMouse(s, 0, 0, SIZE, { pose: this.pose, f: this.frame });
    this.host.innerHTML = inked(s.out.join(''));
    this.place();
  }
}
