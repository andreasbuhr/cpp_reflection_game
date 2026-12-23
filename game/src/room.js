// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The project room, to the left of the workshop: darker, and not as tidy.
// Six stands, one for each project. A project that is not open yet stands
// under a dust sheet; one that is open is a plan in chalk; one that is begun
// is built but bare; a finished one has its colours. The way back to the
// workshop is the lit doorway on the right.

import { Sketch, INK, PAPER } from '../../planning/design-language/tools/sketch.mjs';
import { C } from '../../planning/design-language/tools/glyphs.mjs';
import { inked } from './theo.js';
import { W, H, FLOOR, star } from './world.js';
import { PROJECTS } from './projects.js';

/** The room is as long as the view of a desktop is wide: there it is seen whole. */
export const ROOM_W = W;
export const ROOM_MIN = 46, ROOM_MAX = ROOM_W - 46;
/** Where the stands are, from left to right, in the order of the projects. */
export const STANDS = PROJECTS.map((p, i) => ({ id: p.id, x: 138 + i * 176 }));
/** Where Theo stands when he has come in, and where he comes in from: outside the view, on the right. */
export const ROOM_START = ROOM_W - 168, ROOM_ENTER = ROOM_W + 64;
/** From here on to the right, Theo stands in the doorway to the workshop. */
export const DOORWAY = ROOM_W - 118;

/** @param {number} x @returns {typeof STANDS[number] | null} the stand Theo is at */
export function standAt(x) {
  return STANDS.find((s) => Math.abs(s.x - x) < 56) ?? null;
}

// The colours of a dim room. Lines on the wall are chalk, not ink: ink would not be seen.
const WALL = '#4d495c', WALL_UP = '#434052', FLOOR_C = '#383541', CHALK = '#9a94ad', DUST = '#aaa5b8', PLAN = '#bcd8f3';
const LIGHT = '#ffe9a6', WOOD_D = '#9a7850', WOOD_L = '#c19a68', RAW = '#e6dcc6';
const TOP = 548;                                             // the top of a stand, as high as a bench of the workshop

/**
 * How a part of a project is drawn: as a plan in chalk, bare, or in its colour.
 * @param {'new' | 'begun' | 'done'} state
 * @returns {(fill: string, more?: object) => object}
 */
const look = (state) => (fill, more = {}) => (state === 'new' ? { color: PLAN, dash: '5 4', single: true, width: 1.5, ...more, fill: undefined }
  : state === 'begun' ? { fill: RAW, ...more } : { fill, ...more });

/**
 * The things that are built, each standing on y = TOP around x.
 * @type {Record<string, (s: any, x: number, st: ReturnType<typeof look>, state: string) => void>}
 */
const THINGS = {
  // The label maker: a small machine with a roll of tape, and a strip of labels coming out of it.
  labels(s, x, st, state) {
    s.circle(x - 16, 482, 17, st(C.woodLight, { width: 2 }));
    s.circle(x - 16, 482, 5, st(C.paper, { single: true }));
    s.rrect(x - 48, 496, 64, 48, 7, st(C.machine, { width: 2 }));
    s.rect(x - 39, 504, 34, 13, st(C.paper, { single: true }));
    for (let i = 0; i < 3; i++) s.circle(x - 33 + i * 14, 531, 3.8, st([C.red, C.gold, C.green][i], { single: true }));
    s.poly([[x + 16, 514], [x + 60, 501], [x + 63, 516], [x + 16, 530]], st(C.note, { width: 1.8 }));
    if (state === 'done') s.text(x + 39, 516, '--cut', { size: 11, rot: -16 });
    else if (state === 'begun') s.line(x + 26, 520, x + 50, 513, { single: true, width: 1, opacity: 0.35 });
    if (state === 'done') {
      // labels that are already made
      s.raw(`<g transform="rotate(-9 ${x + 40} ${TOP - 8})">`);
      s.rect(x + 22, TOP - 15, 38, 12, { fill: C.note, single: true, width: 1.2 });
      s.line(x + 27, TOP - 9, x + 54, TOP - 9, { single: true, width: 1, opacity: 0.6 });
      s.raw('</g>');
    }
  },
  // The log book: an open book on a slanted stand, and a pen.
  book(s, x, st, state) {
    s.poly([[x - 42, TOP - 4], [x + 42, TOP - 4], [x + 34, 522], [x - 34, 522]], st(C.wood, { width: 2 }));
    s.poly([[x - 40, 520], [x - 2, 512], [x - 2, 472], [x - 40, 482]], st(C.paper, { width: 2 }));
    s.poly([[x + 2, 512], [x + 40, 520], [x + 40, 482], [x + 2, 472]], st(C.paper, { width: 2 }));
    if (state !== 'new') {
      for (let i = 0; i < 4; i++) {
        s.line(x - 34, 490 + i * 7, x - 8, 484 + i * 7, { single: true, width: 1, opacity: state === 'done' ? 0.75 : 0.3 });
        if (i < (state === 'done' ? 3 : 1)) s.line(x + 8, 484 + i * 7, x + 34, 490 + i * 7, { single: true, width: 1, opacity: state === 'done' ? 0.75 : 0.3 });
      }
    }
    s.line(x + 26, 500, x + 50, 456, st('', { width: 3, fill: undefined, color: state === 'new' ? PLAN : state === 'done' ? '#1f6fb5' : INK }));
  },
  // The packing station: a crate with its lid open, things in it, a label.
  crate(s, x, st, state) {
    if (state !== 'new') {
      s.rect(x - 30, 474, 20, 22, st(C.tile, { single: true }));
      s.rect(x - 4, 468, 18, 28, st(C.sticker, { single: true }));
      s.rect(x + 18, 478, 16, 18, st(C.stencil, { single: true }));
    }
    s.rect(x - 44, 494, 88, 50, st(C.wood, { width: 2 }));
    s.line(x - 44, 510, x + 44, 510, { ...st(''), fill: undefined, single: true });
    s.line(x - 44, 527, x + 44, 527, { ...st(''), fill: undefined, single: true });
    s.poly([[x + 44, 494], [x + 60, 450], [x + 67, 453], [x + 51, 497]], st(C.woodLight, { width: 2 }));
    s.rect(x - 16, 513, 32, 20, st(C.paper, { single: true }));
    if (state === 'done') s.text(x, 523, 'k=v', { size: 11, rot: -3 });
  },
  // The switchboard: a panel with sockets, two cables and a lever.
  board(s, x, st, state) {
    s.rrect(x - 46, 452, 92, 92, 8, st(C.machine, { width: 2 }));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) s.circle(x - 26 + c * 26, 472 + r * 26, 7.5, st(C.paper, { single: true }));
    if (state !== 'new') {
      s.curve([[x - 26, 472], [x - 20, 500], [x - 6, 508], [x, 498]], { color: state === 'done' ? '#b3372e' : INK, width: 2.4, single: true });
      if (state === 'done') s.curve([[x + 26, 472], [x + 30, 506], [x + 12, 512], [x - 26, 498]], { color: '#1f6fb5', width: 2.4, single: true });
    }
    s.line(x - 28, 532, x - 14, 516, st('', { width: 3.2, fill: undefined }));
    s.circle(x - 13, 515, 4.5, st(C.red, { single: true }));
    s.circle(x + 14, 528, 5, st(C.green, { single: true }));
    s.circle(x + 30, 528, 5, st(C.gold, { single: true }));
  },
  // The filing cabinet: three drawers, the upper one open with its files.
  cabinet(s, x, st, state) {
    s.rect(x - 36, 446, 72, 98, st(C.metal, { width: 2 }));
    if (state !== 'new') for (let i = 0; i < 4; i++) s.rect(x - 28 + i * 13, 436 - (i % 2) * 4, 10, 14, st([C.note, C.tile, C.sticker, C.stencil][i], { single: true, width: 1.2 }));
    s.rect(x - 40, 448, 80, 26, st(C.blue, { width: 2 }));
    for (let i = 0; i < 3; i++) {
      const y = i === 0 ? 448 : 480 + (i - 1) * 32, w = i === 0 ? 80 : 60, l = x - w / 2;
      if (i) s.rect(l, y, w, 26, st(C.blue));
      s.rect(x - 11, y + 6, 22, 7, st(C.paper, { single: true, width: 1.1 }));
      s.line(x - 8, y + 19, x + 8, y + 19, st('', { width: 2.6, fill: undefined, single: true }));
    }
  },
  // The test rig: a frame with a gauge, and lamps that say what passed.
  rig(s, x, st, state) {
    s.rect(x - 50, 536, 100, 9, st(C.wood, { width: 2 }));
    s.line(x - 40, 536, x - 40, 462, st('', { width: 3, fill: undefined }));
    s.line(x + 40, 536, x + 40, 462, st('', { width: 3, fill: undefined }));
    s.rect(x - 46, 454, 92, 11, st(C.metal, { width: 2 }));
    s.circle(x, 502, 25, st(C.paper, { width: 2 }));
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i * Math.PI) / 4;
      s.line(x + Math.cos(a) * 19, 502 + Math.sin(a) * 19, x + Math.cos(a) * 23, 502 + Math.sin(a) * 23, { ...st(''), fill: undefined, single: true, width: 1.2 });
    }
    const a = state === 'done' ? -0.45 : state === 'begun' ? -1.6 : -2.7;
    if (state !== 'new') s.line(x, 502, x + Math.cos(a) * 18, 502 + Math.sin(a) * 18, { color: '#b3372e', width: 2.4 });
    s.circle(x, 502, 2.6, st(INK, { single: true }));
    for (let i = 0; i < 3; i++) s.circle(x - 22 + i * 22, 446, 6, st(state === 'done' ? C.green : C.metal, { single: true }));
  },
};

/** A project that is not open yet: a dust sheet over something. @param {any} s @param {number} x */
function dustSheet(s, x) {
  s.curve([[x - 60, TOP - 2], [x - 54, 512], [x - 40, 480], [x - 22, 462], [x + 4, 456], [x + 30, 466], [x + 48, 492], [x + 56, 520], [x + 62, TOP - 2], [x + 20, TOP], [x - 24, TOP]],
    { closed: true, fill: DUST, width: 2 });
  s.curve([[x - 20, 464], [x - 26, 500], [x - 22, TOP - 6]], { single: true, opacity: 0.45 });
  s.curve([[x + 12, 459], [x + 20, 498], [x + 16, TOP - 6]], { single: true, opacity: 0.45 });
  s.curve([[x + 38, 478], [x + 44, 514], [x + 42, TOP - 8]], { single: true, opacity: 0.35 });
}

/**
 * A lamp that hangs from the ceiling, and the light it throws.
 * @param {any} s @param {number} x @param {number} from where its cord begins
 */
function lamp(s, x, from) {
  s.raw(`<polygon points="${x - 20},342 ${x + 20},342 ${x + 190},${FLOOR - 6} ${x - 190},${FLOOR - 6}" fill="${LIGHT}" opacity="0.085" stroke="none"/>`);
  s.raw(`<ellipse cx="${x}" cy="${FLOOR + 22}" rx="200" ry="26" fill="${LIGHT}" opacity="0.07" stroke="none"/>`);
  s.line(x, from, x, 318, { color: CHALK, single: true, width: 1.4 });
  s.poly([[x - 24, 341], [x + 24, 341], [x + 12, 317], [x - 12, 317]], { fill: C.gold, width: 2 });
  s.arc(x, 341, 8, 0, Math.PI, { fill: '#fff6cf', single: true, width: 1.3 });
}

/** Where the three lamps hang: between the stands, two stands to each lamp. */
const LAMPS = [0, 1, 2].map((i) => (STANDS[2 * i].x + STANDS[2 * i + 1].x) / 2);

/**
 * @typedef {object} RoomScene
 * @property {Record<string, 'locked' | 'new' | 'begun' | 'done'>} states  how each project stands there
 */

/** The project room below its upper wall: ROOM_W x H. @param {RoomScene} scene */
export function drawRoom(scene) {
  const s = /** @type {any} */ (new Sketch('project-room', ROOM_W, H));
  s.raw(`<rect width="${ROOM_W}" height="${H}" fill="${WALL}" stroke="none"/>`);
  s.raw(`<rect y="${FLOOR - 6}" width="${ROOM_W}" height="${H - FLOOR + 6}" fill="${FLOOR_C}" stroke="none"/>`);
  // old plaster: a few cracks, and a cobweb in the corner
  s.curve([[310, 300], [318, 332], [306, 356], [314, 384]], { color: CHALK, single: true, width: 1, opacity: 0.5 });
  s.curve([[760, 300], [752, 322], [764, 350]], { color: CHALK, single: true, width: 1, opacity: 0.5 });
  for (const [a, b] of [[62, 300], [44, 344], [10, 372]]) s.line(0, 300, a, b, { color: CHALK, single: true, width: 0.9, opacity: 0.7 });
  for (const r of [22, 40, 58]) s.arc(0, 300, r, 0.12, 1.36, { color: CHALK, single: true, width: 0.9, opacity: 0.7 });
  // plans, pinned to the wall and not straight
  for (const [x, y, rot, w] of [[430, 348, -7, 62], [786, 352, 5, 70], [1062, 346, -4, 56]]) {
    s.raw(`<g transform="rotate(${rot} ${x} ${y})">`);
    s.rect(x - w / 2, y - 22, w, 44, { fill: '#5d6f9a', color: CHALK, single: true, width: 1.2 });
    s.line(x - w / 2 + 8, y - 8, x + w / 2 - 10, y - 8, { color: PLAN, single: true, width: 1 });
    s.line(x - w / 2 + 8, y + 2, x + w / 2 - 20, y + 2, { color: PLAN, single: true, width: 1 });
    s.rect(x - w / 2 + 8, y + 8, 16, 9, { color: PLAN, single: true, width: 1 });
    s.circle(x, y - 22, 2.2, { fill: C.red, single: true, width: 1 });
    s.raw('</g>');
  }
  s.line(0, FLOOR - 6, ROOM_W, FLOOR - 6, { width: 2.4 });
  for (let x = 30; x < ROOM_W; x += 150) s.line(x, FLOOR + 16 + (x % 4) * 7, x + 84, FLOOR + 16 + (x % 4) * 7, { color: CHALK, single: true, opacity: 0.3 });

  // the doorway to the workshop: the light comes from there
  const dx = ROOM_W - 92;
  s.raw(`<polygon points="${dx},${FLOOR - 6} ${ROOM_W},${FLOOR - 6} ${ROOM_W},${H} ${dx - 150},${H}" fill="${PAPER}" opacity="0.16" stroke="none"/>`);
  s.rect(dx, 346, 96, FLOOR - 6 - 346, { fill: PAPER, width: 2.6 });
  s.rect(dx + 14, 474, 44, 80, { fill: '#efe6d2', single: true, opacity: 0.6 });      // the counter of the workshop, far away
  s.raw('<g data-go="shop" style="cursor:pointer">');
  s.rrect(dx - 22, 309, 106, 26, 8, { fill: '#fffdf6', single: true, width: 1.4 });
  s.text(dx + 31, 322, 'Workshop \u2192', { size: 15.5, weight: 700, rot: 0 });
  s.raw('</g>');

  for (const x of LAMPS) lamp(s, x, 296);

  // what lies around: boxes in the corner, a broom, paper and shavings on the floor, a bucket on its side
  s.rect(8, 566, 62, 56, { fill: WOOD_D, width: 2 });
  s.raw('<g transform="rotate(-6 46 540)">'); s.rect(18, 526, 50, 40, { fill: WOOD_L, width: 2 }); s.raw('</g>');
  s.line(24, 586, 56, 586, { single: true, opacity: 0.5 });
  s.line(84, 622, 110, 392, { color: WOOD_L, width: 4 });
  s.poly([[70, 622], [100, 622], [96, 598], [78, 596]], { fill: C.stencil, width: 1.8 });
  for (const [x, y, rot] of [[232, 648, 14], [262, 662, -22], [548, 652, -9], [742, 668, 31], [918, 646, 8], [1008, 664, -17]]) {
    s.raw(`<g transform="rotate(${rot} ${x} ${y})">`);
    s.rect(x - 13, y - 9, 26, 18, { fill: '#e9e4d6', single: true, width: 1.1 });
    s.line(x - 8, y - 3, x + 7, y - 3, { single: true, width: 0.9, opacity: 0.5 });
    s.raw('</g>');
  }
  for (const [x, y] of [[388, 640], [402, 652], [652, 644], [842, 656], [1100, 642]]) s.arc(x, y, 6, 0.4, 5.2, { color: WOOD_L, single: true, width: 1.6 });
  s.raw('<g transform="rotate(78 1112 606)">');
  s.poly([[1098, 588], [1126, 588], [1122, 622], [1102, 622]], { fill: C.metal, width: 1.8 });
  s.raw('</g>');

  STANDS.forEach((stand, i) => {
    const p = PROJECTS[i], x = stand.x, state = scene.states[p.id] ?? 'locked';
    s.raw(`<g data-stand="${p.id}" data-state="${state}" style="cursor:pointer">`);
    // the stand: a trestle that has seen better days
    s.rect(x - 64, TOP, 128, 13, { fill: WOOD_L, width: 2.2 });
    s.line(x - 52, TOP + 13, x - 58, FLOOR - 6, { width: 3 }); s.line(x + 52, TOP + 13, x + 58, FLOOR - 6, { width: 3 });
    s.line(x - 54, 590, x + 54, 590, { single: true });
    if (state === 'locked') dustSheet(s, x);
    else {
      THINGS[p.thing](s, x, look(state), state);
      if (state === 'done') {
        s.raw('<g class="bounce">');
        star(s, x + 52, 446, 15, C.gold);
        s.raw('</g>');
      } else if (state === 'begun') {
        // a pencil, left on the stand
        s.raw(`<g transform="rotate(-14 ${x - 44} ${TOP - 5})">`);
        s.rect(x - 62, TOP - 8, 30, 5, { fill: C.note, single: true, width: 1.1 });
        s.raw('</g>');
      }
    }
    // the sign: what it is, or when it opens
    s.line(x - 18, 392, x - 16, 408, { color: CHALK, single: true }); s.line(x + 18, 392, x + 16, 408, { color: CHALK, single: true });
    s.rrect(x - 66, 405, 132, 26, 8, { fill: state === 'locked' ? '#8b869c' : '#fffdf6', single: true, width: 1.4 });
    s.text(x, 418, state === 'locked' ? `after ${p.after} tools` : p.short, { size: 15.5, weight: state === 'locked' ? 400 : 700, rot: 0 });
    s.raw('</g>');
  });
  return inked(s.out.join(''));
}

/**
 * The upper wall of the room, where the workshop has its tool wall: a long
 * shelf with what has gathered on it, and a window with the night in it. It
 * does not move with the view. Drawn in the coordinates of the view (W x H).
 */
export function drawRoomWall() {
  const s = /** @type {any} */ (new Sketch('project-room-wall', W, H));
  s.raw(`<rect width="${W}" height="300" fill="${WALL_UP}" stroke="none"/>`);
  s.raw(`<rect y="292" width="${W}" height="10" fill="${WALL}" stroke="none"/>`);
  for (const x of LAMPS) s.line(x, 0, x, 300, { color: CHALK, single: true, width: 1.4 });
  // the window
  s.rect(884, 52, 150, 112, { fill: '#232a45', color: CHALK, width: 2.2 });
  s.line(959, 52, 959, 164, { color: CHALK, single: true }); s.line(884, 108, 1034, 108, { color: CHALK, single: true });
  s.circle(1000, 84, 13, { fill: '#f4edc9', color: CHALK, single: true, width: 1 });
  for (const [x, y] of [[906, 72], [932, 134], [976, 142], [1016, 128], [924, 96]]) s.raw(`<circle cx="${x}" cy="${y}" r="1.4" fill="#f4edc9" stroke="none"/>`);
  // a large plan, pinned at one corner only
  s.raw('<g transform="rotate(-5 330 110)">');
  s.rect(232, 52, 196, 116, { fill: '#5d6f9a', color: CHALK, width: 1.6 });
  s.rect(252, 74, 54, 40, { color: PLAN, single: true, width: 1.2 });
  s.line(306, 94, 344, 94, { color: PLAN, single: true, width: 1.2 }); s.line(344, 94, 336, 88, { color: PLAN, single: true, width: 1.2 }); s.line(344, 94, 336, 100, { color: PLAN, single: true, width: 1.2 });
  s.circle(374, 94, 22, { color: PLAN, single: true, width: 1.2 });
  for (let i = 0; i < 3; i++) s.line(252, 130 + i * 10, 400 - i * 34, 130 + i * 10, { color: PLAN, single: true, width: 1 });
  s.circle(240, 60, 2.6, { fill: C.red, single: true, width: 1 });
  s.raw('</g>');
  // the shelf, and what has gathered on it
  s.rect(170, 226, 660, 11, { fill: WOOD_D, width: 2.2 });
  for (const x of [214, 500, 786]) s.line(x, 237, x - 10, 262, { width: 2.4 });
  s.rect(196, 184, 58, 42, { fill: WOOD_L, width: 1.8 }); s.line(196, 198, 254, 198, { single: true, opacity: 0.5 });
  s.raw('<g transform="rotate(4 286 202)">'); s.rect(264, 190, 44, 36, { fill: C.stencil, width: 1.8 }); s.raw('</g>');
  for (const [x, fill, h] of /** @type {[number, string, number][]} */ ([[470, C.tile, 30], [494, C.sticker, 38], [520, C.machine, 26]])) {
    s.rrect(x, 226 - h, 20, h, 5, { fill, single: true, width: 1.5 });
    s.line(x + 2, 226 - h + 6, x + 18, 226 - h + 6, { single: true, width: 1 });
  }
  s.raw('<g transform="rotate(-18 600 212)">'); s.rect(564, 204, 76, 12, { fill: '#e9e4d6', single: true, width: 1.3 }); s.raw('</g>');
  for (const [x, w, fill, lean] of /** @type {[number, number, string, number][]} */ ([[676, 13, C.red, 0], [690, 16, C.blue, 0], [707, 12, C.green, 0], [724, 14, C.note, 13]])) {
    s.raw(`<g transform="rotate(${lean} ${x} 226)">`); s.rect(x, 182, w, 44, { fill, single: true, width: 1.4 }); s.raw('</g>');
  }
  s.rrect(760, 198, 34, 28, 6, { fill: C.metal, width: 1.8 }); s.arc(777, 198, 13, Math.PI, 2 * Math.PI, { single: true, width: 1.4 });
  // a cable that somebody meant to put away
  s.curve([[1060, 0], [1070, 90], [1104, 150], [1090, 214], [1124, 262]], { color: CHALK, single: true, width: 1.6 });
  // cobwebs in the corners
  for (const [a, b] of [[70, 0], [56, 44], [0, 62]]) s.line(0, 0, a, b, { color: CHALK, single: true, width: 0.9, opacity: 0.7 });
  for (const r of [26, 48]) s.arc(0, 0, r, 0.1, 1.45, { color: CHALK, single: true, width: 0.9, opacity: 0.7 });
  return inked(s.out.join(''));
}
