// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The workshop, seen from the front: the tool wall, the counter with its door,
// and one bench for each corner. Drawn with the hand-drawn pen of the design
// language. Redrawn only when something changes; Theo has his own layer.

import { Sketch, INK, PAPER } from '../../planning/design-language/tools/sketch.mjs';
import { C, drawToken, describeToken } from '../../planning/design-language/tools/glyphs.mjs';
import { inked } from './theo.js';

/** The view is W wide. The workshop itself is longer (WORLD, below), and the view follows Theo. */
export const W = 1280, H = 720, FLOOR = 628;

/** What hangs on the wall for each skill: glyphs of the design language. */
/** @type {Record<string, string>} */
export const CARD = {
  'reflect-type': 'eyebrows int',
  'info-compare': 'info eq info',
  'reflect-named': 'eyebrows drawer',
  'reflect-member': 'eyebrows slot',
  'identifier-of': 'nametag',
  'splice-type': 'intInfo to int',
  'splice-value': 'pop',
  'splice-member': 'slotInfo to slot',
  'compile-time-only': 'burst door',
  'consteval-fn': 'bench',
  'constexpr-vector': 'tray hourglass',
  'data-members': 'slots keyMaster',
  'template-for': 'stamp:1 stamp:2 stamp:3',
  'define-static-array': 'tray to plaque',
  'enumerators-of': 'dial',
  'enum-to-name': 'enumr to nametag',
  'loop-members': 'slots to pop',
  'loop-any-type': 'stencilCrate slots',
  'null-info': 'info',
  'member-by-name': 'nametag to slot',
  'define-static-string': 'quote to plaqueText',
  'names-table': 'slots to plaque',
  'name-to-enum': 'nametag to enumr',
  'keys': 'keyMaster key keyNone',
  'access-of-member': 'lockOpen lockHalf lock',
  'ranges-on-info': 'tray funnel',
  'members-of': 'crateAll key',
  'reflect-template': 'eyebrows stencilCrate',
  'kinds-basic': 'tile drawer machine',
  'kinds-alias': 'sticker peel',
  'parent-of': 'up',
  'type-of': 'drawer to tile',
  'function-parts': 'hopper chute',
  'bases-of': 'pallet joint',
  'member-functions': 'crateAll to machine',
  'template-parts': 'filled to holes',
  'substitute': 'holes to filled',
  'members-to-tuple': 'slots to tray',
  'designated-init': 'crateOpen slotInit',
  'data-member-spec': 'slip',
  'consteval-block': 'bench here',
  'define-aggregate': 'slip press crate',
  'reflect-limits': 'eyebrows value lampOff',
  'reflect-constant': 'value to info',
  'splice-needs-constant': 'pop nail',
  'extract': 'info to value',
  'annotations': 'crateNoted',
  'annotations-typed': 'noteT',
  'constexpr-exceptions': 'bench redTag',
  'has-identifier': 'nametag lampOn',
  'meta-exception': 'redTag megaphone',
  'splice-template': 'stencilInfo to stencil',
  'splice-namespace': 'roomInfo to room',
  'info-template-param': 'info to holes',
  'display-string': 'megaphone',
  'source-location': 'mappin',
  'kinds-template': 'stencilCrate stencilMachine stencilDrawer',
  'where-am-i': 'machineHere crateHere roomHere',
  'static-members': 'sideDrawer',
  'member-details': 'bitslot slotInit slotPencil',
  'complete-type': 'crateGhost crateFull',
  'value-object-variable': 'drawer drawerObj value',
  'operators': 'machineOp opToken',
  'is-const': 'pin drawer machine',
  'virtual': 'switch switchOpen plate',
  'how-declared': 'pencil gearStd machineX',
  'storage-linkage': 'bolt spool linkOut',
  'size-of': 'caliper level bits',
  'offset-of': 'ruler',
  'traits-twins': 'tile to lampOn',
  'traits-properties': 'pin feather dialBox',
  'traits-two': 'tile eq tileB',
  'traits-counting': 'depth length tupleTray',
  'traits-many-args': 'build play',
  'cutters': '-pin +ptr under',
  'cutters-many': 'funnel tuplePick oneOfPick',
};

/**
 * How the cards share the wall: as large as they can be while all fit.
 * @param {number} n number of cards @param {number} w width of the wall @param {number} h its height
 * @returns {{ cols: number, k: number, dx: number, dy: number }} cards per row, scale, and the steps between cards
 */
export function wallGrid(n, w, h) {
  for (let rows = 1; ; rows++) {
    const k = Math.min(0.98, (h - 12) / (rows * 128));
    const cols = Math.floor((w - 28) / (120 * k));
    if (rows * cols >= n) {
      const used = Math.min(cols, Math.ceil(n / rows));
      return { cols: used, k, dx: Math.min(124 * k, (w - 28 - 120 * k) / Math.max(1, used - 1)), dy: (h - 12) / rows };
    }
  }
}

/** Between the counter and the first bench there is room for the dog's bed, and for Theo to stand beside it. */
const BED_ROOM = 190;
/** To the left of the counter there is room for the passage into the project room. */
const PASSAGE_ROOM = 84;
/** The middle of that passage. Theo goes through when he walks on to the left. */
export const PASSAGE_X = 58;
/** The places Theo can use, from left to right. `corner` is an area of the curriculum. */
export const PLACES = [
  { id: 'counter', corner: null, name: 'The counter', short: 'Counter', emblem: 'door' },
  { id: 'bubbles', corner: 'bubbles', name: 'The bubble bench', short: 'Bubbles', emblem: 'wand' },
  { id: 'names', corner: 'names', name: 'The name tags', short: 'Name tags', emblem: 'nametag' },
  { id: 'splice', corner: 'splice', name: 'The splice frame', short: 'Splice frame', emblem: 'pop' },
  { id: 'modern', corner: 'modern', name: 'The new wing', short: 'New wing', emblem: 'stamp:new' },
  { id: 'crates', corner: 'crates', name: 'The crate openers', short: 'Crates', emblem: 'crate' },
  { id: 'line', corner: 'line', name: 'The assembly line', short: 'Assembly line', emblem: 'gearStd' },
  { id: 'values', corner: 'values', name: 'Wands and pins', short: 'Wands & pins', emblem: 'plaque' },
  { id: 'kinds', corner: 'kinds', name: 'The sorting trays', short: 'Sorting trays', emblem: 'tray' },
  { id: 'related', corner: 'related', name: 'The pathfinders', short: 'Pathfinders', emblem: 'up' },
  { id: 'machines', corner: 'machines', name: 'The machine inspectors', short: 'Inspectors', emblem: 'machine' },
  { id: 'build', corner: 'build', name: 'The stencils and presses', short: 'Stencils', emblem: 'stencil' },
  { id: 'errors', corner: 'errors', name: 'The red tags', short: 'Red tags', emblem: 'redTag' },
  { id: 'measure', corner: 'measure', name: 'The measuring tools', short: 'Measuring', emblem: 'ruler' },
  { id: 'tiles', corner: 'tiles', name: 'The tile testers', short: 'Tile testers', emblem: 'tile' },
].map((p, i) => ({ ...p, x: PASSAGE_ROOM + 126 + i * 147 + (i ? BED_ROOM : 0) }));
/** Where the dog's bed is: beside the counter and its door. Theo comes in past it. */
export const BED_X = PASSAGE_ROOM + 281;
/** The length of the workshop, and how far Theo can go. */
export const WORLD = PLACES[PLACES.length - 1].x + 126;
export const MIN_X = 46, MAX_X = WORLD - 46;

/** @param {number} x @returns {typeof PLACES[number] | null} the place Theo stands at */
export function placeAt(x) {
  return PLACES.find((p) => Math.abs(p.x - x) < 56) ?? null;
}

const TIER = [
  { rim: '#8a8f98', stars: 0, dash: '5 4', card: null },
  { rim: C.bronze, stars: 1, dash: undefined, card: '#fffdf6' },
  { rim: C.silver, stars: 2, dash: undefined, card: '#fffdf6' },
  { rim: C.gold, stars: 3, dash: undefined, card: '#fff8dc' },
];

/** @param {any} s @param {number} x @param {number} y @param {number} r @param {string} fill */
export function star(s, x, y, r, fill) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  s.poly(pts, { fill, single: true, width: 1.1 });
}

/** A four-pointed sparkle as a path. @param {number} x @param {number} y @param {number} r */
function sparkle(x, y, r) {
  const q = r * 0.24, f = (/** @type {number} */ n) => n.toFixed(1);
  return `<path d="M${f(x)} ${f(y - r)}L${f(x + q)} ${f(y - q)}L${f(x + r)} ${f(y)}L${f(x + q)} ${f(y + q)}L${f(x)} ${f(y + r)}L${f(x - q)} ${f(y + q)}L${f(x - r)} ${f(y)}L${f(x - q)} ${f(y - q)}Z"/>`;
}

/**
 * One tool card, 120 x 126 units before scaling. tier 0 is the dashed outline of a tool not earned yet.
 * @param {any} s @param {string} tokens @param {number} tier @param {number} ox @param {number} oy @param {number} k scale
 */
export function drawCard(s, tokens, tier, ox, oy, k) {
  const t = TIER[tier], locked = tier === 0;
  s.raw(`<g transform="translate(${ox} ${oy}) scale(${k})">`);
  s.rrect(7, 12, 106, 102, 12, { fill: t.card ?? undefined, color: t.rim, width: locked ? 2 : 4.5, dash: t.dash });
  if (!locked) s.rrect(7, 12, 106, 102, 12, { width: 1.3, single: true });
  for (const hx of [24, 96]) s.circle(hx, 24, 3.2, { fill: locked ? undefined : INK, single: true, dash: locked ? '2 2' : undefined });
  for (let i = 0; i < t.stars; i++) star(s, 60 + (i - (t.stars - 1) / 2) * 13, 23, 5.5, t.rim);
  if (locked) s.raw('<g opacity="0.3">');
  const list = tokens.split(' '), n = list.length, u = [0, 28, 19, 14.5][n];
  const step = n === 1 ? 0 : n === 2 ? 44 : 33;
  list.forEach((tok, i) => drawToken(s, tok, 60 + (i - (n - 1) / 2) * step, 68, u));
  if (locked) s.raw('</g>');
  s.raw('</g>');
}

/**
 * @typedef {object} Scene
 * @property {{ id: string, tier: number }[]} cards     the skills on the wall, in teaching order
 * @property {string | null} newAt                      id of the place where a new tool waits
 * @property {boolean} [closed]                         the sitting is done: a sign hangs in the window of the door
 * @property {number} orders                            orders on the counter now
 * @property {number} backRoom                          older orders in the back room
 * @property {Record<string, number>} earnedAt          earned skills per place id
 * @property {boolean} [project]                        a project of the project room is open and not finished: its lamp is on
 */

/**
 * The tool wall: a pegboard with one card per skill. It does not move with
 * the view. Drawn in the coordinates of the view (W x H).
 * @param {Scene['cards']} cards
 */
export function drawWall(cards) {
  const scene = { cards };
  const s = /** @type {any} */ (new Sketch('wall', W, H));
  const bx = 150, by = 22, bw = 980, bh = 268;
  s.rrect(bx, by, bw, bh, 14, { fill: '#f3e9d2', width: 2.4 });
  for (let x = bx + 30; x < bx + bw - 10; x += 46) for (let y = by + 24; y < by + bh - 10; y += 44) s.raw(`<circle cx="${x}" cy="${y}" r="1.6" fill="${INK}" opacity="0.16" stroke="none"/>`);
  const grid = wallGrid(scene.cards.length, bw, bh);
  const left = bx + (bw - (grid.cols - 1) * grid.dx - 120 * grid.k) / 2;
  scene.cards.forEach((card, i) => {
    const col = i % grid.cols, row = Math.floor(i / grid.cols), k = grid.k;
    const ox = left + col * grid.dx, oy = by + 6 + row * grid.dy + (grid.dy - 126 * k) / 2;
    // Each card hangs in a group of its own, so that the welcome can move it:
    // where its hooks are, where its middle is, and how far along the wall it hangs.
    const cx = ox + 60 * k, top = oy + 24 * k, cy = oy + 63 * k;
    s.raw(`<g class="hang" data-tier="${card.tier}" data-cx="${cx.toFixed(1)}" data-top="${top.toFixed(1)}" data-cy="${cy.toFixed(1)}" data-u="${((cx - bx) / bw).toFixed(3)}">`);
    drawCard(s, CARD[card.id] ?? 'info', card.tier, ox, oy, k);
    if (card.tier === 3) {
      // A gold card can gleam: two sparkles, unseen until the welcome lights them.
      s.raw(`<g class="gleam" opacity="0" stroke="${C.gold}" stroke-width="${(3.2 * k).toFixed(2)}" stroke-linejoin="round" fill="#fffef2">${sparkle(ox + 102 * k, oy + 22 * k, 34 * k)}${sparkle(ox + 20 * k, oy + 100 * k, 21 * k)}</g>`);
    }
    s.raw('</g>');
  });
  return inked(s.out.join(''));
}

/** The long workshop below the tool wall: WORLD x H. The view shows a part of it. @param {Scene} scene */
export function drawWorkshop(scene) {
  const s = /** @type {any} */ (new Sketch('workshop', WORLD, H));
  // the back wall and the floor
  s.raw(`<rect width="${WORLD}" height="${H}" fill="${PAPER}" stroke="none"/>`);
  s.raw(`<rect y="${FLOOR - 6}" width="${WORLD}" height="${H - FLOOR + 6}" fill="#efe6d2" stroke="none"/>`);
  s.line(0, FLOOR - 6, WORLD, FLOOR - 6, { width: 2.2 });
  for (let x = 40; x < WORLD; x += 172) s.line(x, FLOOR + 14 + (x % 3) * 9, x + 70, FLOOR + 14 + (x % 3) * 9, { single: true, opacity: 0.25 });

  drawPassage(s, PASSAGE_X, !!scene.project);
  for (const p of PLACES) {
    const x = p.x;
    if (p.id === 'counter') {
      // the door to the running program, and the counter in front of it
      s.rect(x - 46, 340, 92, FLOOR - 6 - 340, { fill: '#d9c9a6', width: 2.2 });
      s.rect(x - 30, 362, 60, 70, { fill: C.blue, single: true });
      s.line(x, 362, x, 432, { single: true }); s.line(x - 30, 397, x + 30, 397, { single: true });
      s.circle(x + 30, 500, 4.5, { fill: C.brass, single: true });
      s.rect(x - 66, 548, 132, FLOOR - 6 - 548, { fill: C.wood, width: 2.2 });
      s.rect(x - 74, 536, 148, 14, { fill: C.woodLight, width: 2.2 });
      // the bell
      s.arc(x + 44, 536, 13, Math.PI, 2 * Math.PI, { fill: C.brass, width: 1.8 });
      s.circle(x + 44, 520, 2.6, { fill: INK, single: true });
      // waiting orders: slips on the counter
      const n = Math.min(scene.orders, 5);
      for (let i = 0; i < n; i++) {
        const sx = x - 58 + i * 17, sy = 512 - (i % 2) * 5;
        s.raw(`<g class="slip-wait" style="animation-delay:${-i * 0.23}s">`);
        s.rect(sx, sy, 15, 21, { fill: C.note, single: true, width: 1.3 });
        s.line(sx + 3, sy + 7, sx + 12, sy + 7, { single: true, width: 1 }); s.line(sx + 3, sy + 12, sx + 10, sy + 12, { single: true, width: 1 });
        s.raw('</g>');
      }
      // The sitting is done: a small sign hangs in the window, on a string from a nail.
      if (scene.closed) {
        s.raw('<g data-sign="closed">');
        s.line(x, 371, x - 20, 388, { single: true, width: 1 }); s.line(x, 371, x + 20, 388, { single: true, width: 1 });
        s.circle(x, 370, 1.8, { fill: INK, single: true });
        s.rrect(x - 27, 387, 54, 30, 4, { fill: '#fffdf6', single: true, width: 1.4 });
        s.text(x, 397, 'done', { size: 12.5, weight: 700, rot: -2 });
        s.text(x, 409, 'for now', { size: 12.5, weight: 700, rot: -2 });
        s.raw('</g>');
      }
      // No number here: how much waits is not Theo's worry, and a pile is no welcome.
      if (scene.backRoom > 0) s.text(x, 470, 'more in the back', { size: 13, rot: -2 });
    } else {
      // a workbench
      s.rect(x - 56, 548, 112, 13, { fill: C.woodLight, width: 2.2 });
      s.line(x - 46, 561, x - 50, FLOOR - 6, { width: 3 }); s.line(x + 46, 561, x + 50, FLOOR - 6, { width: 3 });
      s.line(x - 47, 590, x + 47, 590, { single: true });
      const done = scene.earnedAt[p.id] ?? 0;
      for (let i = 0; i < Math.min(done, 5); i++) s.rect(x - 44 + i * 18, 533, 13, 14, { fill: [C.tile, C.sticker, C.stencil, C.machine, C.green][i], single: true, width: 1.3 });
    }
    // the sign: an emblem on a round board, and the name
    s.line(x - 18, 300, x - 16, 336, { single: true }); s.line(x + 18, 300, x + 16, 336, { single: true });
    if (p.id !== 'counter') {
      s.circle(x, 372, 38, { fill: '#fffdf6', width: 2.2 });
      drawToken(s, p.emblem, x, 372, 21);
    }
    const ty = p.id === 'counter' ? 322 : 428;
    s.raw(`<g data-sign="${p.id}">`);
    s.rrect(x - 62, ty - 13, 124, 26, 8, { fill: '#fffdf6', single: true, width: 1.4 });
    s.text(x, ty, p.short, { size: 15.5, weight: 700, rot: 0 });
    s.raw('</g>');
    if (scene.newAt === p.id) {
      s.raw('<g class="bounce">');
      star(s, x + 44, 338, 17, C.gold);
      s.text(x + 44, 339, 'new', { size: 10.5, weight: 700, rot: -8 });
      s.raw('</g>');
    }
  }
  return inked(s.out.join(''));
}

/**
 * In the workshop, to the left of the counter: the way into the project room.
 * It is dark in there. The lamp is on when a project waits to be worked on.
 * @param {any} s the pen of the workshop @param {number} x the middle of the passage @param {boolean} lit
 */
function drawPassage(s, x, lit) {
  s.rect(x - 40, 346, 80, FLOOR - 6 - 346, { fill: '#4d495c', width: 2.6 });
  if (lit) s.raw(`<polygon points="${x - 9},402 ${x + 9},402 ${x + 34},${FLOOR - 8} ${x - 34},${FLOOR - 8}" fill="#ffe9a6" opacity="0.3" stroke="none"/>`);
  s.line(x, 348, x, 384, { color: '#9a94ad', single: true, width: 1.2 });
  s.poly([[x - 13, 402], [x + 13, 402], [x + 7, 384], [x - 7, 384]], { fill: lit ? C.gold : '#8b869c', width: 1.6 });
  s.rect(x - 24, 566, 30, 50, { fill: '#aaa5b8', single: true, opacity: 0.55 });
  s.raw('<g data-sign="room" style="cursor:pointer">');
  s.rrect(x - 53, 309, 106, 26, 8, { fill: '#fffdf6', single: true, width: 1.4 });
  s.text(x, 322, '\u2190 Projects', { size: 15.5, weight: 700, rot: 0 });
  s.raw('</g>');
}

/**
 * A sign at the edge of the view that points to something out of sight.
 * @param {'new' | 'orders' | 'room' | 'shop' | 'stand'} what @param {-1 | 1} side @param {number} x @param {number} y
 */
export function drawPointer(what, side, x, y) {
  const s = /** @type {any} */ (new Sketch(`pointer:${what}:${side}`, 120, 60));
  const label = { new: 'new tool', orders: 'orders', room: 'projects', shop: 'workshop', stand: 'project' }[what];
  const w = { new: 86, orders: 78, room: 92, shop: 100, stand: 86 }[what];
  s.rrect(-w / 2, -15, w, 30, 10, { fill: what === 'new' ? '#fff8dc' : what === 'orders' ? C.note : '#fffdf6', width: 1.8 });
  s.text(0, 1, side < 0 ? `\u2190 ${label}` : `${label} \u2192`, { size: 15, weight: 700, rot: 0 });
  return `<g transform="translate(${x} ${y})" data-go="${what}" style="cursor:pointer"><g class="bounce">${inked(s.out.join(''))}</g></g>`;
}

/** A single card as a small picture, for lists. @param {string} id @param {number} tier @param {number} px */
export function cardSvg(id, tier, px) {
  const s = /** @type {any} */ (new Sketch(`card:${id}`, 120, 126));
  drawCard(s, CARD[id] ?? 'info', tier, 0, 0, 1);
  return `<svg viewBox="0 0 120 126" width="${px}" height="${Math.round(px * 1.05)}">${inked(s.out.join(''))}</svg>`;
}

/**
 * What is to be seen on a card: each of its glyphs as a small picture, with
 * the words of the design language for it. Glyphs that say the same come once.
 * @param {string} id @returns {{ svg: string, text: string }[]}
 */
export function cardParts(id) {
  /** @type {{ svg: string, text: string }[]} */
  const parts = [];
  for (const token of (CARD[id] ?? 'info').split(' ')) {
    const text = describeToken(token);
    if (parts.some((p) => p.text === text)) continue;
    const s = /** @type {any} */ (new Sketch(`part:${token}`, 60, 60));
    drawToken(s, token, 30, 30, 19);
    parts.push({ svg: `<svg viewBox="0 0 60 60" aria-hidden="true">${inked(s.out.join(''))}</svg>`, text });
  }
  return parts;
}
