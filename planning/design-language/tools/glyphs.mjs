// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// @ts-nocheck  (plain drawing code; the game checks its own files only)
// The symbol vocabulary of the design language. Every glyph draws one idea
// into a square of half-size u centred on (x, y). Entities, operators and
// award cards are all composed from these same glyphs, so a symbol learned in
// one place means the same thing everywhere.
import { INK } from './sketch.mjs';
import { drawFigure, drawEyebrows } from './figure.mjs';

export const C = {
  tile: '#8fd3c4', tileB: '#4fb3a3', value: '#ffffff', wood: '#e2b77c', woodLight: '#f1d6a8',
  machine: '#b9a2e0', bubble: '#9ccbf0', stencil: '#f5dc7a', sticker: '#f6a9bf', note: '#ffe873',
  room: '#d6cdbf', paper: '#ffffff', metal: '#c7ccd3', brass: '#e3c15a', red: '#e8736b',
  green: '#86c98a', blue: '#cfe3f7', bronze: '#c98b5a', silver: '#bfc5cc', gold: '#f0c24b',
};

const fit = (u, label, k = 0.62) => Math.min(u * k, (u * 2.5) / Math.max(1, String(label).length));
const R = (s, x, y, w, h, st) => s.rect(x - w / 2, y - h / 2, w, h, st);

// --- building blocks -------------------------------------------------------
function tileAt(s, x, y, u, label, fill = C.tile, st = {}) {
  R(s, x, y, u * 1.5, u * 1.5, { fill, ...st });
  if (label) s.text(x, y + u * 0.04, label, { size: fit(u, label) });
}
function crateAt(s, x, y, u, { label, dash, fill = C.wood } = {}) {
  R(s, x, y + u * 0.1, u * 1.7, u * 1.4, { fill: dash ? undefined : fill, dash });
  const lid = label ? -0.12 : -0.25;
  s.line(x - u * 0.85, y + u * lid, x + u * 0.85, y + u * lid, { dash, single: true });
  if (!dash) { s.line(x - u * 0.3, y + u * lid, x - u * 0.3, y + u * 0.8, { single: true, opacity: 0.45 }); s.line(x + u * 0.3, y + u * lid, x + u * 0.3, y + u * 0.8, { single: true, opacity: 0.45 }); }
  if (label) s.text(x, y - u * 0.35, label, { size: Math.min(u * 0.44, (u * 1.9) / label.length) });
}
function machineAt(s, x, y, u, { label, dash, fill = C.machine, hoppers = 2, hi } = {}) {
  for (let i = 0; i < hoppers; i++) {
    const hx = x + (hoppers === 1 ? 0 : (i - 0.5) * u * 0.8);
    s.poly([[hx - u * 0.3, y - u * 0.85], [hx + u * 0.3, y - u * 0.85], [hx + u * 0.18, y - u * 0.45], [hx - u * 0.18, y - u * 0.45]], { fill: dash ? undefined : (hi === i ? C.red : C.metal), dash });
  }
  s.rrect(x - u * 0.8, y - u * 0.45, u * 1.4, u * 1.2, u * 0.25, { fill: dash ? undefined : fill, dash });
  s.poly([[x + u * 0.6, y + u * 0.05], [x + u, y + u * 0.15], [x + u, y + u * 0.5], [x + u * 0.6, y + u * 0.4]], { fill: dash ? undefined : C.metal, dash });
  if (label) s.text(x - u * 0.1, y + u * 0.15, label, { size: fit(u, label, 0.5) });
  else if (!dash) s.circle(x - u * 0.15, y + u * 0.15, u * 0.26, { single: true });
}
function drawerAt(s, x, y, u, { label, dash } = {}) {
  s.poly([[x - u * 0.8, y - u * 0.5], [x - u * 0.8, y + u * 0.7], [x + u * 0.8, y + u * 0.7], [x + u * 0.8, y - u * 0.5]], { open: true, fill: dash ? undefined : C.woodLight, dash });
  s.circle(x, y + u * 0.35, u * 0.11, { fill: INK, single: true });
  if (label) { R(s, x, y - u * 0.08, u * 1.25, u * 0.5, { fill: C.paper, single: true }); s.text(x, y - u * 0.07, label, { size: Math.min(u * 0.42, (u * 1.9) / label.length) }); }
}
function dialAt(s, x, y, u, { hi, box } = {}) {
  if (box) R(s, x, y, u * 1.8, u * 1.8, { fill: C.room });
  s.circle(x, y, u * 0.7, { fill: C.metal });
  for (let i = 0; i < 5; i++) {
    const a = -2.6 + i * 0.52;
    s.line(x + Math.cos(a) * u * 0.72, y + Math.sin(a) * u * 0.72, x + Math.cos(a) * u * 0.95, y + Math.sin(a) * u * 0.95, { single: true, color: hi === i ? C.red : INK, width: hi === i ? 2.6 : 1.5 });
  }
  s.line(x, y, x + Math.cos(-1.56) * u * 0.5, y + Math.sin(-1.56) * u * 0.5, { width: 2.2 });
  s.circle(x, y, u * 0.1, { fill: INK, single: true });
}
function stencilAt(s, x, y, u, hole) {
  R(s, x, y, u * 1.8, u * 1.6, { fill: C.stencil, fillOpacity: 0.75 });
  hole(s, x, y, u * 0.62);
}
function lockAt(s, x, y, u, mode) {
  const sx = mode === 'open' ? x + u * 0.42 : x;
  s.arc(sx, y - u * 0.25, u * 0.36, Math.PI, mode === 'half' ? 5.6 : 2 * Math.PI, { width: 2.2 });
  if (mode === 'open') s.line(sx - u * 0.36, y - u * 0.25, sx - u * 0.36, y, { width: 2.2, single: true });
  R(s, x, y + u * 0.3, u * 1.1, u * 0.9, { fill: mode === 'open' ? C.green : mode === 'half' ? C.gold : C.red });
  s.circle(x, y + u * 0.25, u * 0.1, { fill: INK, single: true });
}
function keyAt(s, x, y, u, { star, cross, tag } = {}) {
  s.circle(x - u * 0.5, y, u * 0.34, { fill: C.brass });
  s.line(x - u * 0.16, y, x + u * 0.85, y, { width: 2.2 });
  s.line(x + u * 0.55, y, x + u * 0.55, y + u * 0.3, { width: 2.2, single: true });
  s.line(x + u * 0.8, y, x + u * 0.8, y + u * 0.3, { width: 2.2, single: true });
  if (star) s.text(x - u * 0.5, y + u * 0.02, '★', { size: u * 0.42 });
  if (cross) s.line(x - u * 0.8, y - u * 0.6, x + u * 0.8, y + u * 0.6, { color: C.red, width: 2.4 });
  if (tag) crateAt(s, x + u * 0.35, y - u * 0.55, u * 0.4);
}
function linkAt(s, x, y, u) {
  s.ellipse(x - u * 0.3, y, u * 0.48, u * 0.28, { width: 2.2 });
  s.ellipse(x + u * 0.3, y, u * 0.48, u * 0.28, { width: 2.2 });
}
function tagAt(s, x, y, u, label, fill = C.paper) {
  s.poly([[x - u * 0.9, y], [x - u * 0.55, y - u * 0.4], [x + u * 0.9, y - u * 0.4], [x + u * 0.9, y + u * 0.4], [x - u * 0.55, y + u * 0.4]], { fill });
  s.circle(x - u * 0.58, y, u * 0.08, { single: true });
  if (label) s.text(x + u * 0.2, y, label, { size: fit(u, label, 0.46) });
}
function cross(s, x, y, u) {
  s.line(x - u * 0.8, y - u * 0.8, x + u * 0.8, y + u * 0.8, { color: C.red, width: 2.6 });
  s.line(x + u * 0.8, y - u * 0.8, x - u * 0.8, y + u * 0.8, { color: C.red, width: 2.6 });
}
function check(s, x, y, u, color = '#3a9a48') {
  s.line(x - u * 0.5, y, x - u * 0.1, y + u * 0.45, { color, width: 2.6 });
  s.line(x - u * 0.1, y + u * 0.45, x + u * 0.6, y - u * 0.5, { color, width: 2.6 });
}
function spark(s, x, y, u, st = {}) {
  s.poly([[x + u * 0.15, y - u * 0.9], [x - u * 0.45, y + u * 0.1], [x - u * 0.02, y + u * 0.1], [x - u * 0.2, y + u * 0.9], [x + u * 0.5, y - u * 0.2], [x + u * 0.05, y - u * 0.2]], { fill: C.gold, ...st });
}
function motion(s, x, y, u) {
  for (const k of [-0.5, 0, 0.5]) s.line(x - u * 1.0, y + k * u, x - u * 0.55, y + k * u, { single: true });
}

// --- the vocabulary: name -> [description, draw] ---------------------------
export const G = {
  // types
  tile: ['a type tile', (s, x, y, u, p) => tileAt(s, x, y, u, p ?? 'T')],
  tileB: ['a second type tile', (s, x, y, u, p) => tileAt(s, x, y, u, p ?? 'U', C.tileB)],
  void: ['a hollow tile: void', (s, x, y, u) => { R(s, x, y, u * 1.5, u * 1.5, { dash: '4 3' }); }],
  nullp: ['a tile pointing at the ground: nullptr_t', (s, x, y, u) => { tileAt(s, x, y, u); s.line(x, y - u * 0.4, x, y + u * 0.15, { single: true }); for (const [k, w] of [[0.15, 0.5], [0.32, 0.32], [0.49, 0.14]]) s.line(x - u * w, y + u * k, x + u * w, y + u * k, { single: true }); }],
  intInfo: ['the int tile inside a bubble: the reflection of int', (s, x, y, u) => { G.int[1](s, x, y, u * 0.74); bubble(s, x, y, u * 1.12); }],
  slotInfo: ['a slot of a crate inside a bubble: the reflection of a member', (s, x, y, u) => { G.slot[1](s, x, y + u * 0.14, u * 0.7); bubble(s, x, y, u * 1.12); }],
  stencilInfo: ['a stencil inside a bubble: the reflection of a template', (s, x, y, u) => { G.stencil[1](s, x, y, u * 0.74); bubble(s, x, y, u * 1.12); }],
  roomInfo: ['a cabinet inside a bubble: the reflection of a namespace', (s, x, y, u, p) => { G.room[1](s, x, y + u * 0.03, u * 0.7, p); bubble(s, x, y, u * 1.12); }],
  info: ['a round bubble tile: std::meta::info', (s, x, y, u) => { s.circle(x, y, u * 0.8, { fill: C.bubble, fillOpacity: 0.55 }); s.arc(x, y, u * 0.55, 3.5, 4.4, { single: true, color: '#fff', width: 2.2 }); }],
  pin: ['a nail through the tile: const', (s, x, y, u) => { tileAt(s, x, y + u * 0.15, u * 0.85); s.line(x, y - u * 0.9, x, y + u * 0.1, { width: 2.4 }); s.line(x - u * 0.3, y - u * 0.9, x + u * 0.3, y - u * 0.9, { width: 2.8 }); }],
  steam: ['steam rising from the tile: volatile', (s, x, y, u) => { tileAt(s, x, y + u * 0.3, u * 0.75); for (const k of [-0.4, 0, 0.4]) s.curve([[x + k * u, y - u * 0.35], [x + k * u + u * 0.12, y - u * 0.55], [x + k * u - u * 0.12, y - u * 0.75], [x + k * u, y - u * 0.95]], { single: true }); }],
  cv: ['nail and steam: const volatile', (s, x, y, u) => { tileAt(s, x, y + u * 0.3, u * 0.75); s.line(x - u * 0.3, y - u * 0.85, x - u * 0.3, y + u * 0.2, { width: 2.4 }); s.line(x - u * 0.52, y - u * 0.85, x - u * 0.08, y - u * 0.85, { width: 2.6 }); s.curve([[x + u * 0.35, y - u * 0.3], [x + u * 0.47, y - u * 0.5], [x + u * 0.23, y - u * 0.72], [x + u * 0.35, y - u * 0.92]], { single: true }); }],
  ptr: ['a signpost pointing at a tile: pointer', (s, x, y, u) => { s.poly([[x - u * 0.9, y - u * 0.3], [x - u * 0.05, y - u * 0.3], [x + u * 0.3, y], [x - u * 0.05, y + u * 0.3], [x - u * 0.9, y + u * 0.3]], { fill: C.metal }); s.line(x - u * 0.5, y + u * 0.3, x - u * 0.5, y + u * 0.9, { width: 2.2 }); tileAt(s, x + u * 0.62, y, u * 0.42); }],
  lref: ['a ribbon tied to the tile: lvalue reference', (s, x, y, u) => { tileAt(s, x - u * 0.2, y + u * 0.2, u * 0.75); s.line(x + u * 0.3, y - u * 0.3, x + u * 0.55, y - u * 0.6, { single: true }); tagAt(s, x + u * 0.5, y - u * 0.68, u * 0.5, '&', C.sticker); }],
  rref: ['a ribbon on a moving tile: rvalue reference', (s, x, y, u) => { tileAt(s, x, y + u * 0.2, u * 0.7); motion(s, x - u * 0.1, y + u * 0.2, u * 0.7); s.line(x + u * 0.4, y - u * 0.3, x + u * 0.55, y - u * 0.6, { single: true }); tagAt(s, x + u * 0.45, y - u * 0.68, u * 0.55, '&&', C.sticker); }],
  ref: ['a ribbon tag: reference', (s, x, y, u) => { tagAt(s, x, y, u, '&', C.sticker); }],
  tray: ['a tray of equal tiles: array', (s, x, y, u, p) => { R(s, x, y, u * 1.9, u * 0.8, { fill: C.tile }); s.line(x - u * 0.32, y - u * 0.4, x - u * 0.32, y + u * 0.4, { single: true }); s.line(x + u * 0.32, y - u * 0.4, x + u * 0.32, y + u * 0.4, { single: true }); if (p) s.text(x, y - u * 0.7, p, { size: u * 0.42 }); }],
  trayN: ['a tray with a counted length: bounded array', (s, x, y, u) => G.tray[1](s, x, y, u, '[3]')],
  trayOpen: ['a tray with a torn end: unbounded array', (s, x, y, u) => { s.poly([[x + u * 0.6, y - u * 0.4], [x - u * 0.95, y - u * 0.4], [x - u * 0.95, y + u * 0.4], [x + u * 0.6, y + u * 0.4]], { open: true, fill: C.tile }); s.line(x - u * 0.32, y - u * 0.4, x - u * 0.32, y + u * 0.4, { single: true }); s.curve([[x + u * 0.6, y - u * 0.4], [x + u * 0.85, y - u * 0.2], [x + u * 0.55, y], [x + u * 0.85, y + u * 0.2], [x + u * 0.6, y + u * 0.4]], { single: true }); s.text(x, y - u * 0.7, '[ ]', { size: u * 0.42 }); }],
  blueprint: ['a machine blueprint: function type', (s, x, y, u) => { R(s, x, y, u * 1.9, u * 1.9, { fill: C.blue }); machineAt(s, x, y + u * 0.1, u * 0.75, { dash: '4 3' }); }],
  memptr: ['a signpost pointing at a crate slot: pointer to data member', (s, x, y, u) => { crateAt(s, x + u * 0.35, y, u * 0.6); R(s, x + u * 0.35, y + u * 0.22, u * 0.5, u * 0.3, { fill: C.red, single: true }); s.arrow(x - u * 0.95, y + u * 0.2, x - u * 0.1, y + u * 0.2, { width: 2.2 }); }],
  memfn: ['a signpost pointing at a machine in a crate: pointer to member function', (s, x, y, u) => { crateAt(s, x + u * 0.35, y, u * 0.6); s.circle(x + u * 0.35, y + u * 0.22, u * 0.2, { fill: C.machine, single: true }); s.arrow(x - u * 0.95, y + u * 0.2, x - u * 0.05, y + u * 0.2, { width: 2.2 }); }],
  // classes and their parts
  crate: ['a crate: class type', (s, x, y, u, p) => crateAt(s, x, y, u, { label: p })],
  crateOpen: ['an open crate with plain slots: aggregate', (s, x, y, u) => { crateAt(s, x, y, u); for (const k of [-0.45, 0.45]) R(s, x + k * u, y + u * 0.28, u * 0.55, u * 0.7, { fill: C.woodLight, single: true }); }],
  crateEmpty: ['a crate with nothing inside: empty class', (s, x, y, u) => { crateAt(s, x, y, u, { fill: C.woodLight }); s.text(x, y + u * 0.3, '∅', { size: u * 0.7 }); }],
  crateSeal: ['a crate closed with a wax seal: final', (s, x, y, u) => { crateAt(s, x, y, u); G.seal[1](s, x + u * 0.45, y + u * 0.4, u * 0.5); }],
  crateGhost: ['a crate drawn in dashes: not real yet', (s, x, y, u, p) => { crateAt(s, x, y, u, { dash: '4 3' }); if (p) s.text(x, y + u * 0.3, p, { size: u * 0.5 }); }],
  cratePoly: ['a crate with a switch inside: polymorphic', (s, x, y, u) => { crateAt(s, x, y, u); G.switch[1](s, x, y + u * 0.3, u * 0.5); }],
  crateFull: ['a finished crate with a tick: complete type', (s, x, y, u) => { crateAt(s, x, y, u); check(s, x + u * 0.5, y + u * 0.4, u * 0.5); }],
  union: ['a crate with one slot shared by several labels: union', (s, x, y, u) => { crateAt(s, x, y, u); R(s, x, y + u * 0.28, u * 1.1, u * 0.7, { fill: C.woodLight, single: true }); s.text(x - u * 0.15, y + u * 0.2, 'a', { size: u * 0.42 }); s.text(x + u * 0.15, y + u * 0.38, 'b', { size: u * 0.42 }); }],
  slot: ['one labelled slot of a crate: data member', (s, x, y, u, p) => { R(s, x, y, u * 1.5, u * 1.3, { fill: C.wood }); R(s, x, y + u * 0.12, u * 1.0, u * 0.75, { fill: C.woodLight, single: true }); tagAt(s, x, y - u * 0.75, u * 0.5, p ?? 'x'); }],
  bitslot: ['a narrow slot with a width mark: bit-field', (s, x, y, u) => { R(s, x, y, u * 1.5, u * 1.3, { fill: C.wood }); R(s, x, y + u * 0.1, u * 0.3, u * 0.8, { fill: C.woodLight, single: true }); s.text(x + u * 0.45, y + u * 0.1, ':3', { size: u * 0.42 }); }],
  slotAnon: ['a narrow slot with no label: unnamed bit-field', (s, x, y, u) => { R(s, x, y, u * 1.5, u * 1.3, { fill: C.wood }); R(s, x, y + u * 0.1, u * 0.3, u * 0.8, { dash: '3 3' }); }],
  slotInit: ['a slot that arrives pre-filled: default member initializer', (s, x, y, u) => { R(s, x, y, u * 1.5, u * 1.3, { fill: C.wood }); G.value[1](s, x, y + u * 0.08, u * 0.5, '1'); }],
  slotPencil: ['a slot with a pencil: mutable member', (s, x, y, u) => { R(s, x - u * 0.15, y + u * 0.1, u * 1.3, u * 1.2, { fill: C.wood }); R(s, x - u * 0.15, y + u * 0.2, u * 0.85, u * 0.7, { fill: C.woodLight, single: true }); G.pencil[1](s, x + u * 0.5, y - u * 0.45, u * 0.55); }],
  slots: ['the row of slots in a crate: non-static data members', (s, x, y, u) => { crateAt(s, x, y, u); for (const k of [-0.5, 0, 0.5]) R(s, x + k * u, y + u * 0.28, u * 0.38, u * 0.7, { fill: C.red, fillOpacity: 0.55, single: true }); }],
  sideDrawer: ['a drawer on the outside of the crate: static member', (s, x, y, u) => { crateAt(s, x - u * 0.3, y, u * 0.75); drawerAt(s, x + u * 0.6, y + u * 0.25, u * 0.42); }],
  crateAll: ['a crate with everything in it showing: all members', (s, x, y, u) => { crateAt(s, x, y, u); R(s, x - u * 0.5, y + u * 0.28, u * 0.4, u * 0.65, { fill: C.woodLight, single: true }); s.circle(x, y + u * 0.28, u * 0.2, { fill: C.machine, single: true }); tileAt(s, x + u * 0.5, y + u * 0.28, u * 0.24); }],
  pallet: ['the pallet a crate stands on: base class', (s, x, y, u) => { crateAt(s, x, y - u * 0.3, u * 0.7); R(s, x, y + u * 0.62, u * 1.7, u * 0.3, { fill: C.red, fillOpacity: 0.6 }); for (const k of [-0.6, 0, 0.6]) R(s, x + k * u, y + u * 0.86, u * 0.22, u * 0.18, { fill: C.wood, single: true }); }],
  palletV: ['one pallet shared by two crates: virtual base', (s, x, y, u) => { crateAt(s, x - u * 0.48, y - u * 0.3, u * 0.45); crateAt(s, x + u * 0.48, y - u * 0.3, u * 0.45); R(s, x, y + u * 0.55, u * 1.8, u * 0.3, { fill: C.red, fillOpacity: 0.6 }); }],
  joint: ['the bracket joining a crate to its pallet: base class relationship', (s, x, y, u) => { crateAt(s, x, y - u * 0.4, u * 0.6); R(s, x, y + u * 0.7, u * 1.5, u * 0.26, { fill: C.wood }); s.poly([[x + u * 0.75, y - u * 0.1], [x + u * 0.95, y - u * 0.1], [x + u * 0.95, y + u * 0.6], [x + u * 0.75, y + u * 0.6]], { fill: C.red }); }],
  subobj: ['pallet and slots together: all subobjects', (s, x, y, u) => { crateAt(s, x, y - u * 0.3, u * 0.7); for (const k of [-0.35, 0.35]) R(s, x + k * u, y - u * 0.1, u * 0.35, u * 0.45, { fill: C.red, fillOpacity: 0.55, single: true }); R(s, x, y + u * 0.62, u * 1.7, u * 0.3, { fill: C.red, fillOpacity: 0.6 }); }],
  slip: ['an order slip describing a slot: data member description', (s, x, y, u) => { s.poly([[x - u * 0.7, y - u * 0.9], [x + u * 0.7, y - u * 0.9], [x + u * 0.7, y + u * 0.9], [x - u * 0.7, y + u * 0.9]], { fill: C.paper }); for (const k of [-0.5, -0.2, 0.1]) s.line(x - u * 0.45, y + k * u, x + u * 0.45, y + k * u, { single: true, opacity: 0.6 }); R(s, x, y + u * 0.55, u * 0.6, u * 0.4, { dash: '3 2' }); }],
  // enums
  dial: ['a selector dial: enum', (s, x, y, u) => dialAt(s, x, y, u)],
  dialBox: ['a dial in its own housing: scoped enum', (s, x, y, u) => dialAt(s, x, y, u * 0.85, { box: true })],
  enumr: ['one position on the dial: enumerator', (s, x, y, u) => dialAt(s, x, y, u, { hi: 3 })],
  dialFull: ['a dial with every position known: enumerable', (s, x, y, u) => { dialAt(s, x - u * 0.15, y, u * 0.8); check(s, x + u * 0.6, y + u * 0.5, u * 0.45); }],
  // functions
  machine: ['a machine: function', (s, x, y, u, p) => machineAt(s, x, y, u, { label: p })],
  hopper: ['one input slot of a machine: function parameter', (s, x, y, u) => machineAt(s, x, y, u, { hi: 0 })],
  hopperThis: ['the input slot for the object itself: explicit object parameter', (s, x, y, u) => { machineAt(s, x, y, u, { hi: 0 }); s.text(x - u * 0.4, y - u * 0.98, 'this', { size: u * 0.34 }); }],
  hopperFull: ['an input slot with a tile already in it: default argument', (s, x, y, u) => { machineAt(s, x, y, u); tileAt(s, x - u * 0.4, y - u * 0.9, u * 0.26); }],
  hopperWide: ['a funnel that takes any number of things: C-style varargs', (s, x, y, u) => { machineAt(s, x, y, u, { hoppers: 0 }); s.poly([[x - u * 0.8, y - u * 0.95], [x + u * 0.6, y - u * 0.95], [x + u * 0.1, y - u * 0.45], [x - u * 0.3, y - u * 0.45]], { fill: C.metal }); s.text(x - u * 0.1, y - u * 0.74, '...', { size: u * 0.4 }); }],
  chute: ['what comes out of the machine: return type', (s, x, y, u) => { machineAt(s, x - u * 0.2, y, u * 0.8); tileAt(s, x + u * 0.75, y + u * 0.3, u * 0.3, '', C.red); }],
  machineX: ['a machine crossed out: deleted', (s, x, y, u) => { machineAt(s, x, y, u); cross(s, x, y, u); }],
  machineStar: ['a machine with a star: special member function', (s, x, y, u) => machineAt(s, x, y, u, { label: '★' })],
  machineOp: ['a machine named after an operator', (s, x, y, u, p) => machineAt(s, x, y, u, { label: p ?? '+' })],
  machineLit: ['a machine named after a literal suffix', (s, x, y, u) => machineAt(s, x, y, u, { label: '""_x' })],
  machineConv: ['a machine that turns the crate into another type: conversion function', (s, x, y, u) => { machineAt(s, x, y, u, { label: '→' }); tileAt(s, x + u * 0.85, y - u * 0.55, u * 0.26, '', C.tileB); }],
  machineHere: ['the machine you are standing in', (s, x, y, u) => { machineAt(s, x, y + u * 0.2, u * 0.85); G.here[1](s, x, y - u * 0.5, u * 0.5); }],
  hammer: ['a hammer: constructor', (s, x, y, u) => { s.line(x - u * 0.5, y + u * 0.8, x + u * 0.2, y - u * 0.3, { width: 2.6 }); s.poly([[x - u * 0.25, y - u * 0.65], [x + u * 0.55, y - u * 0.15], [x + u * 0.75, y - u * 0.5], [x - u * 0.05, y - u * 0.95]], { fill: C.metal }); }],
  bin: ['a bin: destructor', (s, x, y, u) => { s.poly([[x - u * 0.6, y - u * 0.4], [x + u * 0.6, y - u * 0.4], [x + u * 0.42, y + u * 0.85], [x - u * 0.42, y + u * 0.85]], { fill: C.metal }); s.line(x - u * 0.75, y - u * 0.55, x + u * 0.75, y - u * 0.55, { width: 2.4 }); s.line(x - u * 0.15, y - u * 0.75, x + u * 0.15, y - u * 0.75, { single: true }); }],
  assign: ['an arrow dropping into a drawer: assignment', (s, x, y, u) => { drawerAt(s, x, y + u * 0.35, u * 0.7); s.arrow(x, y - u * 0.95, x, y - u * 0.2, { width: 2.2 }); }],
  none: ['from nothing: default', (s, x, y, u) => { s.circle(x, y, u * 0.55, { dash: '4 3' }); }],
  twin: ['from a twin: copy', (s, x, y, u) => { tileAt(s, x - u * 0.22, y - u * 0.18, u * 0.6); tileAt(s, x + u * 0.22, y + u * 0.18, u * 0.6); }],
  moving: ['from a tile on the move: move', (s, x, y, u) => { tileAt(s, x + u * 0.25, y, u * 0.6); motion(s, x + u * 0.15, y, u * 0.7); }],
  switch: ['a track switch decided later: virtual', (s, x, y, u) => { s.line(x - u * 0.9, y + u * 0.3, x - u * 0.1, y + u * 0.3, { width: 2.2 }); s.line(x - u * 0.1, y + u * 0.3, x + u * 0.9, y - u * 0.5, { width: 2.2 }); s.line(x - u * 0.1, y + u * 0.3, x + u * 0.9, y + u * 0.6, { width: 2.2, dash: '4 3' }); s.circle(x - u * 0.1, y + u * 0.3, u * 0.14, { fill: C.red, single: true }); }],
  switchOpen: ['a switch whose track ends in nothing: pure virtual', (s, x, y, u) => { s.line(x - u * 0.9, y + u * 0.2, x - u * 0.1, y + u * 0.2, { width: 2.2 }); s.line(x - u * 0.1, y + u * 0.2, x + u * 0.5, y - u * 0.3, { width: 2.2 }); s.circle(x + u * 0.68, y - u * 0.45, u * 0.22, { dash: '3 2' }); s.text(x + u * 0.3, y + u * 0.6, '= 0', { size: u * 0.4 }); }],
  plate: ['a new plate screwed over the old one: override', (s, x, y, u) => { R(s, x - u * 0.15, y - u * 0.15, u * 1.4, u * 0.9, { fill: C.metal }); R(s, x + u * 0.15, y + u * 0.2, u * 1.4, u * 0.9, { fill: C.machine }); for (const [a, b] of [[-0.4, -0.1], [0.7, -0.1], [-0.4, 0.5], [0.7, 0.5]]) s.circle(x + a * u, y + b * u, u * 0.06, { fill: INK, single: true }); }],
  seal: ['a wax seal: final', (s, x, y, u) => { s.line(x - u * 0.2, y + u * 0.3, x - u * 0.45, y + u * 0.95, { width: 2.4, color: C.red }); s.line(x + u * 0.2, y + u * 0.3, x + u * 0.45, y + u * 0.95, { width: 2.4, color: C.red }); s.circle(x, y - u * 0.1, u * 0.55, { fill: C.red }); }],
  gearStd: ['the factory setting: defaulted', (s, x, y, u) => { s.circle(x, y, u * 0.6, { fill: C.metal }); for (let i = 0; i < 8; i++) { const a = i * 0.785; s.line(x + Math.cos(a) * u * 0.6, y + Math.sin(a) * u * 0.6, x + Math.cos(a) * u * 0.88, y + Math.sin(a) * u * 0.88, { width: 2.6, single: true }); } s.text(x, y, 'std', { size: u * 0.36 }); }],
  pencil: ['a pencil: written by hand', (s, x, y, u) => { s.poly([[x - u * 0.75, y + u * 0.75], [x - u * 0.55, y + u * 0.25], [x + u * 0.45, y - u * 0.75], [x + u * 0.75, y - u * 0.45], [x - u * 0.25, y + u * 0.55]], { fill: C.gold }); s.line(x - u * 0.55, y + u * 0.25, x - u * 0.25, y + u * 0.55, { single: true }); }],
  pencilDecl: ['a pencil outline: declared by hand', (s, x, y, u) => { s.poly([[x - u * 0.75, y + u * 0.75], [x - u * 0.55, y + u * 0.25], [x + u * 0.45, y - u * 0.75], [x + u * 0.75, y - u * 0.45], [x - u * 0.25, y + u * 0.55]], { dash: '4 3' }); }],
  button: ['a button you must press yourself: explicit', (s, x, y, u) => { R(s, x, y + u * 0.45, u * 1.5, u * 0.5, { fill: C.metal }); s.arc(x, y + u * 0.2, u * 0.5, Math.PI, 2 * Math.PI, { fill: C.red }); s.arrow(x, y - u * 0.95, x, y - u * 0.4, { width: 2 }); }],
  noSpark: ['a spark crossed out: cannot throw', (s, x, y, u) => { spark(s, x, y, u * 0.8); s.line(x - u * 0.8, y + u * 0.7, x + u * 0.8, y - u * 0.7, { color: C.red, width: 2.8 }); }],
  feather: ['a feather: trivial, no work needed', (s, x, y, u) => { s.curve([[x - u * 0.7, y + u * 0.8], [x - u * 0.1, y + u * 0.1], [x + u * 0.7, y - u * 0.8]], { width: 2 }); s.curve([[x - u * 0.3, y + u * 0.35], [x - u * 0.45, y - u * 0.35], [x + u * 0.15, y - u * 0.8], [x + u * 0.7, y - u * 0.8], [x + u * 0.6, y - u * 0.1], [x + u * 0.05, y + u * 0.35]], { closed: true, fill: C.blue }); }],
  play: ['a play button: can be called', (s, x, y, u) => { s.poly([[x - u * 0.45, y - u * 0.6], [x + u * 0.6, y], [x - u * 0.45, y + u * 0.6]], { fill: C.green }); }],
  lref_q: ['works on a tile that stays: & qualified', (s, x, y, u) => { machineAt(s, x - u * 0.1, y + u * 0.1, u * 0.8); tagAt(s, x + u * 0.5, y - u * 0.7, u * 0.5, '&', C.sticker); }],
  rref_q: ['works on a tile that is leaving: && qualified', (s, x, y, u) => { machineAt(s, x - u * 0.1, y + u * 0.1, u * 0.8); tagAt(s, x + u * 0.45, y - u * 0.7, u * 0.55, '&&', C.sticker); }],
  // variables, objects, values
  drawer: ['a named drawer: variable', (s, x, y, u, p) => drawerAt(s, x, y, u, { label: p ?? 'x' })],
  drawerObj: ['a drawer holding a value: object', (s, x, y, u) => { drawerAt(s, x, y + u * 0.1, u); G.value[1](s, x, y - u * 0.35, u * 0.42, '7'); }],
  value: ['a tile with a number written on it: value', (s, x, y, u, p) => { R(s, x, y, u * 1.5, u * 1.5, { fill: C.value, color: '#1d7f6d', width: 2.4 }); s.text(x, y + u * 0.04, p ?? '42', { size: fit(u, p ?? '42', 0.75), weight: 700 }); }],
  binding: ['name tags tied to the parts of a tray: structured binding', (s, x, y, u) => { G.tray[1](s, x, y + u * 0.45, u * 0.9); for (const k of [-0.55, 0.55]) { s.line(x + k * u, y + u * 0.1, x + k * u * 1.1, y - u * 0.35, { single: true }); tagAt(s, x + k * u * 1.05, y - u * 0.55, u * 0.42, k < 0 ? 'a' : 'b'); } }],
  bolt: ['bolted to the floor for the whole program: static storage', (s, x, y, u) => { drawerAt(s, x, y - u * 0.15, u * 0.7); s.line(x - u * 0.95, y + u * 0.7, x + u * 0.95, y + u * 0.7, { width: 2.4 }); for (const k of [-0.5, 0.5]) { s.line(x + k * u, y + u * 0.35, x + k * u, y + u * 0.7, { width: 2.6, single: true }); s.circle(x + k * u, y + u * 0.35, u * 0.1, { fill: INK, single: true }); } }],
  spool: ['a spool of thread: one per thread', (s, x, y, u) => { R(s, x, y, u * 0.9, u * 1.0, { fill: C.sticker }); R(s, x, y - u * 0.62, u * 1.3, u * 0.22, { fill: C.wood }); R(s, x, y + u * 0.62, u * 1.3, u * 0.22, { fill: C.wood }); for (const k of [-0.25, 0, 0.25]) s.line(x - u * 0.45, y + k * u, x + u * 0.45, y + k * u + u * 0.12, { single: true, opacity: 0.6 }); }],
  hourglass: ['an hourglass: comes and goes with its scope', (s, x, y, u) => { s.poly([[x - u * 0.55, y - u * 0.8], [x + u * 0.55, y - u * 0.8], [x, y]], { fill: C.blue }); s.poly([[x - u * 0.55, y + u * 0.8], [x + u * 0.55, y + u * 0.8], [x, y]], { fill: C.gold }); }],
  // names, text, places
  nametag: ['a name tag: identifier', (s, x, y, u, p) => tagAt(s, x, y, u, p ?? 'abc')],
  megaphone: ['a megaphone: a readable description', (s, x, y, u) => { s.poly([[x - u * 0.7, y - u * 0.2], [x + u * 0.3, y - u * 0.7], [x + u * 0.3, y + u * 0.7], [x - u * 0.7, y + u * 0.2]], { fill: C.sticker }); s.arc(x + u * 0.35, y, u * 0.3, -0.9, 0.9, { single: true }); s.arc(x + u * 0.35, y, u * 0.55, -0.9, 0.9, { single: true }); }],
  mappin: ['a map pin: where it was written', (s, x, y, u) => { s.curve([[x, y + u * 0.9], [x - u * 0.5, y], [x - u * 0.45, y - u * 0.55], [x, y - u * 0.85], [x + u * 0.45, y - u * 0.55], [x + u * 0.5, y]], { closed: true, fill: C.red }); s.circle(x, y - u * 0.35, u * 0.17, { fill: C.paper, single: true }); }],
  here: ['a you-are-here pin', (s, x, y, u) => G.mappin[1](s, x, y, u)],
  note: ['a sticky note: annotation', (s, x, y, u, p) => { s.poly([[x - u * 0.7, y - u * 0.7], [x + u * 0.7, y - u * 0.7], [x + u * 0.7, y + u * 0.35], [x + u * 0.35, y + u * 0.7], [x - u * 0.7, y + u * 0.7]], { fill: C.note }); s.line(x + u * 0.7, y + u * 0.35, x + u * 0.35, y + u * 0.35, { single: true }); s.line(x + u * 0.35, y + u * 0.35, x + u * 0.35, y + u * 0.7, { single: true }); s.circle(x, y - u * 0.72, u * 0.12, { fill: C.red, single: true }); if (p) s.text(x, y, p, { size: fit(u, p, 0.42) }); }],
  noteT: ['sticky notes of one type only', (s, x, y, u) => { G.note[1](s, x - u * 0.15, y, u * 0.85); tileAt(s, x + u * 0.5, y + u * 0.5, u * 0.36); }],
  sticker: ['a sticker with another name on a tile: type alias', (s, x, y, u, p) => { tileAt(s, x, y, u, ''); s.poly([[x - u * 0.95, y - u * 0.05], [x + u * 0.9, y - u * 0.4], [x + u * 0.95, y + u * 0.1], [x - u * 0.9, y + u * 0.45]], { fill: C.sticker }); s.text(x, y + u * 0.02, p ?? 'alias', { size: u * 0.36, rot: -10 }); }],
  peel: ['a sticker being peeled off: remove the alias', (s, x, y, u) => { tileAt(s, x - u * 0.1, y + u * 0.1, u * 0.8); s.poly([[x - u * 0.2, y - u * 0.9], [x + u * 0.95, y - u * 0.75], [x + u * 0.85, y - u * 0.3], [x + u * 0.1, y - u * 0.2]], { fill: C.sticker }); s.arrow(x + u * 0.5, y - u * 0.1, x + u * 0.85, y + u * 0.5, { single: true }); }],
  room: ['a cabinet with a sign: namespace', (s, x, y, u, p) => { R(s, x, y + u * 0.2, u * 1.7, u * 1.4, { fill: C.room }); s.line(x - u * 0.85, y + u * 0.15, x + u * 0.85, y + u * 0.15, { single: true }); s.line(x, y - u * 0.5, x, y + u * 0.9, { single: true }); R(s, x, y - u * 0.72, u * 1.2, u * 0.5, { fill: C.paper, single: true }); s.text(x, y - u * 0.71, p ?? 'ns', { size: Math.min(u * 0.42, (u * 1.9) / (p ?? 'ns').length) }); }],
  roomSign: ['a second sign on the same cabinet: namespace alias', (s, x, y, u) => { G.room[1](s, x - u * 0.1, y, u * 0.9); R(s, x + u * 0.5, y + u * 0.45, u * 0.8, u * 0.36, { fill: C.sticker, single: true }); s.text(x + u * 0.5, y + u * 0.46, 'aka', { size: u * 0.26 }); }],
  roomHere: ['the cabinet you are standing in', (s, x, y, u) => { G.room[1](s, x, y + u * 0.15, u * 0.85); G.here[1](s, x + u * 0.55, y - u * 0.4, u * 0.45); }],
  crateHere: ['the crate you are standing in', (s, x, y, u) => { crateAt(s, x, y + u * 0.2, u * 0.85); G.here[1](s, x, y - u * 0.55, u * 0.45); }],
  inside: ['one thing inside another: is a member of', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 1.6, { dash: '5 3' }); tileAt(s, x, y + u * 0.1, u * 0.5, '', C.red); }],
  inCrate: ['inside a crate: class member', (s, x, y, u) => { crateAt(s, x, y, u); tileAt(s, x, y + u * 0.3, u * 0.38, '', C.red); }],
  inRoom: ['inside a cabinet: namespace member', (s, x, y, u) => { G.room[1](s, x, y, u, ''); tileAt(s, x - u * 0.42, y + u * 0.55, u * 0.3, '', C.red); }],
  up: ['one level up: the thing that contains it', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 1.7, { fill: C.red, fillOpacity: 0.3 }); tileAt(s, x, y + u * 0.25, u * 0.42); s.arrow(x, y - u * 0.05, x, y - u * 0.75, { width: 2.2 }); }],
  // templates and concepts
  stencil: ['a stencil with holes to fill: template', (s, x, y, u) => stencilAt(s, x, y, u, (s2, a, b, v) => R(s2, a, b, v * 1.5, v * 1.5, { dash: '3 2' }))],
  stencilCrate: ['a stencil that cuts crates: class template', (s, x, y, u) => stencilAt(s, x, y, u, (s2, a, b, v) => crateAt(s2, a, b, v, { dash: '3 2' }))],
  stencilMachine: ['a stencil that cuts machines: function template', (s, x, y, u) => stencilAt(s, x, y, u, (s2, a, b, v) => machineAt(s2, a, b, v, { dash: '3 2' }))],
  stencilDrawer: ['a stencil that cuts drawers: variable template', (s, x, y, u) => stencilAt(s, x, y, u, (s2, a, b, v) => drawerAt(s2, a, b, v, { dash: '3 2' }))],
  stencilSticker: ['a stencil that cuts stickers: alias template', (s, x, y, u) => stencilAt(s, x, y, u, (s2, a, b, v) => s2.poly([[a - v, b - v * 0.1], [a + v, b - v * 0.45], [a + v, b + v * 0.15], [a - v, b + v * 0.5]], { dash: '3 2' }))],
  stencilOp: ['a stencil that cuts operator machines', (s, x, y, u, p) => stencilAt(s, x, y, u, (s2, a, b, v) => { machineAt(s2, a, b, v, { dash: '3 2' }); s2.text(a - v * 0.1, b + v * 0.15, p ?? '+', { size: v * 0.6 }); })],
  stencilHammer: ['a stencil that cuts constructors', (s, x, y, u) => stencilAt(s, x, y, u, (s2, a, b, v) => G.hammer[1](s2, a, b, v))],
  filled: ['a stencil with its holes filled in: has template arguments', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 1.6, { fill: C.stencil, fillOpacity: 0.75 }); tileAt(s, x - u * 0.4, y, u * 0.4); tileAt(s, x + u * 0.4, y, u * 0.4, '', C.tileB); }],
  holes: ['the pieces that filled the holes: template arguments', (s, x, y, u) => { tileAt(s, x - u * 0.45, y - u * 0.2, u * 0.5); tileAt(s, x + u * 0.4, y + u * 0.25, u * 0.5, '', C.tileB); }],
  gauge: ['a go/no-go gauge: concept', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 1.4, { fill: C.metal }); R(s, x - u * 0.25, y, u * 0.7, u * 0.7, { fill: C.paper, single: true }); check(s, x + u * 0.55, y, u * 0.35); }],
  // access
  lockOpen: ['an open lock: public', (s, x, y, u) => lockAt(s, x, y, u, 'open')],
  lockHalf: ['a latch: protected', (s, x, y, u) => lockAt(s, x, y, u, 'half')],
  lock: ['a padlock: private', (s, x, y, u) => lockAt(s, x, y, u, 'shut')],
  key: ['your own key: access from where you stand', (s, x, y, u) => keyAt(s, x, y, u)],
  keyMaster: ['a master key: no access checks', (s, x, y, u) => keyAt(s, x, y, u, { star: true })],
  keyNone: ['no key: a stranger with public access only', (s, x, y, u) => keyAt(s, x, y, u, { cross: true })],
  keyVia: ['a key that works through a particular crate', (s, x, y, u) => keyAt(s, x, y + u * 0.2, u, { tag: true })],
  lockSlots: ['locked slots', (s, x, y, u) => { G.slots[1](s, x - u * 0.1, y - u * 0.1, u * 0.8); lockAt(s, x + u * 0.5, y + u * 0.45, u * 0.45, 'shut'); }],
  lockPallet: ['a locked pallet', (s, x, y, u) => { G.pallet[1](s, x - u * 0.1, y - u * 0.1, u * 0.8); lockAt(s, x + u * 0.55, y + u * 0.4, u * 0.45, 'shut'); }],
  lockSub: ['locked pallet or slots', (s, x, y, u) => { G.subobj[1](s, x - u * 0.1, y - u * 0.1, u * 0.8); lockAt(s, x + u * 0.55, y + u * 0.4, u * 0.45, 'shut'); }],
  lockKey: ['does this key open this lock?', (s, x, y, u) => { lockAt(s, x - u * 0.4, y, u * 0.6, 'shut'); keyAt(s, x + u * 0.45, y + u * 0.1, u * 0.5); }],
  // linkage
  link: ['a chain link: has linkage', (s, x, y, u) => linkAt(s, x, y, u)],
  linkIn: ['a chain that stays inside one cabinet: internal linkage', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 1.5, { fill: C.room }); linkAt(s, x, y, u * 0.6); }],
  linkMod: ['a chain that stays inside one module', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 1.5, { dash: '5 3' }); linkAt(s, x, y + u * 0.15, u * 0.6); s.text(x, y - u * 0.45, 'module', { size: u * 0.3 }); }],
  linkOut: ['a chain that passes through the wall: external linkage', (s, x, y, u) => { s.line(x, y - u * 0.9, x, y + u * 0.9, { width: 3 }); linkAt(s, x, y, u * 0.85); }],
  linkC: ['a chain marked C: C language linkage', (s, x, y, u) => { linkAt(s, x, y + u * 0.3, u * 0.8); s.text(x, y - u * 0.4, 'C', { size: u * 0.7, weight: 700 }); }],
  // relations between two things
  to: ['leads to', (s, x, y, u) => s.arrow(x - u * 0.7, y, x + u * 0.7, y, { width: 2.2, head: u * 0.5 })],
  eq: ['is the same as', (s, x, y, u) => { s.line(x - u * 0.6, y - u * 0.25, x + u * 0.6, y - u * 0.25, { width: 2.4 }); s.line(x - u * 0.6, y + u * 0.25, x + u * 0.6, y + u * 0.25, { width: 2.4 }); }],
  swap: ['swap places', (s, x, y, u) => { s.arrow(x - u * 0.7, y - u * 0.3, x + u * 0.7, y - u * 0.3, { width: 2, head: u * 0.4 }); s.arrow(x + u * 0.7, y + u * 0.3, x - u * 0.7, y + u * 0.3, { width: 2, head: u * 0.4 }); }],
  morph: ['one tile reshaped into another: conversion', (s, x, y, u) => { tileAt(s, x - u * 0.5, y, u * 0.45); s.arrow(x - u * 0.1, y, x + u * 0.25, y, { single: true, head: u * 0.25 }); R(s, x + u * 0.62, y, u * 0.6, u * 0.6, { fill: C.tileB }); }],
  grid: ['the same floor plan: layout', (s, x, y, u) => { R(s, x, y, u * 1.6, u * 1.6, { fill: C.blue }); for (const k of [-0.27, 0.27]) { s.line(x + k * u, y - u * 0.8, x + k * u, y + u * 0.8, { single: true }); s.line(x - u * 0.8, y + k * u, x + u * 0.8, y + k * u, { single: true }); } }],
  sameSpot: ['pallet and crate start at the same spot', (s, x, y, u) => { G.pallet[1](s, x + u * 0.1, y, u * 0.8); s.arrow(x - u * 0.95, y - u * 0.85, x - u * 0.5, y - u * 0.55, { width: 2 }); s.arrow(x - u * 0.95, y + u * 0.9, x - u * 0.6, y + u * 0.6, { width: 2 }); }],
  scale: ['a balance: which sorts first', (s, x, y, u) => { s.line(x, y - u * 0.7, x, y + u * 0.8, { width: 2.2 }); s.line(x - u * 0.8, y - u * 0.5, x + u * 0.8, y - u * 0.7, { width: 2.2 }); s.arc(x - u * 0.8, y - u * 0.15, u * 0.35, 0, Math.PI, { single: true }); s.arc(x + u * 0.8, y - u * 0.35, u * 0.35, 0, Math.PI, { single: true }); s.line(x - u * 0.4, y + u * 0.8, x + u * 0.4, y + u * 0.8, { width: 2.4 }); }],
  funnel: ['several tiles poured into one', (s, x, y, u) => { tileAt(s, x - u * 0.5, y - u * 0.6, u * 0.32); tileAt(s, x + u * 0.5, y - u * 0.6, u * 0.32, '', C.tileB); s.poly([[x - u * 0.8, y - u * 0.2], [x + u * 0.8, y - u * 0.2], [x + u * 0.2, y + u * 0.4], [x + u * 0.2, y + u * 0.9], [x - u * 0.2, y + u * 0.9], [x - u * 0.2, y + u * 0.4]], { fill: C.metal }); }],
  // measuring
  ruler: ['a ruler from the crate edge to the slot: offset', (s, x, y, u) => { R(s, x, y + u * 0.45, u * 1.8, u * 0.45, { fill: C.gold }); for (let i = -3; i <= 3; i++) s.line(x + i * u * 0.24, y + u * 0.23, x + i * u * 0.24, y + u * 0.43, { single: true }); R(s, x + u * 0.4, y - u * 0.35, u * 0.5, u * 0.6, { fill: C.woodLight }); s.arrow(x - u * 0.85, y - u * 0.35, x + u * 0.1, y - u * 0.35, { single: true, head: u * 0.25 }); }],
  caliper: ['a caliper: size in bytes', (s, x, y, u) => { tileAt(s, x, y + u * 0.25, u * 0.6); s.line(x - u * 0.8, y - u * 0.7, x + u * 0.8, y - u * 0.7, { width: 2.4 }); s.line(x - u * 0.62, y - u * 0.7, x - u * 0.62, y + u * 0.6, { width: 2.4 }); s.line(x + u * 0.62, y - u * 0.7, x + u * 0.62, y + u * 0.6, { width: 2.4 }); }],
  level: ['a tile snapped to grid lines: alignment', (s, x, y, u) => { for (const k of [-0.75, -0.25, 0.25, 0.75]) s.line(x + k * u, y - u * 0.9, x + k * u, y + u * 0.9, { dash: '3 3' }); R(s, x, y, u * 1.0, u * 0.8, { fill: C.tile }); }],
  bits: ['a ruler counting bits', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 0.6, { fill: C.gold }); for (let i = -3; i <= 3; i++) s.line(x + i * u * 0.24, y - u * 0.3, x + i * u * 0.24, y, { single: true }); s.text(x, y - u * 0.62, '0 1 1 0', { size: u * 0.34, mono: true }); }],
  depth: ['trays stacked in trays: number of array dimensions', (s, x, y, u) => { for (const k of [-0.45, 0, 0.45]) R(s, x + k * u * 0.25, y + k * u, u * 1.4, u * 0.38, { fill: C.tile }); }],
  length: ['counting along a tray: array length', (s, x, y, u) => { G.tray[1](s, x, y + u * 0.3, u * 0.9); s.arrow(x - u * 0.85, y - u * 0.4, x + u * 0.85, y - u * 0.4, { single: true, head: u * 0.25 }); s.text(x, y - u * 0.72, '1 2 3', { size: u * 0.32 }); }],
  // containers of mixed things
  tupleTray: ['a tray of different tiles: tuple-like', (s, x, y, u) => { R(s, x, y, u * 1.9, u * 0.8, { fill: C.woodLight }); tileAt(s, x - u * 0.62, y, u * 0.34); tileAt(s, x, y, u * 0.34, '', C.tileB); tileAt(s, x + u * 0.62, y, u * 0.34, '', C.sticker); }],
  tuplePick: ['picking one place in a mixed tray', (s, x, y, u) => { G.tupleTray[1](s, x, y + u * 0.3, u); s.arrow(x, y - u * 0.9, x, y - u * 0.25, { width: 2.2, color: C.red }); }],
  oneOf: ['a box that holds one of several tiles: variant', (s, x, y, u) => { R(s, x, y, u * 1.3, u * 1.3, { fill: C.woodLight }); tileAt(s, x, y, u * 0.45); s.arc(x, y, u * 0.9, -2.4, -0.7, { single: true }); s.arc(x, y, u * 0.9, 0.7, 2.4, { single: true }); }],
  oneOfPick: ['picking one alternative of a variant', (s, x, y, u) => { G.oneOf[1](s, x, y + u * 0.15, u * 0.85); s.arrow(x + u * 0.9, y - u * 0.9, x + u * 0.3, y - u * 0.15, { width: 2.2, color: C.red }); }],
  wrapped: ['a ribbon wrapped in paper: reference_wrapper', (s, x, y, u) => { R(s, x, y, u * 1.6, u * 1.3, { fill: C.paper, dash: '5 3' }); tagAt(s, x, y, u * 0.6, '&', C.sticker); }],
  crumble: ['a tile sanded down to its plain form: decay', (s, x, y, u) => { tileAt(s, x - u * 0.15, y, u * 0.75); for (const [a, b] of [[0.7, -0.6], [0.85, -0.2], [0.75, 0.3], [0.9, 0.65]]) s.circle(x + a * u, y + b * u, u * 0.07, { fill: INK, single: true }); }],
  under: ['the tile underneath the dial: underlying type', (s, x, y, u) => { tileAt(s, x, y + u * 0.35, u * 0.7, '', C.red); dialAt(s, x, y - u * 0.3, u * 0.5); }],
  // making and fixing things
  wand: ['the bubble wand: makes a bubble', (s, x, y, u) => { s.circle(x + u * 0.2, y - u * 0.35, u * 0.45, { width: 2.2 }); s.line(x - u * 0.1, y - u * 0.02, x - u * 0.7, y + u * 0.85, { width: 2.6 }); }],
  press: ['a press that builds a crate from slips', (s, x, y, u) => { R(s, x, y - u * 0.7, u * 1.6, u * 0.3, { fill: C.metal }); s.line(x, y - u * 0.55, x, y - u * 0.15, { width: 3 }); G.slip[1](s, x, y + u * 0.05, u * 0.32); crateAt(s, x, y + u * 0.6, u * 0.45); }],
  plaque: ['a brass plaque that may leave the workshop: static storage', (s, x, y, u, p) => { R(s, x, y, u * 1.8, u * 1.1, { fill: C.brass }); for (const [a, b] of [[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.4], [0.75, 0.4]]) s.circle(x + a * u, y + b * u, u * 0.06, { fill: INK, single: true }); if (p) s.text(x, y, p, { size: fit(u, p, 0.5) }); }],
  // A plaque shows what was put on it: the same thing as on the left of the arrow, in small.
  // Such a plaque is a little larger than a blank one, so that its rivets stay clear of what it shows.
  plaqueText: ['the text engraved on a brass plaque: it may leave the workshop', (s, x, y, u) => { G.plaque[1](s, x, y, u * 1.16); s.text(x, y, '"ab"', { size: u * 0.62, mono: true }); }],
  plaqueTray: ['the tray, engraved on a brass plaque: it may leave the workshop', (s, x, y, u) => { G.plaque[1](s, x, y, u * 1.16); G.tray[1](s, x, y, u * 0.6); }],
  plaqueObj: ['the value, engraved on a brass plaque: it may leave the workshop', (s, x, y, u) => { G.plaque[1](s, x, y, u * 1.16); G.value[1](s, x, y, u * 0.5, '7'); }],
  plaqueNames: ['their names, engraved on a brass plaque: a table for run time', (s, x, y, u) => { G.plaque[1](s, x, y, u * 1.16); s.text(x, y - u * 0.3, '"x"', { size: u * 0.52, mono: true }); s.text(x, y + u * 0.3, '"y"', { size: u * 0.52, mono: true }); }],
  pop: ['a pin that takes the value out of the bubble', (s, x, y, u) => { s.circle(x - u * 0.2, y + u * 0.1, u * 0.6, { fill: C.bubble, fillOpacity: 0.5 }); G.value[1](s, x - u * 0.2, y + u * 0.1, u * 0.3, '7'); s.line(x + u * 0.9, y - u * 0.9, x + u * 0.3, y - u * 0.3, { width: 2.2 }); }],
  fits: ['do these pieces fit the stencil?', (s, x, y, u) => { G.stencil[1](s, x - u * 0.1, y - u * 0.1, u * 0.8); tileAt(s, x + u * 0.5, y + u * 0.5, u * 0.36); }],
  cut: ['pieces pressed through the stencil', (s, x, y, u) => { G.stencil[1](s, x, y - u * 0.3, u * 0.7); s.arrow(x, y + u * 0.2, x, y + u * 0.85, { width: 2.2 }); }],
  redTag: ['a red tag: the tool refused', (s, x, y, u) => { tagAt(s, x, y, u, '!', C.red); }],
  quote: ['text in quotes: string literal', (s, x, y, u) => { s.text(x, y, '"ab"', { size: u * 0.62, mono: true }); }],
  opToken: ['an operator stamp', (s, x, y, u, p) => { s.circle(x, y, u * 0.7, { fill: C.gold }); s.text(x, y, p ?? '+', { size: u * 0.8, weight: 700 }); }],
  fund: ['a plain factory-made tile: fundamental type', (s, x, y, u) => { tileAt(s, x, y, u, ''); s.text(x, y, '◆', { size: u * 0.6 }); }],
  compound: ['a tile built from other pieces: compound type', (s, x, y, u) => { tileAt(s, x - u * 0.3, y + u * 0.25, u * 0.55); tileAt(s, x + u * 0.3, y - u * 0.25, u * 0.55, '', C.tileB); }],
  objType: ['a tile that can fill a drawer: object type', (s, x, y, u) => { drawerAt(s, x, y + u * 0.2, u * 0.85); tileAt(s, x, y - u * 0.3, u * 0.4); }],
  scalar: ['a single plain tile: scalar', (s, x, y, u) => { tileAt(s, x, y, u * 0.8, '1'); }],
  number: ['a tile with digits: arithmetic', (s, x, y, u, p) => tileAt(s, x, y, u, p ?? '123')],
  lifetime: ['a tile that starts living without a hammer: implicit lifetime', (s, x, y, u) => { tileAt(s, x, y + u * 0.2, u * 0.7); s.text(x, y - u * 0.68, '✦', { size: u * 0.55 }); }],
  bitsExact: ['every bit of the tile counts: unique object representation', (s, x, y, u) => { tileAt(s, x, y, u, ''); s.text(x, y, '0110', { size: u * 0.4, mono: true }); }],
  structural: ['a tile fit for a stencil hole: structural type', (s, x, y, u) => { R(s, x, y, u * 1.8, u * 1.6, { fill: C.stencil, fillOpacity: 0.75 }); G.value[1](s, x, y, u * 0.5, '7'); }],
  plain: ['a simple floor plan: standard layout', (s, x, y, u) => { G.grid[1](s, x, y, u * 0.9); }],
  tempRef: ['a ribbon tied to a tile that is about to vanish', (s, x, y, u) => { R(s, x - u * 0.25, y + u * 0.2, u * 1.0, u * 1.0, { dash: '4 3' }); tagAt(s, x + u * 0.4, y - u * 0.6, u * 0.5, '&', C.sticker); s.line(x + u * 0.1, y - u * 0.3, x + u * 0.25, y - u * 0.5, { single: true }); }],
  // fundamental tiles
  int: ['a tile with counting pips: integer (more pips = wider)', (s, x, y, u, p) => { tileAt(s, x, y, u, ''); const n = Number(p ?? 3); const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }[n]; for (const [a, b] of spots) s.circle(x + a * u * 0.38, y + b * u * 0.38, u * 0.11, { fill: INK, single: true }); }],
  uint: ['a tile with hollow pips: unsigned integer', (s, x, y, u, p) => { tileAt(s, x, y, u, ''); const n = Number(p ?? 3); const spots = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }[n]; for (const [a, b] of spots) s.circle(x + a * u * 0.38, y + b * u * 0.38, u * 0.13, { fill: C.paper, single: true }); }],
  float: ['a tile with waves: floating point (more waves = more precision)', (s, x, y, u, p) => { tileAt(s, x, y, u, ''); const n = Number(p ?? 1); for (let i = 0; i < n; i++) { const yy = y + (i - (n - 1) / 2) * u * 0.38; s.curve([[x - u * 0.5, yy], [x - u * 0.25, yy - u * 0.16], [x, yy], [x + u * 0.25, yy + u * 0.16], [x + u * 0.5, yy]], { width: 2, single: true }); } }],
  bool: ['a half dark, half light tile: bool', (s, x, y, u) => { tileAt(s, x, y, u, ''); s.poly([[x - u * 0.75, y - u * 0.75], [x + u * 0.75, y - u * 0.75], [x - u * 0.75, y + u * 0.75]], { fill: INK, fillOpacity: 0.75, stroke: false }); s.line(x + u * 0.75, y - u * 0.75, x - u * 0.75, y + u * 0.75, { single: true }); }],
  char: ['a tile with a letter: character', (s, x, y, u, p) => { tileAt(s, x, y, u, ''); const [a, b] = (p ?? 'a').split('|'); s.text(x - (b ? u * 0.12 : 0), y, a, { size: u * 0.8, weight: 700 }); if (b) s.text(x + u * 0.42, y + u * 0.42, b, { size: u * 0.34 }); }],
  signed: ['a tile with filled pips: signed', (s, x, y, u) => { G.int[1](s, x, y, u, '3'); s.text(x + u * 0.48, y - u * 0.45, '±', { size: u * 0.5, weight: 700 }); }],
  unsigned: ['a tile with hollow pips: unsigned', (s, x, y, u) => G.uint[1](s, x, y, u, '3')],
  // bare marks
  nail: ['a nail: const', (s, x, y, u) => { s.line(x, y - u * 0.7, x, y + u * 0.9, { width: 2.8 }); s.line(x - u * 0.45, y - u * 0.7, x + u * 0.45, y - u * 0.7, { width: 3.4 }); s.line(x - u * 0.7, y + u * 0.9, x + u * 0.7, y + u * 0.9, { single: true, opacity: 0.6 }); }],
  vapour: ['steam: volatile', (s, x, y, u) => { for (const k of [-0.5, 0, 0.5]) s.curve([[x + k * u, y + u * 0.8], [x + k * u + u * 0.22, y + u * 0.35], [x + k * u - u * 0.22, y - u * 0.25], [x + k * u, y - u * 0.8]], { width: 2 }); }],
  // what can be done with a tile
  build: ['a hammer striking a tile: construct', (s, x, y, u) => { tileAt(s, x - u * 0.25, y + u * 0.35, u * 0.6); G.hammer[1](s, x + u * 0.35, y - u * 0.25, u * 0.65); }],
  store: ['a tile dropping into a drawer: assign', (s, x, y, u) => { drawerAt(s, x, y + u * 0.45, u * 0.65); tileAt(s, x, y - u * 0.6, u * 0.3); s.arrow(x, y - u * 0.3, x, y + u * 0.1, { single: true, head: u * 0.22 }); }],
  scrap: ['a tile dropping into the bin: destroy', (s, x, y, u) => { G.bin[1](s, x, y + u * 0.35, u * 0.65); tileAt(s, x, y - u * 0.7, u * 0.28); }],
  // more entities
  closure: ['a machine wrapped in paper with no name plate: closure type', (s, x, y, u) => { machineAt(s, x, y, u * 0.8); R(s, x, y, u * 1.9, u * 1.9, { dash: '5 3' }); s.text(x + u * 0.62, y - u * 0.7, '[ ]', { size: u * 0.36 }); }],
  memberFn: ['a machine mounted in a crate: member function', (s, x, y, u) => { crateAt(s, x, y, u); machineAt(s, x, y + u * 0.3, u * 0.42); }],
  workshop: ['the whole workshop: the global namespace', (s, x, y, u) => { s.poly([[x - u * 0.9, y - u * 0.2], [x, y - u * 0.9], [x + u * 0.9, y - u * 0.2], [x + u * 0.9, y + u * 0.85], [x - u * 0.9, y + u * 0.85]], { fill: C.room }); R(s, x, y + u * 0.5, u * 0.5, u * 0.7, { fill: C.wood, single: true }); s.text(x, y - u * 0.25, '::', { size: u * 0.5, weight: 700 }); }],
  nothing: ['nothing at all', () => {}],
  door: ['the workshop door to the running program', (s, x, y, u) => { R(s, x, y, u * 1.2, u * 1.8, { fill: C.wood }); s.circle(x + u * 0.35, y + u * 0.1, u * 0.09, { fill: INK, single: true }); s.text(x, y - u * 0.5, 'run', { size: u * 0.34 }); }],
  // operator scenes
  eyebrows: ['two raised eyebrows: the ^^ operator, the face of the figure', (s, x, y, u) => drawEyebrows(s, x, y, u)],
  figure: ['the figure raising its eyebrows and its bubble wand', (s, x, y, u) => { drawFigure(s, x - u * 0.15, y + u * 1.25, u * 2.1, { brows: 'up', prop: 'wand', mouth: 'o', armR: [21, -54], shadow: false }); }],
  lampOn: ['a green lamp: true', (s, x, y, u) => { s.circle(x, y - u * 0.15, u * 0.62, { fill: C.green }); R(s, x, y + u * 0.62, u * 0.6, u * 0.36, { fill: C.metal }); for (const a of [-2.4, -1.57, -0.74]) s.line(x + Math.cos(a) * u * 0.8, y - u * 0.15 + Math.sin(a) * u * 0.8, x + Math.cos(a) * u * 1.05, y - u * 0.15 + Math.sin(a) * u * 1.05, { single: true }); check(s, x, y - u * 0.15, u * 0.4, INK); }],
  lampOff: ['a red lamp: false', (s, x, y, u) => { s.circle(x, y - u * 0.15, u * 0.62, { fill: C.red }); R(s, x, y + u * 0.62, u * 0.6, u * 0.36, { fill: C.metal }); s.line(x - u * 0.25, y - u * 0.4, x + u * 0.25, y + u * 0.1, { width: 2.4, single: true }); s.line(x + u * 0.25, y - u * 0.4, x - u * 0.25, y + u * 0.1, { width: 2.4, single: true }); }],
  crateNoted: ['a crate with a sticky note pinned on it', (s, x, y, u) => { crateAt(s, x, y, u); G.note[1](s, x + u * 0.5, y - u * 0.35, u * 0.45, '1'); }],
  burst: ['a burst bubble', (s, x, y, u) => { for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.3; s.line(x + Math.cos(a) * u * 0.45, y + Math.sin(a) * u * 0.45, x + Math.cos(a) * u * 0.9, y + Math.sin(a) * u * 0.9, { color: '#3a7fc0', width: 2 }); } }],
  belt: ['a conveyor belt: each piece comes by in turn, and the same work is done to it', (s, x, y, u) => {
    // the belt on its rollers
    s.rrect(x - u * 1.25, y + u * 0.42, u * 2.5, u * 0.46, u * 0.23, { fill: C.metal, width: 2.2 });
    for (const k of [-0.95, 0, 0.95]) s.circle(x + k * u, y + u * 0.65, u * 0.11, { fill: INK, single: true });
    // three pieces, each of its own kind, as in a mixed tray
    tileAt(s, x - u * 0.8, y + u * 0.19, u * 0.3);
    tileAt(s, x, y + u * 0.19, u * 0.3, '', C.tileB);
    tileAt(s, x + u * 0.8, y + u * 0.19, u * 0.3, '', C.sticker);
    // the station: it comes down on the piece below it
    s.line(x, y - u * 1.2, x, y - u * 0.62, { width: 2.6 });
    R(s, x, y - u * 0.5, u * 0.74, u * 0.26, { fill: C.red });
  }],
  stamp: ['one stamped copy of the loop body', (s, x, y, u, p) => { R(s, x, y, u * 1.5, u * 1.3, { fill: C.paper }); s.text(x, y, '{ ' + (p ?? '') + ' }', { size: u * 0.42, mono: true, rot: 0 }); }],
  bench: ['a workbench inside the workshop: a consteval block', (s, x, y, u) => { R(s, x, y - u * 0.1, u * 1.9, u * 0.3, { fill: C.wood }); s.line(x - u * 0.75, y + u * 0.05, x - u * 0.75, y + u * 0.85, { width: 2.6 }); s.line(x + u * 0.75, y + u * 0.05, x + u * 0.75, y + u * 0.85, { width: 2.6 }); G.hammer[1](s, x, y - u * 0.65, u * 0.4); }],
};

// --- outputs: what a tool hands back ---------------------------------------
export const OUT = {
  lamp: ['a lamp: the answer is yes or no (bool)', (s, x, y, u) => { s.circle(x, y - u * 0.15, u * 0.62, { fill: C.gold }); R(s, x, y + u * 0.62, u * 0.6, u * 0.36, { fill: C.metal }); s.line(x, y - u * 0.75, x, y + u * 0.45, { single: true, opacity: 0.5 }); }],
  bubble: ['a bubble: a new reflection (info)', (s, x, y, u) => { s.circle(x, y, u * 0.8, { fill: C.bubble, fillOpacity: 0.55, color: '#3a7fc0' }); s.arc(x, y, u * 0.52, 3.5, 4.4, { single: true, color: '#fff', width: 2 }); }],
  bubbles: ['a string of bubbles: many reflections (vector<info>)', (s, x, y, u) => { s.line(x, y - u, x, y + u, { single: true }); for (const k of [-0.65, 0, 0.65]) s.circle(x, y + k * u, u * 0.3, { fill: C.bubble, fillOpacity: 0.6, color: '#3a7fc0', single: true }); }],
  text: ['a paper strip with text (string_view)', (s, x, y, u) => { R(s, x, y, u * 1.5, u * 0.9, { fill: C.paper }); s.text(x, y, 'abc', { size: u * 0.5 }); }],
  count: ['a paper strip with a number (size_t)', (s, x, y, u) => { R(s, x, y, u * 1.5, u * 0.9, { fill: C.paper }); s.text(x, y, '#', { size: u * 0.62 }); }],
  where: ['a paper strip with file and line (source_location)', (s, x, y, u) => { R(s, x, y, u * 1.6, u * 0.9, { fill: C.paper }); s.text(x, y, 'f:12', { size: u * 0.42 }); }],
  off: ['a paper strip with bytes and bits (member_offset)', (s, x, y, u) => { R(s, x, y, u * 1.6, u * 1.1, { fill: C.paper }); s.text(x, y - u * 0.2, '8 B', { size: u * 0.38 }); s.text(x, y + u * 0.25, '0 b', { size: u * 0.38 }); }],
  op: ['an operator stamp (operators)', (s, x, y, u) => G.opToken[1](s, x, y, u * 0.9)],
  order: ['less, equal or greater (strong_ordering)', (s, x, y, u) => { R(s, x, y, u * 1.6, u * 0.9, { fill: C.paper }); s.text(x, y, '< = >', { size: u * 0.42 }); }],
  key: ['a key (access_context)', (s, x, y, u) => keyAt(s, x, y, u * 0.9)],
  value: ['a real value in your hand (T)', (s, x, y, u) => G.value[1](s, x, y, u * 0.75, '7')],
  plaque: ['a pointer to a brass plaque that survives into the running program', (s, x, y, u) => { G.plaque[1](s, x, y + u * 0.2, u * 0.7); s.arrow(x - u * 0.6, y - u * 0.9, x - u * 0.2, y - u * 0.35, { single: true, head: u * 0.25 }); }],
  span: ['a view of a brass tray that survives into the running program (span)', (s, x, y, u) => { R(s, x, y, u * 1.6, u * 0.6, { fill: C.brass }); s.line(x - u * 0.27, y - u * 0.3, x - u * 0.27, y + u * 0.3, { single: true }); s.line(x + u * 0.27, y - u * 0.3, x + u * 0.27, y + u * 0.3, { single: true }); }],
};

// Draw one token such as "tile:int" at (x, y) with half-size u.
// A leading "+" or "-" adds a round plus or minus badge: the tool adds or
// takes away what the glyph shows.
export function drawToken(s, token, x, y, u) {
  const sign = token[0] === '+' || token[0] === '-' ? token[0] : '';
  const t = sign ? token.slice(1) : token;
  const i = t.indexOf(':');
  const name = i < 0 ? t : t.slice(0, i);
  const param = i < 0 ? undefined : t.slice(i + 1);
  const g = G[name];
  if (!g) throw new Error(`unknown glyph "${name}"`);
  g[1](s, x, y, u, param);
  if (sign) {
    const bx = x - u * 0.82, by = y - u * 0.78, r = Math.max(6, u * 0.36);
    s.circle(bx, by, r, { fill: sign === '+' ? C.green : C.red, single: true });
    s.line(bx - r * 0.55, by, bx + r * 0.55, by, { width: 2.2, single: true });
    if (sign === '+') s.line(bx, by - r * 0.55, bx, by + r * 0.55, { width: 2.2, single: true });
  }
}
export function describeToken(token) {
  const sign = token[0] === '+' ? 'add ' : token[0] === '-' ? 'take away ' : '';
  const name = token.replace(/^[+-]/, '').split(':')[0];
  if (!G[name]) throw new Error(`unknown glyph "${name}"`);
  return sign + G[name][0];
}

export function bubble(s, cx, cy, r) {
  s.circle(cx, cy, r, { fill: C.bubble, fillOpacity: 0.3, color: '#3a7fc0', width: 2 });
  s.arc(cx, cy, r * 0.78, 3.45, 4.3, { color: '#ffffff', width: 3, single: true });
  s.arc(cx, cy, r * 0.78, 3.45, 4.3, { color: '#3a7fc0', width: 1, single: true, opacity: 0.5 });
}
