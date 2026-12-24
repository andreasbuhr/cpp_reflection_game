// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Turns the order templates of content.js into concrete orders, and an order
// plus what the player typed into the source text that goes to the compiler.

import { probes } from './probe.js';

/**
 * A concrete order: one puzzle as the player sees it.
 * The visible code is `before`, then the line with the gap (`pre` + gap + `post`), then `after`.
 * @typedef {object} Order
 * @property {string} skill
 * @property {string} key        template and variation, e.g. "2:1"
 * @property {'write' | 'fill' | 'predict' | 'fix'} form
 * @property {string} ask        what the customer wants
 * @property {string[]} includes headers besides <meta>; not shown
 * @property {string} before     code above the gap; read-only
 * @property {string} pre        text on the gap's line before the gap; read-only
 * @property {string} post       text on the gap's line after the gap; read-only
 * @property {string} start      what stands in the gap at the start (for "fix")
 * @property {string} after      code below the gap: the checks; read-only
 * @property {string} answer     one answer that is accepted
 * @property {string[]} hints    a nudge, then the name of the tool
 * @property {string[]} uses     what the typed text must contain, so that a bare literal is not an answer
 * @property {boolean} multiline whether the gap may hold several lines
 */

/**
 * What a template's make() returns. Everything but ask and answer is optional.
 * @typedef {Partial<Order> & { ask: string, answer: string }} Made
 * @typedef {{ form: Order['form'], vary: any[], make: (v: any) => Made }} Template
 */

/**
 * @param {string} skill
 * @param {Template[]} templates
 * @param {number} t index of the template
 * @param {number} v index of the variation
 * @returns {Order}
 */
export function buildOrder(skill, templates, t, v) {
  const tpl = templates[t];
  if (!tpl) throw new Error(`${skill}: no template ${t}`);
  if (v < 0 || v >= tpl.vary.length) throw new Error(`${skill}: template ${t} has no variation ${v}`);
  const m = tpl.make(tpl.vary[v]);
  const start = m.start ?? '';
  return {
    skill, key: `${t}:${v}`, form: tpl.form, ask: m.ask,
    includes: m.includes ?? [], before: m.before ?? '', pre: m.pre ?? '', post: m.post ?? '', start,
    // To predict is to write a value down: naming "the tool" would be the answer itself.
    after: m.after ?? '', answer: m.answer, hints: (m.hints ?? []).slice(0, tpl.form === 'predict' ? 1 : 2), uses: m.uses ?? [],
    multiline: m.multiline ?? (start.includes('\n') || m.answer.includes('\n')),
  };
}

/** Every order a skill can produce. @param {string} skill @param {Template[]} templates @returns {Order[]} */
export function allOrders(skill, templates) {
  return templates.flatMap((tpl, t) => tpl.vary.map((_, v) => buildOrder(skill, templates, t, v)));
}

/**
 * Chooses the next order for a skill. Templates rotate with the number of
 * times the skill was asked; the variation is random but not the last one.
 * @param {string} skill
 * @param {Template[]} templates
 * @param {number} asked how often the skill was asked before
 * @param {string | undefined} recent key of the order asked last
 * @param {() => number} random
 * @returns {Order}
 */
export function pickOrder(skill, templates, asked, recent, random) {
  const t = asked % templates.length;
  const n = templates[t].vary.length;
  let v = Math.floor(random() * n);
  if (n > 1 && `${t}:${v}` === recent) v = (v + 1) % n;
  return buildOrder(skill, templates, t, v);
}

/**
 * The source text for the compiler, and where the visible code starts in it.
 * @param {Order} order
 * @param {string} typed what stands in the gap
 * @returns {{ source: string, hidden: number, gapLine: number, gapLines: number }}
 *   hidden: lines before the visible code; gapLine: first line of the gap, counted in the visible code from 1
 */
export function sourceFor(order, typed) {
  const header = ['#include <meta>', ...order.includes.map((h) => `#include ${h}`)];
  const visible = visibleCode(order, typed);
  const gapLine = (order.before ? order.before.split('\n').length : 0) + 1;
  // What a check compared (probe.js). A check in the player's own lines does not say it: there the value is what the order asks for.
  const told = probes(visible.split('\n').map((line, i) => (i + 1 >= gapLine && i + 1 < gapLine + typed.split('\n').length ? '' : line)));
  // The line after the helper gets the number that it has in this text, so that `hidden` holds for every line of the code.
  if (told.before.length) header.push(...told.before, `#line ${header.length + told.before.length + 2} "puzzle.cpp"`);
  return { source: [...header, visible, ...told.after].join('\n') + '\n', hidden: header.length, gapLine, gapLines: typed.split('\n').length };
}

/** The code as the player sees it, with `typed` in the gap. @param {Order} order @param {string} typed */
export function visibleCode(order, typed) {
  const parts = [];
  if (order.before) parts.push(order.before);
  parts.push(order.pre + typed + order.post);
  if (order.after) parts.push(order.after);
  return parts.join('\n');
}

/**
 * Detours: something in an answer that compiles and counts, but is not needed.
 * The compiler judges an answer, so it is right. The game only says, after
 * the order is solved, why the shorter way would have done.
 * `has` is looked for in the typed text without its white space.
 * @type {{ has: string, say: string }[]}
 */
export const DETOURS = [
  {
    has: 'define_static_string(identifier_of(',
    say: 'std::define_static_string is not needed here. The text that identifier_of hands back already stays: the compiler keeps the name, with a zero at the end. Only a text you build yourself, such as a std::string, has to be carried out.',
  },
  {
    has: 'define_static_string(display_string_of(',
    say: 'std::define_static_string is not needed here. The text that display_string_of hands back already stays. Only a text you build yourself, such as a std::string, has to be carried out.',
  },
];

/**
 * What to say about an answer that compiled: the detours it took. None where
 * the order's own answer goes the same way, for there it is the way.
 * @param {Order} order
 * @param {string} typed
 * @returns {string[]}
 */
export function detourNotes(order, typed) {
  const flat = (/** @type {string} */ s) => s.replace(/\s+/g, '').replace(/\bstd::meta::|\bmeta::/g, '');
  const mine = flat(typed), theirs = flat(order.answer + order.before + order.pre + order.post + order.after);
  return DETOURS.filter((d) => mine.includes(d.has) && !theirs.includes(d.has)).map((d) => d.say);
}

/**
 * What the typed text lacks of the things the order asks to be used. White space does not count.
 * @param {Order} order
 * @param {string} typed
 * @returns {string[]}
 */
export function missingUses(order, typed) {
  const flat = typed.replace(/\s+/g, '');
  return order.uses.filter((u) => !flat.includes(u.replace(/\s+/g, '')));
}
