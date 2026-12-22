// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// @ts-nocheck  (plain drawing code; the game checks its own files only)
// The figure, Theo: a drop of soapy water with bushy, floating eyebrows.
// Raised, the eyebrows are the two carets of the ^^ operator.
//
// The figure is drawn in its own units: 100 units tall when standing with the
// eyebrows at rest, feet on the ground at y = 0, y growing downwards. A pose
// is a plain object; anything left out takes the value in REST.
import { INK } from './sketch.mjs';

export const FC = { body: '#ffa24a', boot: '#5a3b2e', blush: '#ef6a35', mouth: '#7a2e1d', grey: '#9c9ba8' };

export const REST = {
  brows: 'rest',        // rest | happy | up | surprise | focus | worried | waveL | waveR
  browLift: 0,          // extra height of raised eyebrows: they lag behind the body
  eyes: 'open',         // open | closed | happy | wide
  look: [0, 0],         // where the eyes look
  mouth: 'smile',       // smile | open | o | flat | grin | wobble
  sx: 1, sy: 1,         // squash and stretch
  lean: 0,              // degrees, positive leans to the figure's left (screen right)
  dx: 0, lift: 0,       // hips sideways, whole figure off the ground
  tip: 0,               // sway of the curl on top
  armL: [-25, -25], armR: [25, -25],   // where the hands are
  footL: [-9, 0], footR: [9, 0],       // where the feet are (they follow lift only)
  face: 1,              // 1 = front, 0 = side-on, -1 = back (for spins)
  prop: null,           // 'wand'
  shadow: true,
  light: false,         // one stroke per line and merged fills: for animation frames
};

const HIP = -16;

export function drawFigure(s, x, y, h, pose = {}) {
  const p = { ...REST, ...pose }, k = h / 100;
  const w = (base) => Math.max(1.1, base * k);
  const rad = (p.lean * Math.PI) / 180, cs = Math.cos(rad), sn = Math.sin(rad);
  // body space -> screen
  const T = ([px, py]) => {
    const ax = px * p.sx, ay = (py - HIP) * p.sy;
    return [x + (ax * cs - ay * sn + p.dx) * k, y + (ax * sn + ay * cs + HIP - p.lift) * k];
  };
  const Tf = ([px, py]) => [x + px * k, y + (py - p.lift) * k];
  const line = (a, b, st) => { const [x1, y1] = T(a), [x2, y2] = T(b); s.line(x1, y1, x2, y2, { ...st, ...(p.light ? { single: true } : {}) }); };
  const L = p.light ? { single: true, merge: true } : {};
  const curve = (pts, st) => s.curve(pts.map(T), { ...st, ...L });

  if (p.shadow) {
    const shrink = Math.max(0.45, 1 - p.lift / 70);
    s.ellipse(x + p.dx * k * 0.5, y + 1.5 * k, 21 * k * shrink, 3.6 * k * shrink, { fill: INK, fillOpacity: 0.13, stroke: false });
  }

  // legs and boots
  for (const side of [-1, 1]) {
    const hip = T([side * 7, -17]), foot = Tf(side < 0 ? p.footL : p.footR);
    const ankle = [foot[0], foot[1] - 4 * k];
    s.curve([hip, [(hip[0] + ankle[0]) / 2 + side * 2 * k, (hip[1] + ankle[1]) / 2], ankle], { width: w(2.6), rough: 0.3, ...L });
    const b = (bx, by) => [foot[0] + side * bx * k, foot[1] + by * k];
    s.curve([b(-3, -4.5), b(4, -5), b(9.5, -2.2), b(9, 0.6), b(-3, 0.6)], { closed: true, fill: FC.boot, single: true, rough: 0.3, width: w(1.6), ...L });
  }

  // body: a drop with a curl on top
  const turn = 0.4 + 0.6 * Math.abs(p.face), t = p.tip;
  const B = [[3 + t, -82], [8 + t * 0.4, -71], [18, -57], [23, -40], [20, -24], [10, -16], [0, -15], [-10, -16], [-20, -24], [-23, -40], [-18, -57], [-9, -68], [-3 + t * 0.6, -75]];
  curve(B.map(([bx, by]) => [bx * turn, by]), { closed: true, fill: FC.body, width: w(2.2), rough: 0.5 });

  // face (not when seen from behind)
  if (p.face > 0.2) {
    const fx = p.face, [lx, ly] = p.look;
    for (const side of [-1, 1]) {
      const ex = side * 8 * fx + lx, ey = -46 + ly;
      const [cx, cy] = T([ex, ey]);
      if (p.eyes === 'open') s.ellipse(cx, cy, 2.5 * k * fx, 2.9 * k, { fill: INK, single: true, width: w(1), ...L });
      else if (p.eyes === 'wide') { s.ellipse(cx, cy, 4.2 * k * fx, 4.6 * k, { fill: '#ffffff', single: true, width: w(1.4), ...L }); s.ellipse(cx, cy, 1.8 * k, 2 * k, { fill: INK, single: true, width: w(1), ...L }); }
      else if (p.eyes === 'closed') curve([[ex - 3 * fx, ey - 0.5], [ex, ey + 1.5], [ex + 3 * fx, ey - 0.5]], { width: w(2), rough: 0.25 });
      else if (p.eyes === 'happy') curve([[ex - 3.2 * fx, ey + 1.2], [ex, ey - 2.2], [ex + 3.2 * fx, ey + 1.2]], { width: w(2.2), rough: 0.25 });
      const [bx, by] = T([side * 15.5 * fx, -38.5]);
      s.ellipse(bx, by, 3.6 * k * fx, 2.3 * k, { fill: FC.blush, fillOpacity: 0.5, stroke: false });
    }
    const m = (mx, my) => [mx * fx, -36 + my];
    if (p.mouth === 'smile') curve([m(-5, -1), m(0, 2.6), m(5, -1)], { width: w(2), rough: 0.25 });
    else if (p.mouth === 'grin') { curve([m(-8, -1.5), m(-4, 3.6), m(0, 5), m(4, 3.6), m(8, -1.5)], { closed: true, fill: '#ffffff', single: true, width: w(1.6), rough: 0.25 }); }
    else if (p.mouth === 'open') curve([m(-5.5, -1.5), m(-3, 4.5), m(0, 6), m(3, 4.5), m(5.5, -1.5), m(0, -0.8)], { closed: true, fill: FC.mouth, single: true, width: w(1.6), rough: 0.25 });
    else if (p.mouth === 'o') { const [ox, oy] = T(m(0, 1.5)); s.ellipse(ox, oy, 2.6 * k * fx, 3 * k, { fill: FC.mouth, single: true, width: w(1.5), ...L }); }
    else if (p.mouth === 'flat') line(m(-4, 1), m(4, 1), { width: w(2) });
    else if (p.mouth === 'wobble') curve([m(-6, 1), m(-3, -0.6), m(0, 1.6), m(3, -0.6), m(6, 1)], { width: w(2), rough: 0.25 });

    // The eyebrows: thick and bushy. At rest they lie on the forehead.
    // Raised, they leave the head and become two carets: ^^
    const brow = (side, kind) => {
      // spine from the inner end to the outer end, in body space
      const q = ([bx, by]) => T([side * bx * fx, by]);
      let spine, sharp = true;
      if (kind === 'rest') { spine = [[3, -55], [8.5, -58.2], [14.5, -55.8]]; sharp = false; }
      else if (kind === 'happy') { spine = [[3, -58.5], [8.5, -62.5], [14.5, -58.5]]; sharp = false; }
      else if (kind === 'focus') spine = [[3, -53.5], [14, -58.5]];
      else if (kind === 'worried') spine = [[3, -59.5], [14, -54.5]];
      else {
        const top = (kind === 'surprise' ? -81 : -93) - p.browLift;
        spine = [[4, top + 8.5], [10, top], [16, top + 8.5]];
      }
      bushyBrow(s, spine.map(q), side, k, { sharp, caret: kind === 'up' || kind === 'surprise', light: p.light });
    };
    const kinds = p.brows === 'waveL' ? ['up', 'happy'] : p.brows === 'waveR' ? ['happy', 'up'] : [p.brows, p.brows];
    brow(-1, kinds[0]); brow(1, kinds[1]);
  }

  // arms and hands, in front of the body
  const hands = {};
  for (const side of [-1, 1]) {
    const hand = side < 0 ? p.armL : p.armR, sh = [side * 19 * turn, -44];
    const mid = [(sh[0] + hand[0]) / 2 + side * 4, (sh[1] + hand[1]) / 2 + 3];
    curve([sh, mid, hand], { width: w(2.6), rough: 0.3 });
    const [hx, hy] = T(hand);
    hands[side] = [hx, hy];
    if (side > 0 && p.prop === 'wand') {
      const rx = hx + 5 * k, ry = hy - 13 * k;
      s.line(hx - 2 * k, hy + 4 * k, rx - 1.5 * k, ry + 4.5 * k, { width: w(2.2), single: p.light });
      s.circle(rx, ry, 5 * k, { width: w(2), single: p.light });
      hands.ring = [rx, ry];
    }
    s.circle(hx, hy, 4.2 * k, { fill: FC.body, single: true, width: w(1.8), ...L });
  }
  return { k, handL: hands[-1], handR: hands[1], ring: hands.ring, top: T([0, -82]) };
}

// Where a point of the body is on screen. For props that are drawn before the
// figure, when the hands are not known yet.
export function figurePoint(x, y, h, pose, [px, py]) {
  const p = { ...REST, ...pose }, k = h / 100, rad = (p.lean * Math.PI) / 180, cs = Math.cos(rad), sn = Math.sin(rad);
  const ax = px * p.sx, ay = (py - HIP) * p.sy;
  return [x + (ax * cs - ay * sn + p.dx) * k, y + (ax * sn + ay * cs + HIP - p.lift) * k];
}

// One bushy eyebrow. P is its spine on screen, from the inner end to the outer
// end; side is -1 or 1 (which way "outer" points); k is the figure's scale.
// A thick core, and wiry hairs that stand up from its upper edge and fan
// outwards, longer towards the outer end. A few hairs are grey. The underside
// stays clean, so that a raised eyebrow still reads as a caret.
const r1 = (n) => (Math.round(n * 10) / 10).toString();
export function bushyBrow(s, P, side, k, { sharp = true, caret = false, light = false } = {}) {
  const core = Math.max(1.3, (caret ? 3.7 : 4.3) * k);
  if (sharp) for (let i = 0; i + 1 < P.length; i++) s.line(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], { width: core, single: light });
  else s.curve(P, { width: core, rough: 0.25, single: light });
  if (k < 0.45) return;                      // too small for single hairs
  const seg = [];
  let total = 0;
  for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); seg.push(l); total += l; }
  if (total < 4 * k) return;                 // seen edge-on
  const d = { dark: '', grey: '' };
  let count = 0;
  const hair = (bx, by, a, len) => {
    const hx = Math.cos(a), hy = Math.sin(a), ex = bx + hx * len, ey = by + hy * len, bend = s.j(0.8) * k;
    d[count++ % 5 === 2 ? 'grey' : 'dark'] += `M${r1(bx)} ${r1(by)}Q${r1((bx + ex) / 2 - hy * bend)} ${r1((by + ey) / 2 + hx * bend)} ${r1(ex)} ${r1(ey)}`;
  };
  const at = (t) => {
    let l = t * total, j = 0;
    while (j < seg.length - 1 && l > seg[j]) { l -= seg[j]; j++; }
    const tx = (P[j + 1][0] - P[j][0]) / (seg[j] || 1), ty = (P[j + 1][1] - P[j][1]) / (seg[j] || 1);
    let nx = ty, ny = -tx;
    if (ny > 0) { nx = -nx; ny = -ny; }       // the upper side
    return { x: P[j][0] + tx * l, y: P[j][1] + ty * l, tx, ty, nx, ny };
  };
  // A caret keeps its inner stroke almost clean; its outer stroke is feathered.
  const ts = caret ? [0.14, 0.27, 0.4, 0.52, 0.58, 0.65, 0.71, 0.77, 0.83, 0.89, 0.95]
    : Array.from({ length: 14 }, (_, i) => (i + 0.5) / 14);
  for (const t0 of ts) {
    const t = Math.min(0.98, Math.max(0.02, t0 + s.j(0.02))), o = at(t);
    // hairs lean the way the eyebrow runs, more so towards its outer end
    const sweep = caret ? 0.1 + 0.45 * t : 0.5 + 0.8 * t;
    const a = Math.atan2(o.ny + sweep * o.ty, o.nx + sweep * o.tx) + s.j(0.32);
    const grow = caret ? (t < 0.5 ? 1.2 : 1.5 + 4.4 * (t - 0.5)) : 1.2 + 3.6 * t * Math.sqrt(t);
    hair(o.x, o.y, a, core * 0.4 + grow * k * (1 + s.j(0.32)));
  }
  // the tuft at the outer end
  const e = at(0.97), ta = Math.atan2(e.ty, e.tx);
  for (let i = 0; i < 3; i++) hair(e.x, e.y, ta - side * (0.1 + 0.33 * i + s.j(0.08)) - (caret ? side * 0.55 : 0), (caret ? 3.6 - 0.5 * i : 4.8 - 0.8 * i) * k + core * 0.3);
  const hw = r1(Math.max(0.6, 0.85 * k));
  s.raw(`<path d="${d.dark}" stroke-width="${hw}"/>`);
  s.raw(`<path d="${d.grey}" stroke="${FC.grey}" stroke-width="${hw}"/>`);
}

// Only the face: the compact form of the ^^ operator.
export function drawEyebrows(s, x, y, u) {
  const k = u / 30;
  for (const side of [-1, 1]) {
    const bx = x + side * 10 * k;
    bushyBrow(s, [[bx - side * 6 * k, y - 7.5 * k], [bx, y - 16 * k], [bx + side * 6 * k, y - 7.5 * k]], side, k * 0.85, { caret: true });
    s.ellipse(x + side * 8 * k, y + 4 * k, 2.5 * k, 2.9 * k, { fill: INK, single: true, width: 1 });
  }
  s.curve([[x - 5 * k, y + 13 * k], [x, y + 16.6 * k], [x + 5 * k, y + 13 * k]], { width: Math.max(1.3, 2 * k), rough: 0.25 });
}
