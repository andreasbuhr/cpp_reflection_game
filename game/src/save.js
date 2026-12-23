// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The saved data. It lives in the browser's localStorage and nowhere else.
//
// The data carries a version number. When the format changes, VERSION goes up
// by one and MIGRATIONS gets a function that turns the previous version into
// the new one. Old data is then carried forward step by step on load, so an
// update of the game never costs a player their progress.
//
// The game can be open in several tabs. Each tab has its own copy of the save,
// and all of them write to the same place. So a tab never just writes its
// copy: it first takes in what another tab has stored (Keeper, below).

export const KEY = 'cpp-reflection-game.save';
export const VERSION = 5;

/**
 * @typedef {import('./schedule.js').Entry} Entry
 * @typedef {object} Save
 * @property {number} version
 * @property {number} created
 * @property {number} game                      which game this is: a new number whenever the progress is deleted or loaded
 *                                              from a file, 0 for a game that began before version 4. Tabs with different
 *                                              numbers do not hold the same game, and never bring their saves together
 * @property {Entry[]} log                      every answer ever given: the source of all progress
 * @property {{ start: number, served: number } | null} sitting
 * @property {number | null} lastVisit
 * @property {number} clockOffset               test help: milliseconds added to the real time
 * @property {boolean} testing                  whether the test clock can be used (switched on by 15 taps on the counter's sign)
 * @property {Record<string, number>} asked     how often each skill was asked, to rotate its orders
 * @property {Record<string, string>} recent    the last order of each skill, to avoid a repeat
 * @property {Record<string, number>} looked    skills whose lesson was looked up while an order for them was open or
 *                                              waiting, and when: the next answer for such a skill counts as forgotten
 * @property {Record<string, Kept>} projects    the project room: what the player wrote for each project. Apart from
 *                                              everything above: the learning never reads it
 *
 * @typedef {object} Kept                       one project of the project room
 * @property {string} code                      the player's code, exactly as it was left
 * @property {number} edited                    when it was last changed (the real time, not the test clock)
 * @property {number | null} done               when every test passed for the first time
 */

/** migrations[n] turns data of version n into data of version n + 1. */
/** @type {Record<number, (data: any) => any>} */
export const MIGRATIONS = {
  // Version 2 hides the test clock until it is switched on. Whoever has
  // already moved the clock keeps it: their schedule depends on it.
  1: (data) => ({ ...data, testing: (data.clockOffset ?? 0) !== 0 }),
  // Version 3 remembers a look into a lesson until the next answer.
  2: (data) => ({ ...data, looked: {} }),
  // Version 4 numbers the games, so that tabs can tell one game from another.
  3: (data) => ({ ...data, game: 0 }),
  // Version 5 has the project room, and keeps what is written there.
  4: (data) => ({ ...data, projects: {} }),
};

/** @param {number} now @returns {Save} */
export function fresh(now) {
  return { version: VERSION, created: now, game: 0, log: [], sitting: null, lastVisit: null, clockOffset: 0, testing: false, asked: {}, recent: {}, looked: {}, projects: {} };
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

/** Whether stored data is the save of a newer version of the game than this one. @param {string} raw */
function isNewer(raw) {
  try { const d = JSON.parse(raw); return typeof d === 'object' && d !== null && typeof d.version === 'number' && d.version > VERSION; } catch { return false; }
}

/**
 * Reads the save. Data that cannot be read is never thrown away: it is kept
 * under another key, and a fresh save is started. The save of a newer version
 * of the game is left where it is: `newer` says that nothing may be written.
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {number} now
 * @returns {{ save: Save, problem: string | null, newer?: boolean }}
 */
export function load(storage, now) {
  let raw = null;
  try { raw = storage.getItem(KEY); } catch { return { save: fresh(now), problem: 'The browser does not allow saving here. Progress will be lost when the page closes.' }; }
  if (raw === null) return { save: fresh(now), problem: null };
  if (isNewer(raw)) return { save: fresh(now), newer: true, problem: 'Your progress was saved by a newer version of the game. Reload this page to get that version. Until then nothing is saved here, and your progress stays as it is.' };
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
  return { ...fresh(now), ...data, projects: keptOnly(data.projects) };
}

/**
 * Puts a backup in place of the current save. The current one is not thrown
 * away: it is kept under another key. The backup becomes a game of its own:
 * other tabs that still hold the game before do not mix theirs into it.
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {Save} save
 * @param {number} now
 * @returns {boolean} whether it worked
 */
export function replaceWith(storage, save, now) {
  try {
    const old = storage.getItem(KEY);
    if (old !== null) storage.setItem(`${KEY}.before-restore-${now}`, old);
    storage.setItem(KEY, JSON.stringify({ ...save, game: now }));
    return true;
  } catch { return false; }
}

/**
 * Deletes all progress: a new game takes its place. It is stored, and not
 * just removed, so that other tabs see that their game is over.
 * @param {Pick<Storage, 'setItem'>} storage
 * @param {number} now
 * @returns {boolean} whether it worked
 */
export function startOver(storage, now) {
  return store(storage, { ...fresh(now), game: now });
}

/**
 * What a file holds of the project room, without anything that is not the code of a project.
 * @param {any} projects
 * @returns {Record<string, Kept>}
 */
function keptOnly(projects) {
  /** @type {Record<string, Kept>} */
  const out = {};
  if (typeof projects !== 'object' || projects === null) return out;
  for (const [id, k] of Object.entries(projects)) {
    if (k && typeof k.code === 'string') out[id] = { code: k.code, edited: typeof k.edited === 'number' ? k.edited : 0, done: typeof k.done === 'number' ? k.done : null };
  }
  return out;
}

// ------------------------------------------------------------- several tabs

/** One answer as a text: two logs hold the same answer when the texts are equal. @param {Entry} e */
const answer = (e) => `${e.t} ${e.skill} ${e.kind} ${e.result}`;

/**
 * Brings together two copies of the same game that were changed in two tabs.
 * No answer of either is lost, and nothing goes back: the clock, the counts
 * and the sitting are those of the copy that is further on.
 * @param {Save} mine
 * @param {Save} theirs
 * @returns {Save}
 */
export function combine(mine, theirs) {
  const have = new Set(mine.log.map(answer));
  const log = [...mine.log, ...theirs.log.filter((e) => !have.has(answer(e)))].sort((a, b) => a.t - b.t);
  /** @type {Record<string, number>} */
  const asked = { ...theirs.asked };
  for (const [k, n] of Object.entries(mine.asked)) asked[k] = Math.max(n, asked[k] ?? 0);
  // A look into a lesson counts until the next answer for that tool, in whichever tab it was given.
  /** @type {Record<string, number>} */
  const looked = {};
  for (const [k, t] of [...Object.entries(theirs.looked), ...Object.entries(mine.looked)]) {
    if (!log.some((e) => e.skill === k && e.t >= t)) looked[k] = Math.max(t, looked[k] ?? 0);
  }
  const a = mine.sitting, b = theirs.sitting;
  const sitting = !a ? b : !b ? a : a.start !== b.start ? (a.start > b.start ? a : b) : { start: a.start, served: Math.max(a.served, b.served) };
  // The project room: of each project the code that was changed last. Once finished stays finished.
  /** @type {Record<string, Kept>} */
  const projects = {};
  for (const id of new Set([...Object.keys(theirs.projects ?? {}), ...Object.keys(mine.projects ?? {})])) {
    const a = mine.projects?.[id], b = theirs.projects?.[id];
    const last = !a ? b : !b ? a : b.edited > a.edited ? b : a;
    const done = [a?.done, b?.done].filter((d) => typeof d === 'number');
    projects[id] = { ...last, done: done.length ? Math.min(...done) : null };
  }
  const lastVisit = mine.lastVisit === null ? theirs.lastVisit : theirs.lastVisit === null ? mine.lastVisit : Math.max(mine.lastVisit, theirs.lastVisit);
  return {
    ...theirs, ...mine, version: VERSION, created: Math.min(mine.created, theirs.created), game: mine.game || theirs.game, log, sitting, lastVisit,
    clockOffset: Math.max(mine.clockOffset, theirs.clockOffset), testing: mine.testing || theirs.testing,
    asked, recent: { ...theirs.recent, ...mine.recent }, looked, projects,
  };
}

/**
 * The save of one tab, kept in step with what the other tabs of the game
 * store. `save` stays the same object for as long as the tab lives.
 *
 * - Before a tab writes, and whenever it is told or suspects that another tab
 *   has written, it reads what is stored and brings the two together.
 * - If what is stored is another game (its number differs: the progress was
 *   deleted or loaded from a file in another tab), this tab must not write at
 *   all. sync() and store() answer 'other', and the tab starts again from
 *   what is stored.
 * - The same holds when a newer version of the game has stored its save.
 * - A stored save without a number comes from a tab that still runs a game
 *   older than version 4 and has written its whole copy. Nothing of it is
 *   lost either: it is brought together with this tab's save.
 */
export class Keeper {
  /**
   * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
   * @param {number} now
   */
  constructor(storage, now) {
    this.storage = storage;
    /** The stored text as this tab last read or wrote it. @type {string | null} */
    this.raw = this.read();
    const { save, problem, newer } = load(storage, now);
    this.save = save;
    /** @type {string | null} */
    this.problem = problem;
    /** Set when the stored save is from a newer version of the game: this tab never writes. */
    this.frozen = newer === true;
  }

  /** @returns {string | null} */
  read() { try { return this.storage.getItem(KEY); } catch { return null; } }

  /**
   * Takes in what another tab has stored since this tab last looked.
   * @param {number} now
   * @returns {'same' | 'changed' | 'other'}
   */
  sync(now) {
    if (this.frozen) return 'same';
    const raw = this.read();
    if (raw === null || raw === this.raw) return 'same';
    if (isNewer(raw)) return 'other';
    /** @type {Save} */
    let theirs;
    try { theirs = { ...fresh(now), ...migrate(JSON.parse(raw)) }; } catch { return 'same'; }   // not a save: the next write replaces it
    if (!Array.isArray(theirs.log)) return 'same';
    if (theirs.game !== 0 && theirs.game !== this.save.game) return 'other';
    const next = combine(this.save, theirs);
    for (const k of Object.keys(this.save)) delete (/** @type {any} */ (this.save))[k];
    Object.assign(this.save, next);
    this.raw = raw;
    return 'changed';
  }

  /**
   * Stores the save, with what another tab has stored meanwhile taken in first.
   * @param {number} now
   * @returns {'stored' | 'failed' | 'other'}
   */
  store(now) {
    if (this.frozen) return 'failed';
    if (this.sync(now) === 'other') return 'other';
    const text = JSON.stringify(this.save);
    try { this.storage.setItem(KEY, text); } catch {
      this.problem = 'Progress could not be saved in this browser.';
      return 'failed';
    }
    this.raw = text;
    return 'stored';
  }
}
