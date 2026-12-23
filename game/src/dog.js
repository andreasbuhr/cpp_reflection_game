// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The dog of the workshop: a golden retriever, very old, very lazy and very
// slow. Most of the time he lies in his bed beside the counter, asleep, with
// an old tennis ball next to him. Seldom he gets up, walks around and lies
// down again. More seldom he walks up to Theo and wags his tail. And very,
// very seldom he brings Theo the ball, puts it down and waits: then Theo can
// throw it, and the dog fetches it and carries it back to his bed.
// He gives nothing and scores nothing.

import { Sketch } from '../../planning/design-language/tools/sketch.mjs';
import { drawDog, drawBall, drawBedBack, drawBedFront, BED, BALL_R, DOG_STRIDE } from '../../planning/design-language/tools/dog.mjs';
import { inked } from './theo.js';

/** How big he is drawn: about 58 high at the shoulder, where Theo is 128 high. */
export const DOG_SIZE = 1.1;
const U = DOG_SIZE;
/** Units per second. Theo walks seven times as fast. */
export const DOG_SPEED = 46;
/** Where he stops beside Theo: so far from his middle to Theo's. */
export const DOG_NEAR = 112;
/** He goes to Theo only when Theo is not further from the bed than this. */
export const DOG_RANGE = 1000;
/** How long he follows a Theo who walks away, and how long he waits for the ball to be thrown: seconds. */
export const DOG_FOLLOWS = 40, DOG_WAITS = 45;
/** From his middle to his nose when it is on the floor: there he takes the ball up and puts it down. */
const NOSE = 44 * U;
/** Where he stands in his bed to reach the ball's place at its left end, facing left. */
const AT_BALL = -BED.ball[0] * U - NOSE;
/** Seconds to get the front up, and then the rear; and to lower or raise the head. */
const RISE = 1.3, NOD = 0.45;
/** The radius of the ball in the workshop. */
export const BALL_SIZE = BALL_R * U;

/** The time between two outings: ten to twenty-five minutes of the workshop being in view, in milliseconds. @param {number} r a random number from 0 up to 1 */
export function dogPause(r) { return (600 + 900 * r) * 1000; }
/**
 * The time until the first outing after the game was opened: a part of a pause,
 * as if the game had been open before. So a short sitting has its fair chance.
 * @param {number} r @param {number} part random numbers from 0 up to 1
 */
export function dogFirstPause(r, part) { return dogPause(r) * part; }
/**
 * What an outing is: mostly a walk around, more seldom a visit to Theo, and very seldom the ball.
 * @param {number} r a random number from 0 up to 1 @returns {'stroll' | 'visit' | 'ball'}
 */
export function pickOuting(r) { return r < 0.6 ? 'stroll' : r < 0.88 ? 'visit' : 'ball'; }

/**
 * @typedef {{ up: true } | { down: true } | { face: -1 | 1, t?: number } | { go: number } | { follow: number, t?: number }
 *   | { stay: number, head?: number, wag?: boolean, t?: number } | { take: true, got?: boolean } | { put: true, got?: boolean }
 *   | { wait: number, t?: number } | { watch: true, t?: number } | { fetch: true } | { home: true } | { thump: number, t?: number }} Step
 */

/**
 * An outing, as a list of steps.
 * @param {'stroll' | 'visit' | 'ball'} kind
 * @param {number} bedX where the bed is
 * @param {{ from: number, to: number }} view the part of the workshop that is to be seen
 * @param {() => number} rnd random numbers from 0 up to 1
 * @returns {Step[]}
 */
export function planOuting(kind, bedX, view, rnd) {
  if (kind === 'visit') return [{ up: true }, { follow: DOG_FOLLOWS }, { stay: 4 + 2.5 * rnd(), head: -0.5, wag: true }, { home: true }];
  if (kind === 'ball') {
    return [{ up: true }, { go: bedX - AT_BALL }, { face: -1 }, { take: true }, { follow: DOG_FOLLOWS }, { put: true }, { wait: DOG_WAITS }, { take: true }, { home: true }];
  }
  // A walk around: to a place that is to be seen, not far from the bed, a sniff at the floor, perhaps a second place, and home.
  const least = bedX - 150, most = bedX + 650;
  const within = (/** @type {number} */ x) => Math.max(least, Math.min(most, x));
  let first = within(view.from + 60 + rnd() * Math.max(0, view.to - view.from - 120));
  if (Math.abs(first - bedX) < 120) first = bedX + (first < bedX - 40 ? -130 : 150 + 120 * rnd());
  /** @type {Step[]} */
  const steps = [{ up: true }, { go: first }, { stay: 2 + 2 * rnd(), head: 1 }];
  if (rnd() < 0.5) {
    const second = within(first + (rnd() < 0.5 ? -1 : 1) * (80 + 130 * rnd()));
    if (Math.abs(second - first) > 40) steps.push({ go: second }, { stay: 1.5 + 1.5 * rnd(), head: 0.1 });
  }
  steps.push({ home: true });
  return steps;
}

// ---- the ball in the air and on the floor
const GRAVITY = 1500, BOUNCE = 0.5, GRIP = 0.72, ROLL = 320;
/**
 * Moves a thrown ball on by dt seconds.
 * @param {{ x: number, y: number, vx: number, vy: number }} b @param {number} dt
 * @param {number} floor where the middle of a lying ball is @param {number} from @param {number} to the walls
 * @returns {boolean} the ball lies still
 */
export function ballStep(b, dt, floor, from, to) {
  if (b.vy !== 0 || b.y < floor) {
    b.vy += GRAVITY * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= floor) {
      b.y = floor;
      if (b.vy > 140) { b.vy = -b.vy * BOUNCE; b.vx *= GRIP; } else b.vy = 0;
    }
  } else {
    const less = ROLL * dt;
    if (Math.abs(b.vx) <= less) { b.vx = 0; return true; }
    b.vx -= Math.sign(b.vx) * less; b.x += b.vx * dt;
  }
  if (b.x < from) { b.x = from; b.vx = Math.abs(b.vx) * 0.5; }
  if (b.x > to) { b.x = to; b.vx = -Math.abs(b.vx) * 0.5; }
  return false;
}
/** How fast upwards a ball is thrown, and from how high above the floor. */
const TOSS_UP = 420, TOSS_HEIGHT = 100;
/** How fast sideways a ball must be thrown to come to rest so far away. @param {number} far */
export function tossSpeed(far) {
  const lands = (/** @type {number} */ vx) => {
    const b = { x: 0, y: -TOSS_HEIGHT, vx, vy: -TOSS_UP };
    for (let i = 0; i < 2400 && !ballStep(b, 1 / 120, 0, -1e9, 1e9); i++);
    return b.x;
  };
  let low = 20, high = 1200;
  for (let i = 0; i < 14; i++) { const mid = (low + high) / 2; if (lands(mid) < far) low = mid; else high = mid; }
  return (low + high) / 2;
}
/** After the throw begins: when Theo has the ball in his hand, and when it leaves the hand. Seconds; they fit the frames of his move. */
const TOSS_PICKS = 2 / 9, TOSS_FLIES = 4 / 9;

const toward = (/** @type {number} */ now, /** @type {number} */ want, /** @type {number} */ most) => (Math.abs(want - now) <= most ? want : now + Math.sign(want - now) * most);

export class Dog {
  /**
   * @param {{ bed: Element, dog: Element, rim: Element, ball: Element } | null} hosts SVG groups in the long workshop, from back to front; null draws nothing
   * @param {{ bedX: number, ground: number, from: number, to: number }} room where the bed is, where his feet are, and the walls for the ball
   */
  constructor(hosts, room) {
    this.hosts = hosts; this.bedX = room.bedX; this.ground = room.ground; this.walls = { from: room.from, to: room.to };
    this.x = room.bedX;
    /** @type {-1 | 1} */ this.dir = 1;
    /** @type {Step[]} */ this.steps = [];
    // The pose: 0 lying, 1 standing, for the front and the rear; the head from -0.5 (looking up) to 1 (on the floor).
    this.front = 0; this.rear = 0; this.head = 1;
    this.asleep = true; this.wagging = false; this.walking = false;
    this.walked = 0;                 // how far he has walked, for the place of the paws
    this.time = 0; this.dozed = 9;
    /** The ball: where it is, and its middle while it lies on the floor or flies. */
    this.ball = { /** @type {'bed' | 'mouth' | 'floor' | 'hand' | 'air'} */ where: 'bed', x: 0, y: 0, vx: 0, vy: 0 };
    this.ballHome();
    /** He has put the ball down for Theo and waits for it to be thrown. */
    this.wants = false;
    /** Called when `wants` changes. @type {(() => void) | null} */ this.onWants = null;
    /** A throw that has begun. @type {{ t: number, dir: number, x: number, y: number, far: number } | null} */ this.toss = null;
    /** Everything goes so many times as fast: for trying him out. */
    this.haste = 1;
    this.clock = 0; this.boil = 0; this.ballShown = '';
    if (hosts) {
      const back = /** @type {any} */ (new Sketch('dog-bed', 200, 60)), rim = /** @type {any} */ (new Sketch('dog-bed-rim', 200, 60));
      drawBedBack(back, this.bedX, this.ground, U); drawBedFront(rim, this.bedX, this.ground, U);
      hosts.bed.innerHTML = inked(back.out.join('')); hosts.rim.innerHTML = inked(rim.out.join(''));
    }
    this.draw(); this.showBall();
  }

  /** Asleep in his bed, or on his way to sleep there: nothing is planned. */
  get resting() { return this.steps.length === 0; }
  /** Up and about. */
  get out() { return this.steps.length > 0 && !('thump' in this.steps[0]); }
  /** What he is doing, as a word: for trying him out. */
  get doing() { const s = this.steps[0]; return s ? Object.keys(s)[0] : this.asleep ? 'asleep' : 'resting'; }

  ballHome() { this.ball.where = 'bed'; this.ball.x = this.bedX + BED.ball[0] * U; this.ball.y = this.ground + BED.ball[1] * U; this.ball.vx = this.ball.vy = 0; }
  /** How far above the floor he is: the bed has a cushion. */
  get raised() { return BED.floor * U * Math.max(0, Math.min(1, (62 * U - Math.abs(this.x - this.bedX)) / (30 * U))); }

  /**
   * He sets out, if he lies in his bed.
   * @param {'stroll' | 'visit' | 'ball'} kind @param {{ from: number, to: number }} view @param {() => number} [rnd]
   */
  start(kind, view, rnd = Math.random) {
    if (!this.resting && !('thump' in this.steps[0])) return;
    if (kind === 'ball' && this.ball.where !== 'bed') kind = 'visit';
    this.steps = planOuting(kind, this.bedX, view, rnd);
  }

  /** Theo is back. The tail thumps; after a long absence he comes to him. @param {boolean} [comes] */
  greet(comes = false) {
    if (!this.resting) return;
    this.steps = comes ? planOuting('visit', this.bedX, { from: this.bedX, to: this.bedX }, Math.random) : [{ thump: 3.5 }];
  }

  /**
   * Theo takes the ball up and throws it.
   * @param {number} dir -1 or 1 @param {number} x where Theo stands @param {number} y where his feet are @param {number} far how far the ball is to go
   */
  thrown(dir, x, y, far) {
    if (!this.wants) return;
    this.setWants(false);
    this.toss = { t: 0, dir, x, y, far };
    this.steps = [{ watch: true }, { fetch: true }, { home: true }];
  }

  /** @param {boolean} wants */
  setWants(wants) { if (this.wants !== wants) { this.wants = wants; this.onWants?.(); } }

  /**
   * @param {number} dt seconds
   * @param {{ x: number, walking: boolean }} theo
   */
  tick(dt, theo) {
    dt *= this.haste;
    this.time += dt;
    this.fly(dt);
    this.walking = false; this.wagging = false;
    let front = 0, rear = 0, head = 1;          // what the pose goes towards
    const step = this.steps[0];
    const next = () => { this.steps.shift(); };
    if (!step) {
      // In his bed. The eyes close after a moment.
      this.dozed += dt;
      if (this.dozed > 1.2) this.asleep = true;
    } else {
      this.asleep = false; this.dozed = 0;
      front = rear = 1; head = 0.1;
      if ('up' in step) {
        // The front first, then the rear: an old dog takes his time.
        rear = this.front >= 1 ? 1 : 0;
        if (this.front >= 1 && this.rear >= 1) next();
      } else if ('down' in step) {
        rear = 0; front = this.rear <= 0 ? 0 : 1; head = this.front <= 0 ? 1 : 0.3;
        if (this.front <= 0 && this.rear <= 0) next();
      } else if ('thump' in step) {
        front = rear = 0; head = 0.15; this.wagging = true;
        step.t = (step.t ?? 0) + dt;
        if (step.t >= step.thump) next();
      } else if ('face' in step) {
        this.dir = step.face;
        step.t = (step.t ?? 0) + dt;
        if (step.t >= 0.35) next();
      } else if ('go' in step) {
        if (this.walk(step.go, dt)) next();
      } else if ('follow' in step) {
        // To Theo: beside him, on the side the dog comes from. A Theo who walks on is followed, for a while.
        const side = theo.x >= this.x ? 1 : -1;
        const there = this.walk(Math.max(this.walls.from, Math.min(this.walls.to, theo.x - side * DOG_NEAR)), dt);
        step.t = (step.t ?? 0) + dt;
        if (there && !theo.walking) { this.dir = side; next(); }
        else if (step.t >= step.follow) this.steps = [{ home: true }];        // he gives up, and takes the ball home if he has it
      } else if ('stay' in step) {
        head = step.head ?? 0.1; this.wagging = !!step.wag;
        step.t = (step.t ?? 0) + dt;
        if (step.t >= step.stay) next();
      } else if ('take' in step) {
        head = step.got ? 0.1 : 1;
        if (!step.got && this.head >= 0.97) { step.got = true; if (this.ball.where === 'bed' || this.ball.where === 'floor') this.ball.where = 'mouth'; }
        else if (step.got && this.head <= 0.15) next();
      } else if ('put' in step) {
        head = step.got ? 0.1 : 1;
        if (!step.got && this.head >= 0.97) {
          step.got = true;
          if (this.ball.where === 'mouth') {
            this.ball.where = 'floor'; this.ball.x = this.x + this.dir * NOSE; this.ball.y = this.ground - BALL_SIZE; this.ball.vx = this.ball.vy = 0;
            if (Math.abs(this.ball.x - (this.bedX + BED.ball[0] * U)) < 14 * U) this.ballHome();
          }
        } else if (step.got && this.head <= 0.15) next();
      } else if ('wait' in step) {
        // The ball lies in front of Theo. Up at him, the tail going.
        head = -0.5; this.wagging = true;
        this.setWants(this.ball.where === 'floor');
        step.t = (step.t ?? 0) + dt;
        if (step.t >= step.wait) { this.setWants(false); next(); }
      } else if ('watch' in step) {
        // The ball flies. He looks after it, and only then sets off.
        head = -0.2; this.wagging = true;
        if (this.ball.where === 'air' && Math.abs(this.ball.x - this.x) > 30) this.dir = this.ball.x > this.x ? 1 : -1;
        if (this.ball.where === 'floor' && !this.toss) { step.t = (step.t ?? 0) + dt; if (step.t >= 0.7) next(); }
      } else if ('fetch' in step) {
        const side = this.ball.x >= this.x ? 1 : -1;
        this.steps.splice(0, 1, { go: this.ball.x - side * NOSE }, { face: side }, { take: true });
      } else if ('home' in step) {
        /** @type {Step[]} */
        const way = this.ball.where === 'mouth'
          ? [{ go: this.bedX - AT_BALL }, { face: -1 }, { put: true }, { go: this.bedX }, { face: 1 }, { down: true }]
          : [{ go: this.bedX }, { face: 1 }, { down: true }];
        this.steps.splice(0, 1, ...way);
      }
    }
    if (this.steps.length === 0 && step) { this.dozed = 0; }
    // The body follows, slowly.
    this.front = toward(this.front, front, dt / RISE);
    this.rear = toward(this.rear, rear, dt / RISE);
    this.head = toward(this.head, head, (dt / NOD) * (this.front < 1 ? 0.6 : 1));
    this.clock += dt / this.haste;
    const fps = this.steps.length || !this.asleep ? 8 : 2.5;
    if (this.clock >= 1 / fps) { this.clock = 0; this.draw(); }
    this.place();
    this.showBall();
  }

  /** One bit of the way to x. @param {number} x @param {number} dt @returns {boolean} he is there */
  walk(x, dt) {
    const d = x - this.x;
    if (d === 0) return true;
    this.dir = d > 0 ? 1 : -1;
    const way = Math.min(Math.abs(d), DOG_SPEED * dt);
    this.x += this.dir * way; this.walked += way; this.walking = true;
    return false;
  }

  /** The throw, and the ball in the air. @param {number} dt */
  fly(dt) {
    const b = this.ball, toss = this.toss;
    if (toss) {
      toss.t += dt;
      if (toss.t >= TOSS_PICKS && b.where === 'floor') b.where = 'hand';
      if (toss.t >= TOSS_FLIES) {
        b.where = 'air'; b.x = toss.x; b.y = toss.y - TOSS_HEIGHT; b.vx = toss.dir * tossSpeed(toss.far); b.vy = -TOSS_UP;
        this.toss = null;
      }
    }
    if (b.where === 'air' && ballStep(b, dt, this.ground - BALL_SIZE, this.walls.from, this.walls.to)) b.where = 'floor';
  }

  place() { this.hosts?.dog.setAttribute('transform', `translate(${this.x.toFixed(1)} ${(this.ground + this.raised).toFixed(1)}) scale(${this.dir} 1)`); }

  /** The pose, as the drawing takes it. */
  pose() {
    const lying = this.front <= 0 && this.rear <= 0;
    const wag = this.wagging ? Math.sin(this.time * 2 * Math.PI * 2.3) : this.walking ? 0.3 * Math.sin(this.time * 2 * Math.PI * 0.8) : 0;
    return {
      front: this.front, rear: this.rear, head: this.head,
      phase: this.walking ? (this.walked / (DOG_STRIDE * U)) % 1 : null,
      tail: wag, wagging: this.wagging,
      eyes: this.asleep ? 'closed' : 'open',
      tongue: this.wagging && !lying && this.ball.where !== 'mouth',
      ball: this.ball.where === 'mouth',
      breath: lying ? Math.sin(this.time * 2 * Math.PI / 4.5) : 0,
      shadow: this.raised === 0,
    };
  }

  draw() {
    if (!this.hosts) return;
    const s = /** @type {any} */ (new Sketch(`dog:${this.boil++ % 4}`, 160, 90));
    drawDog(s, 0, 0, U, this.pose());
    this.hosts.dog.innerHTML = inked(s.out.join(''));
    this.place();
  }

  /** The ball where it lies or flies. In the mouth it is part of the dog; in Theo's hand it is part of Theo. */
  showBall() {
    if (!this.hosts) return;
    const b = this.ball, shown = b.where === 'bed' || b.where === 'floor' || b.where === 'air';
    if (shown !== (this.ballShown !== '')) {
      if (shown) { const s = /** @type {any} */ (new Sketch('ball', 20, 20)); drawBall(s, 0, 0, BALL_SIZE); this.hosts.ball.innerHTML = s.out.join(''); } else this.hosts.ball.innerHTML = '';
    }
    const at = shown ? `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${((b.x / BALL_SIZE) * 57.3 % 360).toFixed(0)})` : '';
    if (at !== this.ballShown) { this.ballShown = at; if (shown) this.hosts.ball.setAttribute('transform', at); }
  }
}
