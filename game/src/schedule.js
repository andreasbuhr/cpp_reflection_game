// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The schedule: when a skill comes back to the counter, and which tier it has.
// Everything here is computed from the record of answers (the log). Nothing
// else is stored, so the rules can change without anybody losing progress.

export const HOUR = 3600e3;
export const DAY = 24 * HOUR;

/** The gaps between repeats. A skill moves one step along after a recall at the first try. */
export const LADDER = [4 * HOUR, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 77 * DAY, 170 * DAY];

/**
 * One recall cannot stretch the gap further than this many times the gap that
 * was planned. After weeks away a single right answer may have been luck, so a
 * tool that was due after a day is not put away for months. On this ladder it
 * means: one step may be skipped, and none by a tool that was only just learned.
 */
export const MAX_GROWTH = 8;

/** A recall after at least this long without the skill raises the tier. */
export const SILVER_GAP = 7 * DAY;
export const GOLD_GAP = 30 * DAY;
/**
 * One recall raises the tier by one level at most: a single right answer after
 * a month may have been luck, so it gives silver first and gold the next time.
 * Answers from before this rule keep what they earned (tiers never drop), so
 * the rule holds for answers from this moment on.
 */
export const ONE_LEVEL_SINCE = Date.UTC(2026, 11, 24);

/** Orders shown per sitting, and how long until the counter opens again. */
export const CAP = 5;
export const SITTING_GAP = 3 * HOUR;
/** New tools per sitting: at least and at most. */
export const NEW_MIN = 1;
export const NEW_MAX = 3;

export const TIER_NAMES = ['none', 'bronze', 'silver', 'gold'];

/** After this long without an answer a sitting starts gently, with this many easy orders. */
export const LONG_GAP = 7 * DAY;
export const GENTLE = 2;

/**
 * One answer.
 * result: 'first' = compiled at the first try, 'retry' = after errors or hints, 'shown' = the solution was shown
 *   or the lesson was looked up.
 * kind: 'learn' = the puzzle that earns the skill, 'order' = a repeat at the counter, 'extra' = optional practice.
 * @typedef {{ skill: string, t: number, result: 'first' | 'retry' | 'shown', kind: 'learn' | 'order' | 'extra' }} Entry
 */

/**
 * How an answer that compiled is judged. A look into the lesson counts like
 * the solution: forgotten. Only on the first try with a new tool it does not,
 * since there the lesson was read a moment before.
 * @param {{ attempts: number, hints: number, shown: boolean, lesson: boolean, kind: Entry['kind'] }} how
 * @returns {Entry['result']}
 */
export function resultOf({ attempts, hints, shown, lesson, kind }) {
  if (shown || (lesson && kind !== 'learn')) return 'shown';
  return attempts > 0 || hints > 0 || lesson ? 'retry' : 'first';
}

/**
 * What is known about one skill.
 * tier: 1 bronze, 2 silver, 3 gold. step: position on the ladder. last: time of the last counted answer.
 * @typedef {{ tier: number, step: number, last: number, due: number, learned: number, answers: number }} Status
 */

/**
 * Applies one answer to the status of its skill.
 * @param {Status | undefined} st
 * @param {Entry} e
 * @returns {{ status: Status, counted: boolean, tierUp: boolean }}
 */
export function apply(st, e) {
  if (!st) {
    // The first answer earns the skill, however it went.
    const status = { tier: 1, step: 0, last: e.t, due: e.t + LADDER[0], learned: e.t, answers: 1 };
    return { status, counted: true, tierUp: true };
  }
  const gap = e.t - st.last, planned = st.due - st.last;
  const next = { ...st, answers: st.answers + 1 };
  if (e.result === 'shown') {
    // Forgotten: it comes back tomorrow. The tier stays.
    next.step = 1; next.last = e.t; next.due = e.t + LADDER[1];
    return { status: next, counted: true, tierUp: false };
  }
  if (gap < planned / 2) return { status: next, counted: false, tierUp: false };   // too soon to prove anything
  next.last = e.t;
  if (e.result === 'retry') {
    next.due = e.t + LADDER[st.step];
    return { status: next, counted: true, tierUp: false };
  }
  // Remembered. The next gap is longer than the one just bridged, as far as
  // MAX_GROWTH allows: a long absence proves something, but not everything.
  let step = st.step + 1;
  while (step < LADDER.length - 1 && LADDER[step] <= gap && LADDER[step + 1] <= MAX_GROWTH * planned) step++;
  next.step = Math.min(step, LADDER.length - 1);
  next.due = e.t + LADDER[next.step];
  const proven = gap >= GOLD_GAP ? 3 : gap >= SILVER_GAP ? 2 : 1;
  const tier = e.t >= ONE_LEVEL_SINCE ? Math.min(proven, st.tier + 1) : proven;
  next.tier = Math.max(st.tier, tier);
  return { status: next, counted: true, tierUp: next.tier > st.tier };
}

/**
 * The status of every skill that was ever answered.
 * @param {Entry[]} log
 * @returns {Map<string, Status>}
 */
export function derive(log) {
  /** @type {Map<string, Status>} */
  const all = new Map();
  for (const e of log) all.set(e.skill, apply(all.get(e.skill), e).status);
  return all;
}

/**
 * Skills that are due, the most overdue first.
 * @param {Map<string, Status>} statuses
 * @param {number} now
 * @returns {string[]}
 */
export function dueSkills(statuses, now) {
  const due = [...statuses].filter(([, st]) => st.due <= now);
  const urgency = (/** @type {Status} */ st) => (now - st.due) / (st.due - st.last);
  due.sort((a, b) => urgency(b[1]) - urgency(a[1]) || a[0].localeCompare(b[0]));
  return due.map(([id]) => id);
}

/**
 * When the next skill becomes due, or null if nothing is scheduled.
 * @param {Map<string, Status>} statuses
 */
export function nextDue(statuses) {
  let min = null;
  for (const st of statuses.values()) if (min === null || st.due < min) min = st.due;
  return min;
}

/**
 * A sitting is one visit to the workshop: it begins with the first order served or the first tool learned.
 * A new one starts when the old one is some hours old.
 * @typedef {{ start: number, served: number }} Sitting
 * @param {Sitting | null} sitting
 * @param {number} now
 * @returns {Sitting}
 */
export function currentSitting(sitting, now) {
  if (!sitting || now - sitting.start >= SITTING_GAP || now < sitting.start) return { start: now, served: 0 };
  return sitting;
}

/**
 * How many new tools this sitting still offers. A sitting is about CAP
 * things. The orders come first, and new tools fill what is left: at least
 * NEW_MIN, so that every sitting brings something new, and at most NEW_MAX,
 * since every new tool makes the days after longer. When they are learned,
 * the sitting is done, and the next tool waits for the next sitting.
 * @param {Entry[]} log
 * @param {Sitting} sitting
 * @param {number} [waiting] orders that still wait at the counter in this sitting
 */
export function newToolsLeft(log, sitting, waiting = 0) {
  const learned = log.filter((e) => e.kind === 'learn' && e.t >= sitting.start).length;
  const allowed = Math.min(NEW_MAX, Math.max(NEW_MIN, CAP - sitting.served - waiting));
  return Math.max(0, allowed - learned);
}

/**
 * Does this sitting come after a long time without any answer? Then its first
 * orders are the easy ones. Told from the log alone: the last answer before the
 * sitting began.
 * @param {Entry[]} log
 * @param {Sitting} sitting
 */
export function gentleStart(log, sitting) {
  let last = null;
  for (const e of log) if (e.t < sitting.start && (last === null || e.t > last)) last = e.t;
  return last !== null && sitting.start - last >= LONG_GAP;
}

/**
 * What the counter offers now: the capped set, and what waits in the back room.
 * The most urgent orders come first. A gentle sitting begins with the tools
 * most likely still known instead: those that are the least overdue for
 * their gap, so that the first minute back is a success.
 * @param {Map<string, Status>} statuses
 * @param {Sitting} sitting
 * @param {number} now
 * @param {boolean} [gentle]
 */
export function counterQueue(statuses, sitting, now, gentle = false) {
  const due = dueSkills(statuses, now);
  if (gentle) {
    const n = Math.min(due.length, Math.max(0, GENTLE - sitting.served));
    due.unshift(...due.splice(due.length - n, n).reverse());
  }
  const room = Math.max(0, CAP - sitting.served);
  return { set: due.slice(0, room), backRoom: due.slice(room) };
}

/**
 * How warm the welcome is. It grows with the absence, and it is the only
 * thing that does: nothing counts the days.
 * @param {number} away milliseconds since the last visit
 * @returns {'none' | 'hours' | 'day' | 'week' | 'month'}
 */
export function welcomeFor(away) {
  if (away >= 28 * DAY) return 'month';
  if (away >= 6 * DAY) return 'week';
  if (away >= 20 * HOUR) return 'day';
  if (away >= SITTING_GAP) return 'hours';
  return 'none';
}

/**
 * How many answers in a row were right at the first try, counted back from the end of the log
 * and not further than the start of the sitting.
 * @param {Entry[]} log
 * @param {number} since
 */
export function firstTryRun(log, since) {
  let run = 0;
  for (let i = log.length - 1; i >= 0; i--) {
    const e = log[i];
    if (e.t < since || e.result !== 'first') break;
    run++;
  }
  return run;
}

/**
 * The first skill of the teaching order that is not earned yet and whose prerequisites are.
 * @param {{ id: string, needs: string[] }[]} order skills in teaching order
 * @param {Map<string, Status>} statuses
 * @returns {string | null}
 */
export function nextNewSkill(order, statuses) {
  for (const s of order) {
    if (statuses.has(s.id)) continue;
    if (s.needs.every((n) => statuses.has(n))) return s.id;
  }
  return null;
}

/**
 * How much Theo dances.
 * @param {{ tierUp: boolean, tier: number, run: number, result: Entry['result'] }} what
 * @returns {'none' | 'move' | 'two' | 'celebrate' | 'gold'}
 */
export function danceFor({ tierUp, tier, run, result }) {
  if (tierUp && tier === 3) return 'gold';
  if (tierUp) return 'celebrate';
  if (result === 'shown') return 'none';
  if (run >= 5) return 'celebrate';
  if (run >= 3) return 'two';
  return 'move';
}

/**
 * A length of time in words, for "back in ...".
 * @param {number} ms
 */
export function inWords(ms) {
  if (ms <= 0) return 'now';
  const minutes = Math.round(ms / 60e3);
  if (minutes < 60) return minutes <= 1 ? 'a minute' : `${minutes} minutes`;
  const hours = Math.round(ms / HOUR);
  if (hours < 24) return hours === 1 ? 'an hour' : `${hours} hours`;
  const days = Math.round(ms / DAY);
  return days === 1 ? 'a day' : `${days} days`;
}
