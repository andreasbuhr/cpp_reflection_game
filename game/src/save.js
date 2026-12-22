// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The saved data. It lives in the browser's localStorage and nowhere else.
//
// The data carries a version number. When the format changes, VERSION goes up
// by one and MIGRATIONS gets a function that turns the previous version into
// the new one. Old data is then carried forward step by step on load, so an
// update of the game never costs a player their progress.

export const KEY = 'cpp-reflection-game.save';
export const VERSION = 3;

/**
 * @typedef {import('./schedule.js').Entry} Entry
 * @typedef {object} Save
 * @property {number} version
 * @property {number} created
 * @property {Entry[]} log                      every answer ever given: the source of all progress
 * @property {{ start: number, served: number } | null} sitting
 * @property {number | null} lastVisit
 * @property {number} clockOffset               test help: milliseconds added to the real time
 * @property {boolean} testing                  whether the test clock can be used (switched on by 15 taps on the counter's sign)
 * @property {Record<string, number>} asked     how often each skill was asked, to rotate its orders
 * @property {Record<string, string>} recent    the last order of each skill, to avoid a repeat
 * @property {Record<string, number>} looked    skills whose lesson was looked up while an order for them was open or
 *                                              waiting, and when: the next answer for such a skill counts as forgotten
 */

/** migrations[n] turns data of version n into data of version n + 1. */
/** @type {Record<number, (data: any) => any>} */
export const MIGRATIONS = {
  // Version 2 hides the test clock until it is switched on. Whoever has
  // already moved the clock keeps it: their schedule depends on it.
  1: (data) => ({ ...data, testing: (data.clockOffset ?? 0) !== 0 }),
  // Version 3 remembers a look into a lesson until the next answer.
  2: (data) => ({ ...data, looked: {} }),
};

/** @param {number} now @returns {Save} */
export function fresh(now) {
  return { version: VERSION, created: now, log: [], sitting: null, lastVisit: null, clockOffset: 0, testing: false, asked: {}, recent: {}, looked: {} };
}

/**
 * Carries data of any older version forward to the current one.
 * @param {any} data
 * @param {Record<number, (data: any) => any>} [migrations]
 * @param {number} [target]
 * @returns {any}
 */
export function migrate(data, migrations = MIGRATIONS, target = VERSION) {
  if (typeof data !== 'object' || data === null || typeof data.version !== 'number') throw new Error('not a save');
  if (data.version > target) throw new Error(`save is from a newer version (${data.version})`);
  let d = data;
  while (d.version < target) {
    const step = migrations[d.version];
    if (!step) throw new Error(`no migration from version ${d.version}`);
    const v = d.version;
    d = step(d);
    d.version = v + 1;
  }
  return d;
}

/**
 * Reads the save. Data that cannot be read is never thrown away: it is kept
 * under another key, and a fresh save is started.
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {number} now
 * @returns {{ save: Save, problem: string | null }}
 */
export function load(storage, now) {
  let raw = null;
  try { raw = storage.getItem(KEY); } catch { return { save: fresh(now), problem: 'The browser does not allow saving here. Progress will be lost when the page closes.' }; }
  if (raw === null) return { save: fresh(now), problem: null };
  try {
    const save = migrate(JSON.parse(raw));
    return { save: { ...fresh(now), ...save }, problem: null };
  } catch (e) {
    try { storage.setItem(`${KEY}.unreadable-${now}`, raw); } catch { /* nothing more to do */ }
    return { save: fresh(now), problem: `The saved progress could not be read (${e instanceof Error ? e.message : e}). It was kept aside, and a new game was started.` };
  }
}

/**
 * @param {Pick<Storage, 'setItem'>} storage
 * @param {Save} save
 * @returns {boolean} whether it worked
 */
export function store(storage, save) {
  try { storage.setItem(KEY, JSON.stringify(save)); return true; } catch { return false; }
}

/**
 * Reads the text of a backup file. Older versions are carried forward.
 * @param {string} text
 * @param {number} now
 * @returns {Save}
 * @throws if the text is not a save
 */
export function fromBackup(text, now) {
  const data = migrate(JSON.parse(text));
  const entry = (/** @type {any} */ e) => e && typeof e.skill === 'string' && typeof e.t === 'number' && ['first', 'retry', 'shown'].includes(e.result);
  if (!Array.isArray(data.log) || !data.log.every(entry)) throw new Error('not a save');
  return { ...fresh(now), ...data };
}

/**
 * Puts a backup in place of the current save. The current one is not thrown
 * away: it is kept under another key.
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {Save} save
 * @param {number} now
 * @returns {boolean} whether it worked
 */
export function replaceWith(storage, save, now) {
  try {
    const old = storage.getItem(KEY);
    if (old !== null) storage.setItem(`${KEY}.before-restore-${now}`, old);
    storage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch { return false; }
}
