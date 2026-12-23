// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Dog, dogPause, dogFirstPause, pickOuting, planOuting, tossSpeed, ballStep, DOG_SPEED, DOG_NEAR, DOG_FOLLOWS, DOG_WAITS, BALL_SIZE } from '../src/dog.js';
import { Sketch } from '../../planning/design-language/tools/sketch.mjs';
import { drawDog, drawBall, drawBedBack, drawBedFront } from '../../planning/design-language/tools/dog.mjs';
import { MOVES } from '../../planning/design-language/tools/figure-sheets.mjs';
import { Theo } from '../src/theo.js';
import { BED_X, PLACES, WORLD, FLOOR } from '../src/world.js';

const ROOM = { bedX: BED_X, ground: FLOOR + 2, from: 30, to: WORLD - 30 };
const VIEW = { from: 0, to: 1280 };
/** Random numbers that are always the same. @param {number} seed */
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const host = () => /** @type {any} */ ({ innerHTML: '', setAttribute() {} });
const hosts = () => ({ bed: host(), dog: host(), rim: host(), ball: host() });
/**
 * Lets time pass until something holds.
 * @param {Dog} dog @param {{ x: number, walking: boolean }} theo @param {() => boolean} until @param {number} most seconds
 * @param {(dt: number) => void} [each] @returns {number} the seconds it took
 */
function run(dog, theo, until, most, each) {
  const dt = 1 / 30;
  let t = 0;
  for (; t < most && !until(); t += dt) { each?.(dt); dog.tick(dt, theo); }
  assert.ok(until(), `not within ${most} s: he is at "${dog.doing}", x = ${dog.x.toFixed(0)}`);
  return t;
}
const inBed = (/** @type {Dog} */ dog) => dog.resting && dog.x === BED_X && dog.front === 0 && dog.rear === 0 && dog.dir === 1;

test('the bed is beside the counter, and neither the counter nor a bench stands on it', () => {
  assert.ok(BED_X - 77 >= PLACES[0].x + 74, 'the counter reaches into the bed');
  assert.ok(BED_X + 64 <= PLACES[1].x - 56, 'the first bench reaches into the bed');
  assert.ok(Math.abs(BED_X - PLACES[0].x) < 200, 'the bed is close to the door');
});

test('he seldom gets up: every ten to twenty-five minutes, and a sitting has its chance', () => {
  assert.equal(dogPause(0), 10 * 60e3);
  assert.ok(dogPause(0.999999) <= 25 * 60e3 && dogPause(0.999999) > 24.9 * 60e3);
  assert.equal(dogFirstPause(0.5, 0), 0);
  assert.ok(dogFirstPause(0.5, 0.999) < dogPause(0.5));
});

test('mostly he walks around; more seldom he comes to Theo; most seldom he brings the ball', () => {
  const count = { stroll: 0, visit: 0, ball: 0 };
  for (let i = 0; i < 1000; i++) count[pickOuting(i / 1000)]++;
  assert.ok(count.stroll > count.visit && count.visit > count.ball && count.ball > 0, JSON.stringify(count));
  assert.ok(count.ball <= 150, 'the ball is rare');
});

test('most of the time he lies in his bed, asleep, the ball beside him', () => {
  const dog = new Dog(null, ROOM);
  for (let i = 0; i < 30 * 120; i++) dog.tick(1 / 30, { x: 600, walking: i % 200 < 100 });
  assert.ok(inBed(dog) && dog.asleep);
  assert.equal(dog.ball.where, 'bed');
  assert.equal(dog.pose().eyes, 'closed');
  assert.equal(dog.wants, false);
});

test('a walk around: up, somewhere not far, a sniff, back to bed, down; slowly', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const dog = new Dog(null, ROOM), theo = { x: 700, walking: false };
    dog.start('stroll', { from: seed * 60, to: seed * 60 + (seed % 2 ? 1280 : 380) }, dice(seed));
    assert.ok(dog.out);
    let furthest = 0, before = dog.x, sniffed = false;
    const took = run(dog, theo, () => dog.resting, 120, (dt) => {
      assert.ok(Math.abs(dog.x - before) <= DOG_SPEED * dt + 1e-6, 'he is never fast');
      before = dog.x;
      furthest = Math.max(furthest, Math.abs(dog.x - BED_X));
      if (dog.head > 0.9 && dog.front === 1) sniffed = true;
      assert.equal(dog.ball.where, 'bed', 'the ball stays in the bed');
    });
    assert.ok(furthest >= 100 && furthest <= 660, `seed ${seed}: he went ${furthest.toFixed(0)} from his bed`);
    assert.ok(sniffed, `seed ${seed}: he sniffs at the floor`);
    assert.ok(took > 10, `seed ${seed}: it took ${took.toFixed(0)} s`);
    assert.ok(inBed(dog), `seed ${seed}: he lies in his bed again`);
    run(dog, theo, () => dog.asleep, 3);
  }
});

test('a visit: he walks up to Theo, stops beside him, wags his tail and goes back', () => {
  const dog = new Dog(null, ROOM), theo = { x: BED_X + 420, walking: false };
  dog.start('visit', VIEW, dice(3));
  run(dog, theo, () => dog.doing === 'stay', 30);
  assert.ok(Math.abs(dog.x - (theo.x - DOG_NEAR)) < 1, 'he stands beside Theo');
  assert.equal(dog.dir, 1, 'and faces him');
  dog.tick(1 / 30, theo);
  assert.ok(dog.wagging && dog.pose().wagging && dog.pose().tongue);
  assert.ok(dog.pose().head < 0 || dog.head > -0.5, 'he looks up at him');
  run(dog, theo, () => dog.resting, 60);
  assert.ok(inBed(dog));
});

test('he comes from the other side too, and stands in his bed if Theo stands right beside it', () => {
  const left = new Dog(null, ROOM), theo = { x: PLACES[0].x - 60, walking: false };
  left.start('visit', VIEW, dice(5));
  run(left, theo, () => left.doing === 'stay', 30);
  assert.ok(Math.abs(left.x - (theo.x + DOG_NEAR)) < 1);
  assert.equal(left.dir, -1);
  const lazy = new Dog(null, ROOM), near = { x: BED_X + DOG_NEAR, walking: false };
  lazy.start('visit', VIEW, dice(5));
  run(lazy, near, () => lazy.doing === 'stay', 30);
  assert.equal(lazy.x, BED_X);
});

test('a Theo who walks away is followed for a while; then the dog gives up and goes home', () => {
  const dog = new Dog(null, ROOM), theo = { x: BED_X + 300, walking: true };
  dog.start('visit', VIEW, dice(7));
  const took = run(dog, theo, () => dog.resting, 200, (dt) => { theo.x = Math.min(WORLD - 60, theo.x + 60 * dt); });
  assert.ok(took > DOG_FOLLOWS, 'he tried for a while');
  assert.ok(inBed(dog));
});

test('the ball: he takes it from his bed, brings it to Theo, puts it down and waits', () => {
  const dog = new Dog(null, ROOM), theo = { x: BED_X + 380, walking: false };
  let told = 0;
  dog.onWants = () => { told++; };
  dog.start('ball', VIEW, dice(9));
  run(dog, theo, () => dog.ball.where === 'mouth', 15);
  assert.ok(dog.pose().ball, 'the ball is in his mouth');
  assert.ok(Math.abs(dog.x - BED_X) < 30, 'he took it in his bed');
  run(dog, theo, () => dog.wants, 30);
  assert.equal(told, 1);
  assert.equal(dog.ball.where, 'floor');
  assert.ok(dog.ball.x > dog.x && dog.ball.x < theo.x, 'the ball lies between the dog and Theo');
  assert.ok(Math.abs(dog.ball.y - (ROOM.ground - BALL_SIZE)) < 0.01, 'on the floor');
  assert.ok(theo.x - dog.ball.x > 40 && theo.x - dog.ball.x < 80, 'within Theo\'s reach, and not under him');
  dog.tick(1 / 30, theo);
  assert.ok(dog.wagging);
});

test('Theo throws the ball: the dog watches, fetches it and carries it back to his bed', () => {
  for (const [way, far] of [[1, 380], [1, 160], [-1, 240]]) {
    const dog = new Dog(null, ROOM), theo = { x: BED_X + 700, walking: false };
    dog.start('ball', VIEW, dice(11));
    run(dog, theo, () => dog.wants, 40);
    dog.thrown(way, theo.x, FLOOR + 10, far);
    assert.equal(dog.wants, false);
    run(dog, theo, () => dog.ball.where === 'hand', 1);
    let top = 1e9, start = dog.x;
    run(dog, theo, () => dog.ball.where === 'floor', 6, () => { top = Math.min(top, dog.ball.y); assert.equal(dog.x, start, 'he does not run after a ball in the air'); });
    assert.ok(top < FLOOR - 120, 'the ball flies in a bow');
    assert.ok(Math.abs(Math.abs(dog.ball.x - theo.x) - far) < far * 0.12, `thrown ${far}: it lies ${Math.abs(dog.ball.x - theo.x).toFixed(0)} away`);
    assert.equal(Math.sign(dog.ball.x - theo.x), way);
    const lay = dog.ball.x;
    run(dog, theo, () => dog.ball.where === 'mouth', 60);
    assert.ok(Math.abs(dog.x - lay) < 60, 'he went to where it lay');
    run(dog, theo, () => dog.resting, 90);
    assert.ok(inBed(dog), 'he is back in his bed');
    assert.equal(dog.ball.where, 'bed');
    assert.ok(Math.abs(dog.ball.x - (BED_X - 57 * 1.1)) < 0.01, 'and the ball is in its place');
  }
});

test('a ball that is not thrown: after a while he takes it up and carries it home', () => {
  const dog = new Dog(null, ROOM), theo = { x: BED_X + 300, walking: false };
  let told = 0;
  dog.onWants = () => { told++; };
  dog.start('ball', VIEW, dice(13));
  run(dog, theo, () => dog.wants, 30);
  const waited = run(dog, theo, () => !dog.wants, DOG_WAITS + 2);
  assert.ok(waited > DOG_WAITS - 2);
  assert.equal(told, 2);
  dog.thrown(1, theo.x, FLOOR + 10, 300);
  assert.equal(dog.toss, null, 'too late to throw it');
  run(dog, theo, () => dog.resting, 60);
  assert.equal(dog.ball.where, 'bed');
  assert.ok(inBed(dog));
});

test('a ball thrown at the wall comes back from it and stays in the room', () => {
  const room = { ...ROOM, to: BED_X + 700 }, dog = new Dog(null, room), theo = { x: BED_X + 600, walking: false };
  dog.haste = 4;
  dog.start('ball', VIEW, dice(15));
  run(dog, theo, () => dog.wants, 60);
  dog.haste = 1;
  dog.thrown(1, theo.x, FLOOR + 10, 380);
  run(dog, theo, () => dog.ball.where === 'air', 2);
  let touched = false;
  run(dog, theo, () => dog.ball.where === 'floor', 8, () => { assert.ok(dog.ball.x >= room.from && dog.ball.x <= room.to); touched ||= dog.ball.x === room.to; });
  assert.ok(touched, 'it reached the wall');
  assert.ok(dog.ball.x < room.to - 10, 'and came back from it');
});

test('a throw goes as far as it is meant to', () => {
  for (const far of [160, 240, 380]) {
    const b = { x: 0, y: -100, vx: tossSpeed(far), vy: -420 };
    for (let i = 0; i < 2400 && !ballStep(b, 1 / 120, 0, -1e9, 1e9); i++);
    assert.ok(Math.abs(b.x - far) < 3, `${far}: ${b.x.toFixed(1)}`);
  }
});

test('nothing can be thrown, and nothing starts, while he is busy with something else', () => {
  const dog = new Dog(null, ROOM), theo = { x: 700, walking: false };
  dog.thrown(1, 700, FLOOR + 10, 300);
  assert.ok(dog.resting && dog.ball.where === 'bed');
  dog.start('stroll', VIEW, dice(17));
  const plan = JSON.stringify(dog.steps);
  dog.start('ball', VIEW, dice(18));
  assert.equal(JSON.stringify(dog.steps), plan);
  run(dog, theo, () => dog.resting, 120);
});

test('Theo is back: the tail thumps in the bed; after a long absence the dog gets up and comes', () => {
  const dog = new Dog(null, ROOM), theo = { x: PLACES[1].x - 70, walking: false };
  dog.greet();
  dog.tick(1 / 30, theo);
  assert.ok(dog.wagging && !dog.asleep && !dog.out);
  run(dog, theo, () => dog.resting, 5);
  assert.ok(inBed(dog));
  dog.greet(true);
  run(dog, theo, () => dog.doing === 'stay', 20);
  assert.ok(dog.front === 1 && dog.rear === 1);
  run(dog, theo, () => dog.resting, 30);
});

test('an outing is planned as steps that start with getting up and end with going home', () => {
  for (const kind of /** @type {const} */ (['stroll', 'visit', 'ball'])) {
    for (let seed = 1; seed < 30; seed++) {
      const steps = planOuting(kind, BED_X, { from: seed * 70, to: seed * 70 + 400 }, dice(seed));
      assert.ok('up' in steps[0] && 'home' in steps[steps.length - 1]);
      for (const s of steps) if ('go' in s) assert.ok(s.go >= BED_X - 150 && s.go <= BED_X + 650, `${kind}: too far, ${s.go}`);
    }
  }
});

test('he, his bed and his ball can be drawn in every pose, and are drawn into the workshop', () => {
  for (const front of [0, 0.5, 1]) for (const rear of [0, 0.5, 1]) for (const head of [-0.5, 0, 1]) for (const phase of [null, 0, 0.3, 0.7]) {
    const s = /** @type {any} */ (new Sketch('dog-test', 200, 100));
    drawDog(s, 0, 0, 1.1, { front, rear, head, phase, tail: 0.5, wagging: head < 0, tongue: head < 0, ball: head === 0, eyes: head === 1 ? 'closed' : 'open', breath: 0.5 });
    const out = s.out.join('');
    assert.ok(out.length > 1500);
    assert.doesNotMatch(out, /NaN|undefined|Infinity/, JSON.stringify({ front, rear, head, phase }));
  }
  const s = /** @type {any} */ (new Sketch('bed-test', 200, 100));
  drawBedBack(s, 0, 0, 1.1); drawBedFront(s, 0, 0, 1.1); drawBall(s, 0, 0, 6);
  assert.doesNotMatch(s.out.join(''), /NaN|undefined|Infinity/);
  const h = hosts(), dog = new Dog(h, ROOM);
  assert.ok(h.bed.innerHTML.length > 200 && h.rim.innerHTML.length > 200 && h.dog.innerHTML.length > 1500 && h.ball.innerHTML.includes('circle'));
  dog.start('ball', VIEW, dice(21));
  run(dog, { x: 700, walking: false }, () => dog.ball.where === 'mouth', 15);
  assert.equal(h.ball.innerHTML, '', 'the ball is not in the bed while he carries it');
  assert.doesNotMatch(h.dog.innerHTML, /NaN|undefined|Infinity/);
});

test('Theo can throw to both sides, with the ball in his hand on the way', () => {
  for (const move of ['throwL', 'throwR']) {
    assert.ok(/** @type {any} */ (MOVES)[move], move);
    const h = /** @type {any} */ ({ innerHTML: '' }), theo = new Theo(h, { x: 0, y: 638, h: 128 });
    theo.play([move], null, 'throw');
    let held = 0;
    for (let i = 0; i < /** @type {any} */ (MOVES)[move].n - 1; i++) {
      assert.doesNotMatch(h.innerHTML, /NaN|undefined|Infinity/, `${move}, frame ${i}`);
      if (h.innerHTML.includes('<circle')) held++;
      theo.tick(1 / 9 + 1e-6);
    }
    assert.equal(held, 2, 'the ball is in his hand for two frames');
    theo.tick(1 / 9 + 1e-6);
    assert.equal(theo.busy, false);
  }
});
