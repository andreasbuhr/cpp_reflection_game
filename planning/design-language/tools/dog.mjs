// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// @ts-nocheck  (plain drawing code; the game checks its own files only)
// The dog of the workshop: a golden retriever, very old, very lazy and very
// slow, with a white muzzle. He is drawn in his own units: about 100 long from
// the rump to the nose and 53 high at the shoulder, feet on the ground at
// y = 0, y growing downwards, nose to the right. Whoever draws him turns him
// round. A pose is a plain object; anything left out takes the value in
// DOG_REST. His bed and his old tennis ball are drawn here too.
import { INK } from './sketch.mjs';
import { C } from './glyphs.mjs';

export const DC = {
  fur: '#e6b05c', shade: '#cf9742', feather: '#f3d596', white: '#faf2e2', tongue: '#ef8fa6', collar: '#6f9fd0',
  ball: '#c3c067', ballDirt: '#8e8052', seam: '#ece8cf', bed: '#b8c9dc', bedRim: '#8ea9c6', cushion: '#e9dfc8',
};

export const DOG_REST = {
  front: 1,        // 0 = chest on the ground, 1 = standing on the front legs
  rear: 1,         // 0 = haunches on the ground, 1 = standing on the hind legs
  head: 0,         // 0 = carried, 1 = nose on the ground, below 0 = looking up
  phase: null,     // where in a step the walk is, from 0 up to 1; null = standing
  tail: 0,         // -1 to 1: where the tail is in a wag
  wagging: false,  // small strokes beside the tail
  eyes: 'open',    // open | closed
  tongue: false,   // the mouth open, the tongue out
  ball: false,     // the tennis ball in the mouth
  breath: 0,       // -1 to 1: the back rises and sinks in sleep
  shadow: true,
};

/** The length of one full step of the walk, in the dog's units: the paws stay where they are set down. */
export const DOG_STRIDE = 48;
/** The share of a step that a paw is on the ground, and how far it reaches forward and back. */
const STANCE = 0.62, REACH = (STANCE * DOG_STRIDE) / 2;

const lerp = (a, b, t) => a + (b - a) * t;
const mix = ([ax, ay], [bx, by], t) => [lerp(ax, bx, t), lerp(ay, by, t)];

// Where a paw is in its step: how far forward of its place, and how high.
function paw(phase, offset) {
  if (phase === null) return [0, 0];
  const t = (((phase + offset) % 1) + 1) % 1;
  if (t < STANCE) return [lerp(REACH, -REACH, t / STANCE), 0];
  const v = (t - STANCE) / (1 - STANCE), e = v * v * (3 - 2 * v);
  return [lerp(-REACH, REACH, e), 5.5 * Math.sin(Math.PI * v)];
}

// An old tennis ball: dull, with a seam that has gone grey and dirt on it. r in the units of the page.
export function drawBall(s, x, y, r) {
  const f = (n) => n.toFixed(1);
  s.raw(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${DC.ball}" stroke="${INK}" stroke-width="${f(Math.max(1, r * 0.24))}"/>`
    + `<path d="M${f(x - r * 0.78)} ${f(y - r * 0.5)}Q${f(x - r * 0.05)} ${f(y - r * 0.1)} ${f(x - r * 0.35)} ${f(y + r * 0.86)}" fill="none" stroke="${DC.seam}" stroke-width="${f(Math.max(0.8, r * 0.2))}"/>`
    + `<circle cx="${f(x + r * 0.38)}" cy="${f(y - r * 0.3)}" r="${f(r * 0.24)}" fill="${DC.ballDirt}" stroke="none"/>`
    + `<circle cx="${f(x + r * 0.2)}" cy="${f(y + r * 0.45)}" r="${f(r * 0.16)}" fill="${DC.ballDirt}" stroke="none"/>`);
}

/** How big the ball is, in the dog's units. */
export const BALL_R = 5.6;

// The bed: a flat basket with a cushion, a worn rim and a patch. It reaches from
// -70 to 58 in the dog's units, so that the dog lies in it with his origin at
// x and the ball has its place at the left end. The back is drawn before the
// dog and the front rim after him: he lies in it.
export const BED = { from: -70, to: 58, floor: -6, ball: [-57, -12.5] };
export function drawBedBack(s, x, y, u) {
  const q = ([px, py]) => [x + px * u, y + py * u];
  s.ellipse(x - 6 * u, y + 1 * u, 68 * u, 4 * u, { fill: INK, fillOpacity: 0.12, stroke: false });
  s.curve([[-70, -3], [-71, -15], [-62, -22], [-30, -24], [20, -24], [50, -22], [59, -15], [58, -3], [20, 0], [-40, 0]].map(q), { closed: true, fill: DC.bed, single: true, rough: 0.4, width: Math.max(1.2, 1.8 * u) });
  s.curve([[-62, -6], [-56, -12], [-20, -13], [30, -13], [50, -11], [52, -6]].map(q), { fill: DC.cushion, single: true, rough: 0.4, width: Math.max(1, 1.2 * u) });
}
export function drawBedFront(s, x, y, u) {
  const q = ([px, py]) => [x + px * u, y + py * u];
  s.curve([[-71, -8], [-40, -6.5], [0, -6], [40, -6.5], [59, -8], [58, -1.5], [40, 0.6], [-52, 0.6], [-70, -1.5]].map(q), { closed: true, fill: DC.bedRim, single: true, rough: 0.35, width: Math.max(1.2, 1.8 * u) });
  // the patch, sewn on with a few stitches
  s.poly([[-26, -5.2], [-13, -5.4], [-13.5, -0.6], [-25.5, -0.4]].map(q), { fill: C.sticker, single: true, width: Math.max(0.9, 1.1 * u) });
  for (const px of [-23, -19.5, -16]) s.line(...q([px, -6.6]), ...q([px + 0.6, -4.2]), { single: true, width: Math.max(0.7, 0.8 * u) });
}

export function drawDog(s, x, y, u, pose = {}) {
  const p = { ...DOG_REST, ...pose };
  const w = (base) => Math.max(1, base * u);
  const q = ([px, py]) => [x + px * u, y + Math.min(py, 0) * u];     // nothing sinks into the floor
  const f = (n) => n.toFixed(1);
  const dot = ([cx, cy], r, fill) => s.raw(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${(r * u).toFixed(2)}" fill="${fill}" stroke="none"/>`);
  // A limb: a thick line of fur with an outline. The points are shaken once, so
  // that both lines agree. The outline is drawn at once; the fur is returned, to
  // be laid on later: over the body, so that a near leg grows out of it without a seam.
  const tube = (pts, r, fill) => {
    const P = pts.map(q).map(([px, py]) => [px + s.j(0.35), py + s.j(0.35)]);
    s.curve(P, { single: true, rough: 0, width: 2 * r * u + w(2.8) });
    return () => s.curve(P, { single: true, rough: 0, width: 2 * r * u, color: fill });
  };
  const blob = (pts, fill, st = {}) => s.curve(pts.map(q), { closed: true, fill, single: true, merge: true, rough: 0.3, width: w(1.5), ...st });

  const up = Math.min(p.front, p.rear), head = p.head;
  const step = p.phase === null ? 0 : Math.sin(4 * Math.PI * p.phase);
  // The height of the shoulders and of the hips. To reach the floor with the nose, the old dog bends his front legs.
  const S = lerp(-27, -53, p.front) + 7 * Math.max(0, head) * p.front + 0.9 * step;
  const Hp = lerp(-25, -50, p.rear) - 0.9 * step;

  if (p.shadow) s.ellipse(x + 4 * u, y + 1.2 * u, 46 * u, 4.2 * u, { fill: INK, fillOpacity: 0.12, stroke: false });

  // ---- legs. Each is { hip or shoulder, joints, paw }.
  const hind = (dx, offset) => {
    const [sw, lift] = paw(p.phase, offset);
    const B = [-29 + dx, Hp + 12];
    const K = mix([-15 + dx, -9], [-22 + dx + sw * 0.3, -25], p.rear);
    const Hk = mix([-27 + dx, -3.5], [-34 + dx + sw * 0.8, -12 - lift * 0.8], p.rear);
    const P = mix([-11 + dx, -2.5], [-30 + dx + sw, -2.5 - lift], p.rear);
    return { B, K, Hk, P };
  };
  const fore = (dx, offset) => {
    const [sw, lift] = paw(p.phase, offset);
    const A = [22 + dx, S + 16];
    const E = mix([31 + dx, -5], [19.5 + dx + sw * 0.35, (S + 16) * 0.55], p.front);
    const P = mix([50 + dx, -2.5], [22 + dx + sw, -2.5 - lift], p.front);
    return { A, E, P };
  };
  const pawAt = (P, fill) => () => blob([[P[0] - 4.5, P[1] - 2.2], [P[0] + 3, P[1] - 2.8], [P[0] + 6.5, P[1] + 0.6], [P[0] + 5, P[1] + 2.5], [P[0] - 4.5, P[1] + 2.5]], fill);
  // Each returns what is still to be painted over the outlines: the fur, then the paw.
  const drawHind = (l, fill) => [tube([l.K, l.Hk, l.P], 3.5, fill), tube([l.B, l.K], 7, fill), pawAt(l.P, fill)];
  const drawFore = (l, fill) => [tube([l.A, l.E, l.P], 4, fill), pawAt(l.P, fill)];

  // ---- the tail: a feather. Standing it hangs; lying it is laid round the haunch.
  const swing = p.rear > 0.5 ? 26 * p.tail : 14 * Math.abs(p.tail);
  const a = ((lerp(-140, -52 + (p.wagging ? 28 : 0), p.rear) + swing) * Math.PI) / 180;
  const drawTail = () => {
    const T0 = [-39, Hp + 7], d = [-Math.cos(a), -Math.sin(a)], n = [-d[1], d[0]];
    const at = (l, o) => [T0[0] + d[0] * l + n[0] * o, T0[1] + d[1] * l + n[1] * o];
    const under = p.rear > 0.5 ? 1 : -1;          // the fringe hangs from the lower side
    blob([at(-2, -3 * under), at(10, -3.6 * under), at(22, -2.4 * under), at(30, 0), at(24, 5 * under), at(14, 8.5 * under), at(4, 7 * under), at(-3, 3.5 * under)], DC.feather);
    if (p.wagging) {
      for (const o of [-1, 1]) {
        const c = at(27, o * 9 * 1), e = at(20, o * 13);
        s.line(...q(c), ...q(e), { single: true, width: w(0.9), opacity: 0.55 });
      }
    }
  };
  const tailInFront = a < (-95 * Math.PI) / 180;

  // ---- the neck and the head
  const na = ((head >= 0 ? lerp(38, lerp(-40, -65, p.front), head) : 38 - head * 30) * Math.PI) / 180;
  const hp = ((head >= 0 ? lerp(8, lerp(5, 72, p.front), head) : 8 + head * 65) * Math.PI) / 180;
  const N0 = [27, S + 6], len = 17 + 6 * Math.max(0, head) * p.front;
  const nd = [Math.cos(na), -Math.sin(na)], nn = [nd[1], -nd[0]];            // along the neck, and to its upper side
  const Hc = [N0[0] + nd[0] * len, N0[1] + nd[1] * len];
  const H = ([hx, hy]) => [Hc[0] + hx * Math.cos(hp) - hy * Math.sin(hp), Hc[1] + hx * Math.sin(hp) + hy * Math.cos(hp)];

  const far = { hind: hind(5, 0.5), fore: fore(4.5, 0.75) }, near = { hind: hind(0, 0), fore: fore(0, 0.25) };
  for (const fur of [...drawHind(far.hind, DC.shade), ...drawFore(far.fore, DC.shade)]) fur();
  if (!tailInFront) drawTail();
  const nearFur = [...drawHind(near.hind, DC.fur), ...drawFore(near.fore, DC.fur)];

  // ---- the body, with the neck: one outline
  const mid = (S + Hp) / 2;
  blob([
    [-33, Hp], [-6, mid + 2.6 * up - 1.6 * p.breath * (1 - up)], [19, S],
    [Hc[0] - nd[0] * 5 + nn[0] * 8.5, Hc[1] - nd[1] * 5 + nn[1] * 8.5],
    [Hc[0] - nd[0] * 3 - nn[0] * 8, Hc[1] - nd[1] * 3 - nn[1] * 8],
    [35.5, S + 17], [25, S + 30], [-4, mid + 27], [-31, Hp + 25], [-41.5, Hp + 11],
  ], DC.fur, { width: w(1.7) });
  // the feathering of the chest and the belly, lighter
  if (up > 0.5) s.curve([[30, S + 24], [22, S + 31.5], [6, mid + 28.5], [-10, mid + 27.5]].map(q), { single: true, rough: 0.3, width: w(3), color: DC.feather, opacity: 0.9 });

  for (const fur of nearFur) fur();
  if (tailInFront) drawTail();

  // ---- the collar
  {
    const c = (o) => q([Hc[0] - nd[0] * 8.5 + nn[0] * o, Hc[1] - nd[1] * 8.5 + nn[1] * o]);
    s.line(...c(8.4), ...c(-8.2), { single: true, width: w(5) });
    s.line(...c(8.4), ...c(-8.2), { single: true, width: w(2.8), color: DC.collar });
    dot(c(-9.6), 1.9, C.brass);
  }

  // ---- the head: the skull and the muzzle in one outline, the muzzle gone white with age
  const open = p.tongue ? 2.6 : 0;
  if (p.tongue) blob([[14, 6], [18.5, 6.5], [19.5, 12.5], [17, 15.5], [14, 13]].map(H), DC.tongue, { width: w(1.1) });
  blob([[-10.5, 1], [-6, -9], [3, -10.5], [9.5, -6.5], [16, -4.8], [21.5, -3.4], [23, 0.5], [20.8, 4.6 + open * 0.4], [12, 7.6 + open], [2, 9.8 + open * 0.5], [-7, 7.6]].map(H), DC.fur, { width: w(1.6) });
  s.curve([[9.5, -5], [16, -4], [21, -2.6], [22, 0.6], [20, 4 + open * 0.4], [12, 6.6 + open], [6.5, 4.5], [7, -1]].map(H).map(q), { closed: true, fill: DC.white, fillOpacity: 0.9, stroke: false });
  s.curve([[20.6, 3.6], [15, 4.2], [10.5, 3]].map(H).map(q), { single: true, rough: 0.2, width: w(1) });
  dot(q(H([21.6, -1.4])), 2.4, INK);
  if (p.eyes === 'closed') s.curve([[3.6, -3.4], [5.6, -2.3], [7.8, -3]].map(H).map(q), { single: true, rough: 0.15, width: w(1.1) });
  else {
    dot(q(H([5.6, -3.4])), 1.6, INK);
    s.line(...q(H([3.4, -6.6])), ...q(H([7.2, -6.2])), { single: true, width: w(0.9) });       // the brow of an old dog
  }
  // the ear, long and soft
  blob([[-5.5, -9], [1.5, -8.6], [3.6, 0], [1.2, 9.5], [-4.2, 11.5], [-8, 3.5]].map(H), DC.shade, { width: w(1.5) });
  if (p.ball) drawBall(s, ...q(H([21.5, 6.8])), BALL_R * u);
}
