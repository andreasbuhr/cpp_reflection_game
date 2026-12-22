// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// @ts-nocheck  (plain drawing code; the game checks its own files only)
// Sheets and animations of the figure. Called by build.mjs.
// An animation is a list of frames; each frame is drawn afresh, so the line
// "boils" a little from frame to frame, as in hand-drawn film.
import { Sketch, PAPER, INK, FONT } from './sketch.mjs';
import { drawFigure, drawEyebrows, FC } from './figure.mjs';
import { C, drawToken, bubble } from './glyphs.mjs';

const TAU = Math.PI * 2;

function sparkle(s, x, y, r, fill = C.gold) {
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, q = i % 2 ? r * 0.35 : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  s.poly(pts, { fill, single: true, width: 1.2 });
}
const note = (s, x, y, size = 18) => s.text(x, y, '♪', { size, rot: 0 });

// ------------------------------------------------------------------ moves
// Each move: n frames, and frame(i) -> { pose, extra(s, anchors, origin) }.
const up = { brows: 'up', eyes: 'happy', mouth: 'open' };
const MOVES = {
  idle: {
    n: 16, frame: (i) => {
      const b = Math.sin((TAU * i) / 16);
      return { pose: { sy: 1 + 0.025 * b, sx: 1 - 0.015 * b, tip: 2 * Math.sin((TAU * i) / 16 + 1), eyes: i === 10 || i === 11 ? 'closed' : 'open', armL: [-25, -25 + b], armR: [25, -25 + b] } };
    },
  },
  walk: {
    n: 8, frame: (i) => {
      const v = Math.sin((TAU * i) / 8);
      return { pose: { brows: 'happy', lift: 2.5 * Math.abs(v), lean: 3 * v, tip: -4 * v, footL: [-9, v > 0 ? -6 * v : 0], footR: [9, v < 0 ? 6 * v : 0], armL: [-25, -27 + 5 * v], armR: [25, -27 - 5 * v] } };
    },
  },
  think: {
    n: 16, frame: (i) => ({
      pose: { brows: 'focus', look: [1, 2], mouth: 'flat', lean: 3, tip: 3 * Math.sin((TAU * i) / 16), armR: [9, -29], armL: [-24, -24] },
      extra: (s, a) => { for (let d = 0; d < Math.floor(i / 4); d++) s.circle(a.top[0] + (26 + d * 11) * a.k, a.top[1] - (2 + d * 7) * a.k, (2 + d * 0.8) * a.k, { fill: INK, single: true }); },
    }),
  },
  // A wrong answer: startled, a small shrug, then "again!". Never sad for long.
  notYet: {
    n: 16, frame: (i) => {
      if (i < 3) return { pose: { brows: 'surprise', eyes: 'wide', mouth: 'o', sy: 1.04, sx: 0.97 } };
      if (i < 10) return {
        pose: { brows: 'worried', mouth: 'wobble', lean: 5 * Math.sin((TAU * (i - 3)) / 3.5), armL: [-31, -47], armR: [31, -47], tip: -5 * Math.sin((TAU * (i - 3)) / 3.5) },
        extra: (s, a) => { const x = a.top[0] + 27 * a.k, y = a.top[1] + (14 + (i - 3) * 2) * a.k; s.curve([[x, y - 5 * a.k], [x + 3 * a.k, y + 1 * a.k], [x, y + 3.5 * a.k], [x - 3 * a.k, y + 1 * a.k]], { closed: true, fill: C.bubble, single: true }); },
      };
      const pump = i % 2 ? -58 : -52;
      return { pose: { brows: i < 12 ? 'rest' : 'focus', mouth: 'smile', armR: [27, pump], armL: [-25, -25], sy: i === 10 ? 0.96 : 1 } };
    },
  },
  jump: {
    n: 12, frame: (i) => {
      const P = [
        { sy: 0.92, sx: 1.06, brows: 'focus', armL: [-24, -22], armR: [24, -22] },
        { sy: 0.83, sx: 1.13, brows: 'focus', armL: [-29, -19], armR: [29, -19] },
        { sy: 0.8, sx: 1.16, brows: 'focus', armL: [-30, -18], armR: [30, -18] },
        { ...up, sy: 1.16, sx: 0.9, lift: 7, armL: [-22, -66], armR: [22, -66] },
        { ...up, sy: 1.08, sx: 0.95, lift: 22, browLift: 4, armL: [-26, -78], armR: [26, -78], footL: [-11, -2], footR: [11, -2] },
        { ...up, lift: 32, browLift: 8, armL: [-28, -78], armR: [28, -78], footL: [-15, -4], footR: [15, -4], tip: -3 },
        { ...up, lift: 35, browLift: 11, armL: [-29, -77], armR: [29, -77], footL: [-16, -5], footR: [16, -5], tip: -5 },
        { ...up, lift: 29, browLift: 13, armL: [-29, -74], armR: [29, -74], footL: [-14, -3], footR: [14, -3], tip: -6 },
        { ...up, sy: 1.06, sx: 0.96, lift: 14, browLift: 13, armL: [-28, -66], armR: [28, -66], tip: -6 },
        { ...up, mouth: 'grin', sy: 0.84, sx: 1.13, browLift: 14, armL: [-31, -38], armR: [31, -38], tip: 4 },
        { ...up, mouth: 'grin', sy: 1.05, sx: 0.97, browLift: 6, armL: [-29, -50], armR: [29, -50], tip: 2 },
        { ...up, mouth: 'grin', browLift: 0, armL: [-27, -60], armR: [27, -60] },
      ][i];
      const extra = i >= 5 && i <= 8 ? (s, a) => {
        const g = (i - 4) * 9 * a.k;
        for (const [dx, dy, r] of [[-1, 0.9, 6], [1, 0.8, 7], [-1.15, -0.5, 5], [1.2, -0.6, 5], [-0.9, 2.1, 4], [0.95, 2.2, 4]]) sparkle(s, a.top[0] + dx * (40 * a.k + g), a.top[1] + 20 * a.k + dy * (12 * a.k + g * 0.5), r * a.k * (i === 8 ? 0.6 : 1));
      } : undefined;
      return { pose: P, extra };
    },
  },
  wiggle: {
    n: 8, frame: (i) => {
      const v = Math.sin((TAU * i) / 8), c = Math.cos((TAU * i) / 8), u = (v + 1) / 2;
      return {
        pose: { brows: v >= 0 ? 'waveR' : 'waveL', browLift: 3 * Math.abs(v), eyes: 'happy', mouth: 'open', dx: 4 * v, lean: 9 * v, tip: -6 * v, sy: 1 - 0.04 * Math.abs(c), armR: [25 + 3 * (1 - u), -30 - 46 * u], armL: [-25 - 3 * u, -30 - 46 * (1 - u)], footL: [-9, v > 0.3 ? -3 : 0], footR: [9, v < -0.3 ? -3 : 0] },
        extra: (s, a, o) => { note(s, o.x - 62 * a.k + 6 * a.k * c, o.y - (70 + 3 * i) * a.k, 17 * a.k); note(s, o.x + 60 * a.k - 6 * a.k * c, o.y - (56 + 3 * ((i + 4) % 8)) * a.k, 14 * a.k); },
      };
    },
  },
  spin: {
    n: 8, frame: (i) => {
      const a = (TAU * i) / 8, c = Math.cos(a), w = Math.max(0.35, Math.abs(c));
      return { pose: { brows: 'up', eyes: 'happy', mouth: 'open', face: c, lift: 5 * Math.abs(Math.sin(a)), tip: 7 * Math.sin(a), armL: [-33 * w, -50], armR: [33 * w, -50], footL: [-9 * w, 0], footR: [9 * w, 0] } };
    },
  },
  // The signature move: the eyebrows do the wave above the head.
  browWave: {
    n: 8, frame: (i) => {
      const v = Math.sin((TAU * i) / 8);
      return { pose: { brows: i % 4 < 2 ? 'waveL' : 'waveR', browLift: 5 + 5 * Math.abs(v), look: [i % 4 < 2 ? -1 : 1, -1.8], mouth: 'grin', sy: 1 + 0.04 * Math.abs(v), sx: 1 - 0.02 * Math.abs(v), armL: [-17, -27], armR: [17, -27], tip: 3 * v } };
    },
  },
};

// The ^^ moment, with a tile to look at and the bubble that comes of it.
function reflectFrame(s, i) {
  const cx = 150, gy = 208, h = 108;
  const P = { light: true, prop: 'wand', armR: [23, -40], look: [-1.6, 0.6] };
  if (i >= 3) Object.assign(P, { sy: 0.93, sx: 1.05 });
  if (i >= 4) Object.assign(P, { brows: 'surprise', sy: 1.03, sx: 0.98, armR: [22, -50], look: [-1, 0] });
  if (i >= 5) Object.assign(P, { brows: 'up', browLift: 7, sy: 1.07, sx: 0.96, mouth: 'o', armR: [21, -54], look: [0.8, -0.5] });
  if (i >= 6) Object.assign(P, { browLift: 2, sy: 1.02, sx: 1 });
  if (i >= 7) Object.assign(P, { browLift: 0, sy: 1, lean: -2 });
  if (i >= 13) Object.assign(P, { mouth: 'smile', lean: 0, look: [1.6, -1.6], armR: [24, -44] });
  if (i >= 18) Object.assign(P, { brows: 'happy', eyes: 'happy', mouth: 'grin' });
  const a = drawFigure(s, cx, gy, h, P);
  if (i >= 7) {
    const grow = Math.min(1, (i - 6) / 6), float = Math.max(0, Math.min(1, (i - 12) / 5)), e = float * float * (3 - 2 * float);
    const r = 5 + 29 * grow;
    const bx = a.ring[0] + r * 0.9 + e * (262 - a.ring[0] - r * 0.9), by = a.ring[1] - r * 0.25 + e * (82 - a.ring[1] + r * 0.25) + (i >= 18 ? (i - 18) * 2 : 0);
    bubble(s, bx, by, r);
    if (grow > 0.3) drawToken(s, 'int:3', bx, by + 1, r * 0.5);
  }
}

// The game draws these live, frame by frame.
export { MOVES, reflectFrame };

// -------------------------------------------------------------- animations
function frameGroup(seed, w, h, draw) {
  const s = new Sketch(seed, w, h);
  draw(s);
  return s.out.join('');
}
function animatedSvg({ title, w, h, fps, slots, frames, key, overlay, still = '' }) {
  const n = slots.length, dur = (n / fps).toFixed(2);
  let css = `.f{visibility:hidden;animation:k ${dur}s steps(1,end) infinite}@keyframes k{0%{visibility:visible}${(100 / n).toFixed(3)}%,100%{visibility:hidden}}.key{visibility:hidden}`;
  if (overlay) css += `.o{visibility:hidden;animation:ko ${(overlay.n / fps).toFixed(2)}s steps(1,end) infinite}@keyframes ko{0%{visibility:visible}${(100 / overlay.n).toFixed(3)}%,100%{visibility:hidden}}`;
  css += `@media (prefers-reduced-motion:reduce){.f,.o{animation:none}.key{visibility:visible}}`;
  let body = still + '<defs>' + Object.entries(frames).map(([id, g]) => `<g id="${id}">${g}</g>`).join('') + '</defs>';
  if (overlay) for (let j = 0; j < overlay.n; j++) body += `<g class="o" style="animation-delay:${(j / fps).toFixed(2)}s">${frameGroup(`${title}:o${j % 4}`, w, h, (s) => overlay.draw(s, j))}</g>`;
  slots.forEach((id, i) => { body += `<use href="#${id}" class="f" style="animation-delay:${(i / fps).toFixed(2)}s"/>`; });
  body += `<use href="#${key}" class="key"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${title}</title><style>${css}</style><rect width="${w}" height="${h}" rx="14" fill="${PAPER}"/><g fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" font-family='${FONT}'>${body}</g></svg>`;
}

const STAGE = { w: 220, h: 240, x: 110, y: 214, fig: 108 };
function moveFrames(names) {
  const frames = {}, slots = [];
  for (const name of names) {
    const m = MOVES[name];
    for (let i = 0; i < m.n; i++) {
      const id = `${name}${i}`;
      if (!frames[id]) frames[id] = frameGroup(`${name}:${i % 4}`, STAGE.w, STAGE.h, (s) => {
        const { pose, extra } = m.frame(i);
        const a = drawFigure(s, STAGE.x, STAGE.y, STAGE.fig, { ...pose, light: true });
        if (extra) extra(s, a, STAGE);
      });
      slots.push(id);
    }
  }
  return { frames, slots };
}

export const ANIMATIONS = [
  ['idle', 'Standing', 8, ['idle'], 'idle0', 'Breathes, sways its curl, blinks.'],
  ['walk', 'Walking', 8, ['walk'], 'walk2', 'A bouncy step. Front view only; the view of the world is not decided yet.'],
  ['think', 'While you type', 8, ['think'], 'think12', 'Eyebrows down, hand on chin. Calm, so it does not distract from the editor.'],
  ['not-yet', 'A wrong answer', 8, ['notYet'], 'notYet14', 'Startled, a small shrug, then a fist: again. Two seconds, never sad for long.'],
  ['brow-wave', 'Move: the eyebrow wave', 10, ['browWave'], 'browWave1', 'The signature move. The eyebrows dance above the head.'],
  ['jump', 'Move: the jump', 10, ['jump'], 'jump6', 'Crouch, leap, sparkles. The eyebrows fly higher than the body and land late.'],
  ['wiggle', 'Move: the wiggle', 10, ['wiggle'], 'wiggle2', 'Hips, arms and eyebrows swing from side to side.'],
  ['spin', 'Move: the spin', 10, ['spin'], 'spin0', 'One turn on the spot.'],
  ['celebrate', 'Dance for a new tool (bronze)', 10, ['jump', 'wiggle', 'wiggle', 'browWave'], 'jump6', 'Jump, two wiggles, eyebrow wave: 3.6 seconds.'],
  ['celebrate-gold', 'Dance for gold', 10, ['jump', 'spin', 'wiggle', 'wiggle', 'browWave', 'jump'], 'jump6', 'Every move, in a shower of bubbles: 5.6 seconds.', true],
];

function bubbleShower(s, j) {
  const cols = [[22, 9], [52, 6], [84, 11], [140, 7], [172, 10], [200, 6]];
  cols.forEach(([x, r], c) => {
    for (const phase of [0, 0.5]) {
      const t = ((j / 16) * 0.5 + phase + c * 0.13) % 1;
      const bx = (x + 5 * Math.sin(TAU * t * 2 + c)).toFixed(1), by = (STAGE.h + 14 - t * (STAGE.h + 28)).toFixed(1);
      s.raw(`<circle cx="${bx}" cy="${by}" r="${r}" fill="${C.bubble}" fill-opacity="0.3" stroke="#3a7fc0" stroke-width="1.6"/><path d="M${(bx - r * 0.6).toFixed(1)} ${(by - r * 0.2).toFixed(1)}q${(r * 0.15).toFixed(1)} ${(-r * 0.45).toFixed(1)} ${(r * 0.5).toFixed(1)} ${(-r * 0.5).toFixed(1)}" stroke="#fff" stroke-width="1.8"/>`);
    }
  });
}

export function buildFigure(write) {
  // animations
  for (const [id, title, fps, names, key, , shower] of ANIMATIONS) {
    const { frames, slots } = moveFrames(names);
    write(`symbols/figure/${id}.svg`, animatedSvg({ title, ...STAGE, fps, slots, frames, key, overlay: shower ? { n: 16, draw: bubbleShower } : undefined }));
  }
  { // the ^^ moment
    const frames = {}, slots = [], n = 22;
    for (let i = 0; i < n; i++) { frames[`r${i}`] = frameGroup(`reflect:${i % 4}`, 320, 240, (s) => reflectFrame(s, Math.min(i, 19))); slots.push(`r${i}`); }
    write('symbols/figure/reflect.svg', animatedSvg({ title: 'The ^^ moment', w: 320, h: 240, fps: 8, slots, frames, key: 'r19', still: frameGroup('reflect-tile', 320, 240, (s) => drawToken(s, 'int:3', 52, 188, 19)) }));
  }

  { // anatomy
    const s = new Sketch('figure-anatomy', 760, 330);
    const a = drawFigure(s, 380, 300, 220, { brows: 'up', prop: 'wand', armR: [24, -50], mouth: 'smile' });
    const call = (x1, y1, x2, y2, lines, anchor) => { s.line(x1, y1, x2, y2, { single: true, width: 1.3 }); lines.forEach((t, i) => s.text(x2 + (anchor === 'end' ? -6 : 6), y2 + i * 16, t, { size: 13, anchor, rot: 0 })); };
    call(356, 104, 250, 60, ['eyebrows: bushy, and free of the head;', 'raised, they are the two carets of ^^'], 'end');
    call(390, 130, 520, 84, ['curl: sways with every move'], 'start');
    call(336, 200, 250, 160, ['drop of soapy water:', 'squashes and stretches'], 'end');
    call(a.ring[0] + 13, a.ring[1], 520, 150, ['bubble wand: only in hand', 'when a bubble is blown'], 'start');
    call(a.handL[0] - 10, a.handL[1], 250, 250, ['mitten hands, no fingers'], 'end');
    call(408, 292, 520, 260, ['workshop boots: the only dark shape,', 'they mark the ground it stands on'], 'start');
    write('symbols/figure/anatomy.svg', s.svg({ title: 'The figure', bg: PAPER }));
  }
  { // storyboards: the key frames side by side, for where animation cannot play
    const board = (name, title, move, picks) => {
      const cw = 132, s = new Sketch(name, picks.length * cw + 20, 190);
      picks.forEach((i, c) => {
        const x = 10 + c * cw + cw / 2, { pose, extra } = MOVES[move].frame(i);
        const a = drawFigure(s, x, 160, 78, pose);
        if (extra) extra(s, a, { x, y: 160 });
        s.text(x, 178, String(i + 1), { size: 11, rot: 0 });
      });
      write(`symbols/figure/storyboard-${name}.svg`, s.svg({ title, bg: PAPER }));
    };
    board('jump', 'The jump, frame by frame', 'jump', [0, 2, 3, 5, 6, 8, 9, 11]);
    board('wiggle', 'The wiggle, frame by frame', 'wiggle', [0, 1, 2, 3, 4, 5, 6, 7]);
    board('brow-wave', 'The eyebrow wave, frame by frame', 'browWave', [0, 1, 2, 3, 4, 5, 6, 7]);
    board('spin', 'The spin, frame by frame', 'spin', [0, 1, 2, 3, 4, 5, 6, 7]);
    board('not-yet', 'A wrong answer, frame by frame', 'notYet', [0, 2, 3, 5, 7, 9, 11, 14]);
    const picks = [0, 3, 4, 5, 8, 11, 15, 19], cw = 200, s = new Sketch('storyboard-reflect', picks.length / 2 * cw + 20, 2 * 170 + 10);
    picks.forEach((i, c) => {
      const ox = 10 + (c % 4) * cw, oy = 5 + Math.floor(c / 4) * 170;
      s.raw(`<g transform="translate(${ox} ${oy}) scale(0.62)">`);
      drawToken(s, 'int:3', 52, 188, 19);
      reflectFrame(s, i);
      s.raw('</g>');
      s.text(ox + 14, oy + 16, String(c + 1), { size: 12, rot: 0, weight: 700 });
    });
    write('symbols/figure/storyboard-reflect.svg', s.svg({ title: 'The ^^ moment, frame by frame', bg: PAPER }));
  }
  const grid = (name, title, cells, cols, cw, ch, fig, drawCell) => {
    const s = new Sketch(name, cols * cw + 20, Math.ceil(cells.length / cols) * ch + 20);
    cells.forEach((cell, i) => {
      const x = 10 + (i % cols) * cw + cw / 2, y = 10 + Math.floor(i / cols) * ch;
      drawCell(s, cell, x, y);
      s.text(x, y + ch - 14, cell[0], { size: 12.5, rot: 0 });
    });
    write(`symbols/figure/${name}.svg`, s.svg({ title, bg: PAPER }));
  };
  grid('expressions', 'Expressions', [
    ['at rest', {}],
    ['reflecting: ^^', { brows: 'up', mouth: 'o' }],
    ['happy', { brows: 'happy', eyes: 'happy', mouth: 'open' }],
    ['proud', { brows: 'happy', eyes: 'closed', mouth: 'grin' }],
    ['thinking', { brows: 'focus', look: [1.2, 2], mouth: 'flat' }],
    ['surprised', { brows: 'surprise', eyes: 'wide', mouth: 'o' }],
    ['not yet', { brows: 'worried', mouth: 'wobble' }],
    ['determined', { brows: 'focus', mouth: 'smile' }],
    ['one eyebrow', { brows: 'waveL', look: [-1, -1.5], mouth: 'smile' }],
  ], 3, 170, 190, 0, (s, [, pose], x, y) => drawFigure(s, x, y + 156, 120, pose));
  grid('poses', 'Poses', [
    ['standing', (s, x, y) => drawFigure(s, x, y, 104, {})],
    ['walking', (s, x, y) => drawFigure(s, x, y, 104, MOVES.walk.frame(2).pose)],
    ['blowing a bubble', (s, x, y) => { const a = drawFigure(s, x - 14, y, 104, { brows: 'up', prop: 'wand', mouth: 'o', armR: [21, -54] }); bubble(s, a.ring[0] + 24, a.ring[1] - 8, 22); drawToken(s, 'int:3', a.ring[0] + 24, a.ring[1] - 7, 11); }],
    ['carrying a bubble', (s, x, y) => { const a = drawFigure(s, x, y, 104, { brows: 'happy', armL: [-17, -78], armR: [17, -78], look: [0, -2] }); bubble(s, x, a.top[1] - 30, 27); drawToken(s, 'crate', x, a.top[1] - 29, 13); }],
    ['showing a new tool', (s, x, y) => { const a = drawFigure(s, x - 10, y, 104, { brows: 'happy', eyes: 'happy', mouth: 'open', armR: [30, -64], armL: [-27, -40] }); const cx = a.handR[0] + 16, cy = a.handR[1] - 20; s.rrect(cx - 19, cy - 19, 38, 38, 6, { fill: '#fffdf6', color: C.bronze, width: 3 }); drawToken(s, 'nametag', cx, cy + 2, 12); }],
    ['while you type', (s, x, y) => drawFigure(s, x, y, 104, MOVES.think.frame(8).pose)],
    ['not yet', (s, x, y) => drawFigure(s, x, y, 104, MOVES.notYet.frame(5).pose)],
    ['cheering', (s, x, y) => drawFigure(s, x, y, 104, MOVES.jump.frame(6).pose)],
  ], 4, 190, 210, 0, (s, [, draw], x, y) => draw(s, x, y + 176));
  { // sizes
    const sizes = [24, 32, 48, 64, 96], s = new Sketch('figure-sizes', 520, 150);
    let x = 30;
    for (const h of sizes) { drawFigure(s, x + h * 0.3, 112, h, { brows: 'up' }); s.text(x + h * 0.3, 134, `${h} px`, { size: 11, rot: 0 }); x += h * 0.6 + 62; }
    write('symbols/figure/sizes.svg', s.svg({ title: 'The figure at small sizes', bg: PAPER }));
  }
  { // the figure and the operator are the same drawing
    const s = new Sketch('figure-operator', 520, 170);
    drawFigure(s, 80, 150, 118, { brows: 'up' });
    s.arrow(150, 90, 200, 90, { width: 2.4, head: 8 });
    drawEyebrows(s, 262, 92, 44);
    s.arrow(325, 90, 375, 90, { width: 2.4, head: 8 });
    s.text(440, 90, '^^', { size: 64, mono: true, weight: 700, rot: 0 });
    write('symbols/figure/operator.svg', s.svg({ title: 'The raised eyebrows are the ^^ operator', bg: PAPER }));
  }
  { // palette of the figure
    const s = new Sketch('figure-palette', 470, 84);
    [['body', FC.body, 'drop, hands'], ['boot', FC.boot, 'boots'], ['blush', FC.blush, 'cheeks, half strength']].forEach(([n, col, use], i) => {
      const x = 10 + i * 155;
      s.rect(x + 8, 14, 50, 50, { fill: col });
      s.text(x + 66, 26, n, { size: 13, anchor: 'start', rot: 0, weight: 700 });
      s.text(x + 66, 43, col, { size: 10, anchor: 'start', rot: 0, mono: true });
      s.text(x + 66, 58, use, { size: 10, anchor: 'start', rot: 0 });
    });
    write('symbols/figure/palette.svg', s.svg({ title: 'Colours of the figure', bg: PAPER }));
  }
}
