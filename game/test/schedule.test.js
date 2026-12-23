// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/schedule.js';

const { HOUR, DAY } = S;
const e = (skill, t, result = 'first', kind = 'order') => ({ skill, t, result, kind });

test('the first answer earns bronze and comes back after a few hours', () => {
  const st = S.derive([e('a', 0, 'retry', 'learn')]).get('a');
  assert.equal(st.tier, 1);
  assert.equal(st.due, 4 * HOUR);
});

test('a recall at the first try moves one step along the ladder', () => {
  const log = [e('a', 0, 'first', 'learn'), e('a', 4 * HOUR)];
  const st = S.derive(log).get('a');
  assert.equal(st.step, 1);
  assert.equal(st.due, 4 * HOUR + DAY);
});

test('an answer after errors stays on the same step', () => {
  const st = S.derive([e('a', 0, 'first', 'learn'), e('a', 4 * HOUR), e('a', 4 * HOUR + DAY, 'retry')]).get('a');
  assert.equal(st.step, 1);
  assert.equal(st.due, 4 * HOUR + 2 * DAY);
});

test('a shown solution brings the skill back tomorrow and keeps the tier', () => {
  let log = [e('a', 0, 'first', 'learn')];
  let t = 0;
  for (const gap of [4 * HOUR, DAY, 3 * DAY, 7 * DAY]) { t += gap; log.push(e('a', t)); }
  assert.equal(S.derive(log).get('a').tier, 2);
  log.push(e('a', t + 16 * DAY, 'shown'));
  const st = S.derive(log).get('a');
  assert.equal(st.tier, 2);
  assert.equal(st.due - st.last, DAY);
});

test('a look into the lesson counts like the solution, except on the first try with a new tool', () => {
  const how = { attempts: 0, hints: 0, shown: false, lesson: false, kind: /** @type {const} */ ('order') };
  assert.equal(S.resultOf(how), 'first');
  assert.equal(S.resultOf({ ...how, attempts: 2 }), 'retry');
  assert.equal(S.resultOf({ ...how, hints: 1 }), 'retry');
  assert.equal(S.resultOf({ ...how, shown: true }), 'shown');
  assert.equal(S.resultOf({ ...how, attempts: 1, lesson: true }), 'shown');
  assert.equal(S.resultOf({ ...how, attempts: 1, lesson: true, kind: 'extra' }), 'shown');
  assert.equal(S.resultOf({ ...how, lesson: true, kind: 'learn' }), 'retry');
  assert.equal(S.resultOf({ ...how, lesson: true, shown: true, kind: 'learn' }), 'shown');
  // After the look the order comes back tomorrow, like after the solution.
  const log = [e('a', 0, 'first', 'learn'), e('a', 4 * HOUR), e('a', 5 * DAY, S.resultOf({ ...how, attempts: 1, lesson: true }))];
  const st = S.derive(log).get('a');
  assert.equal(st.due - st.last, DAY);
});

test('silver needs a recall after a week, gold after a month', () => {
  const log = [e('a', 0, 'first', 'learn')];
  let t = 0;
  const tiers = [];
  for (const gap of [4 * HOUR, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY]) { t += gap; log.push(e('a', t)); tiers.push(S.derive(log).get('a').tier); }
  assert.deepEqual(tiers, [1, 1, 1, 2, 2, 3]);
  assert.ok(t / DAY > 61 && t / DAY < 63, 'first gold at about day 62');
});

test('one recall raises the tier by one level at most', () => {
  const t0 = S.ONE_LEVEL_SINCE;
  // Learned, then right after 40 days: silver, not gold. Gold needs a second recall after a month.
  let log = [e('a', t0, 'first', 'learn'), e('a', t0 + 40 * DAY)];
  assert.equal(S.derive(log).get('a').tier, 2);
  assert.equal(S.apply(S.derive(log.slice(0, 1)).get('a'), log[1]).tierUp, true);
  log.push(e('a', t0 + 41 * DAY));
  assert.equal(S.derive(log).get('a').tier, 2, 'a day later proves nothing more');
  log.push(e('a', t0 + 80 * DAY));
  assert.equal(S.derive(log).get('a').tier, 3);
  // Played regularly, nothing changes: silver at the gap of a week, gold at the gap of 35 days.
  log = [e('a', t0, 'first', 'learn')];
  let t = t0;
  const tiers = [];
  for (const gap of [4 * HOUR, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY]) { t += gap; log.push(e('a', t)); tiers.push(S.derive(log).get('a').tier); }
  assert.deepEqual(tiers, [1, 1, 1, 2, 2, 3]);
});

test('an award earned before the one-level rule is kept', () => {
  const t0 = S.ONE_LEVEL_SINCE - 50 * DAY;
  const log = [e('a', t0, 'first', 'learn'), e('a', t0 + 40 * DAY)];
  assert.equal(S.derive(log).get('a').tier, 3);
  log.push(e('a', S.ONE_LEVEL_SINCE + 60 * DAY, 'shown'));
  assert.equal(S.derive(log).get('a').tier, 3, 'and tiers never drop');
});

test('practice long before the due time is recorded but does not move the ladder', () => {
  const base = [e('a', 0, 'first', 'learn'), e('a', 4 * HOUR), e('a', 4 * HOUR + DAY)];
  const before = S.derive(base).get('a');
  const after = S.derive([...base, e('a', 4 * HOUR + DAY + HOUR, 'first', 'extra')]).get('a');
  assert.equal(after.due, before.due);
  assert.equal(after.step, before.step);
  assert.equal(after.answers, before.answers + 1);
});

test('one recall after a long absence stretches the gap only so far', () => {
  // Learned, never repeated, right after 40 days: that may have been luck. Tomorrow again.
  let st = S.derive([e('a', 0, 'first', 'learn'), e('a', 40 * DAY)]).get('a');
  assert.equal(st.tier, 3);
  assert.equal(st.due - st.last, DAY);
  // Due after a day, right after 40 days: a week, not five weeks.
  st = S.derive([e('a', 0, 'first', 'learn'), e('a', 4 * HOUR), e('a', 40 * DAY)]).get('a');
  assert.equal(st.due - st.last, 7 * DAY);
});

test('the gap never grows more than MAX_GROWTH times, however long the absence', () => {
  for (let from = 0; from < S.LADDER.length; from++) {
    /** @type {S.Status} */
    const st = { tier: 1, step: from, last: 0, due: S.LADDER[from], learned: 0, answers: 3 };
    for (const away of [1, 1.5, 3, 10, 100, 1000]) {
      const next = S.apply(st, e('a', away * S.LADDER[from])).status;
      const grown = (next.due - next.last) / S.LADDER[from];
      assert.ok(grown <= S.MAX_GROWTH, `from step ${from} after ${away} times the gap: ${grown}`);
      assert.ok(next.step >= Math.min(from + 1, S.LADDER.length - 1) && next.step <= from + 2, `from step ${from}: to ${next.step}`);
    }
    // In time, it is one step as before.
    assert.equal(S.apply(st, e('a', S.LADDER[from])).status.step, Math.min(from + 1, S.LADDER.length - 1));
  }
});

test('a longer absence still counts for something: one step may be skipped', () => {
  /** @type {S.Status} */
  const st = { tier: 2, step: 3, last: 0, due: 7 * DAY, learned: 0, answers: 4 };
  assert.equal(S.apply(st, e('a', 7 * DAY)).status.due - 7 * DAY, 16 * DAY);
  assert.equal(S.apply(st, e('a', 20 * DAY)).status.due - 20 * DAY, 35 * DAY);
  assert.equal(S.apply(st, e('a', 300 * DAY)).status.due - 300 * DAY, 35 * DAY);
});

test('the counter shows at most five orders per sitting; the rest wait in the back room', () => {
  const log = 'abcdefgh'.split('').map((s, i) => e(s, i, 'first', 'learn'));
  const statuses = S.derive(log);
  const now = DAY;
  let sitting = S.currentSitting(null, now);
  let q = S.counterQueue(statuses, sitting, now);
  assert.equal(q.set.length, 5);
  assert.equal(q.backRoom.length, 3);
  sitting = { ...sitting, served: 5 };
  q = S.counterQueue(statuses, sitting, now);
  assert.equal(q.set.length, 0);
  assert.equal(q.backRoom.length, 8);
  assert.equal(S.currentSitting(sitting, now + HOUR), sitting);
  assert.equal(S.currentSitting(sitting, now + 4 * HOUR).served, 0);
});

test('the most overdue skill comes first', () => {
  const statuses = S.derive([e('old', 0, 'first', 'learn'), e('new', 10 * HOUR, 'first', 'learn')]);
  assert.deepEqual(S.dueSkills(statuses, 15 * HOUR), ['old', 'new']);
  assert.deepEqual(S.dueSkills(statuses, 5 * HOUR), ['old']);
  assert.equal(S.nextDue(statuses), 4 * HOUR);
});

test('the run counts first tries back to the last miss, inside the sitting', () => {
  const log = [e('a', 1), e('b', 2, 'retry'), e('c', 3), e('d', 4)];
  assert.equal(S.firstTryRun(log, 0), 2);
  assert.equal(S.firstTryRun(log, 4), 1);
  assert.equal(S.danceFor({ tierUp: false, tier: 1, run: 1, result: 'first' }), 'move');
  assert.equal(S.danceFor({ tierUp: false, tier: 1, run: 3, result: 'first' }), 'two');
  assert.equal(S.danceFor({ tierUp: false, tier: 1, run: 5, result: 'first' }), 'celebrate');
  assert.equal(S.danceFor({ tierUp: true, tier: 3, run: 1, result: 'first' }), 'gold');
  assert.equal(S.danceFor({ tierUp: false, tier: 1, run: 0, result: 'shown' }), 'none');
});

test('the next new skill is the first whose prerequisites are earned', () => {
  const order = [{ id: 'a', needs: [] }, { id: 'b', needs: ['a'] }, { id: 'c', needs: [] }];
  assert.equal(S.nextNewSkill(order, new Map()), 'a');
  assert.equal(S.nextNewSkill(order, S.derive([e('a', 0, 'first', 'learn')])), 'b');
  assert.equal(S.nextNewSkill(order, S.derive(['a', 'b', 'c'].map((s) => e(s, 0, 'first', 'learn')))), null);
});

test('times in words', () => {
  assert.equal(S.inWords(0), 'now');
  assert.equal(S.inWords(30 * 60e3), '30 minutes');
  assert.equal(S.inWords(4 * HOUR), '4 hours');
  assert.equal(S.inWords(DAY), 'a day');
  assert.equal(S.inWords(3 * DAY), '3 days');
});

test('the welcome grows with the absence', () => {
  assert.equal(S.welcomeFor(10 * 60e3), 'none');
  assert.equal(S.welcomeFor(4 * HOUR), 'hours');
  assert.equal(S.welcomeFor(DAY), 'day');
  assert.equal(S.welcomeFor(3 * DAY), 'day');
  assert.equal(S.welcomeFor(7 * DAY), 'week');
  assert.equal(S.welcomeFor(30 * DAY), 'month');
  assert.equal(S.welcomeFor(400 * DAY), 'month');
});

test('a sitting after a week without an answer is a gentle one', () => {
  const log = [e('a', 0, 'first', 'learn'), e('b', DAY, 'first', 'learn')];
  assert.equal(S.gentleStart(log, { start: 3 * DAY, served: 0 }), false);
  assert.equal(S.gentleStart(log, { start: 9 * DAY, served: 0 }), true);
  // Answers given in the sitting itself do not end its gentleness.
  assert.equal(S.gentleStart([...log, e('a', 9 * DAY + 60e3)], { start: 9 * DAY, served: 1 }), true);
  assert.equal(S.gentleStart([], { start: 9 * DAY, served: 0 }), false);
});

test('a gentle sitting starts with the two tools most likely still known, then the urgent ones', () => {
  // Eight skills, due since one to eight days after gaps of one day: h is the most overdue, a the least.
  const now = 100 * DAY;
  const statuses = new Map([...'abcdefgh'].map((id, i) => [id, { tier: 1, step: 1, last: now - (i + 2) * DAY, due: now - (i + 1) * DAY, learned: 0, answers: 2 }]));
  const usual = S.counterQueue(statuses, { start: now, served: 0 }, now);
  assert.deepEqual(usual.set, ['h', 'g', 'f', 'e', 'd']);
  const gentle = S.counterQueue(statuses, { start: now, served: 0 }, now, true);
  assert.deepEqual(gentle.set, ['a', 'b', 'h', 'g', 'f']);
  assert.deepEqual([...gentle.set, ...gentle.backRoom].sort(), [...'abcdefgh']);
  // Still the usual five, never more.
  assert.equal(gentle.set.length, S.CAP);
  // After the two easy ones the sitting goes on as usual.
  statuses.delete('a');
  assert.deepEqual(S.counterQueue(statuses, { start: now, served: 1 }, now, true).set, ['b', 'h', 'g', 'f']);
  statuses.delete('b');
  assert.deepEqual(S.counterQueue(statuses, { start: now, served: 2 }, now, true).set, ['h', 'g', 'f']);
  // With a single order there is nothing to reorder.
  assert.deepEqual(S.counterQueue(new Map([['a', statuses.get('h')]]), { start: now, served: 0 }, now, true).set, ['a']);
});

test('a sitting offers new tools until it is about five things, at least one and at most three', () => {
  const sitting = (served) => ({ start: 1000, served });
  const learn = (t) => e(`s${t}`, t, 'first', 'learn');
  // Nothing at the counter: three new tools, then the sitting is done.
  assert.equal(S.newToolsLeft([], sitting(0)), 3);
  assert.equal(S.newToolsLeft([learn(1000)], sitting(0)), 2);
  assert.equal(S.newToolsLeft([learn(1000), learn(1100), learn(1200)], sitting(0)), 0);
  assert.equal(S.newToolsLeft([learn(1000), learn(1100), learn(1200), learn(1300)], sitting(0)), 0);
  // Orders come first and take their part of the five.
  assert.equal(S.newToolsLeft([], sitting(3)), 2);
  assert.equal(S.newToolsLeft([], sitting(1), 2), 2, 'orders that still wait count like orders served');
  assert.equal(S.newToolsLeft([], sitting(4)), 1);
  // A full counter still leaves one new tool, and the back room does not take it away.
  assert.equal(S.newToolsLeft([], sitting(5)), 1);
  assert.equal(S.newToolsLeft([], sitting(9)), 1);
  assert.equal(S.newToolsLeft([learn(1500)], sitting(5)), 0);
  // What was learned before this sitting does not count, and other answers never do.
  assert.equal(S.newToolsLeft([learn(10), learn(20), learn(999), e('a', 1500), e('a', 1600, 'first', 'extra')], sitting(0)), 3);
  // The next sitting offers new tools again.
  const log = [learn(1000), learn(1100), learn(1200)];
  const old = sitting(0);
  assert.equal(S.newToolsLeft(log, S.currentSitting(old, 1000 + S.SITTING_GAP - 1)), 0);
  assert.equal(S.newToolsLeft(log, S.currentSitting(old, 1000 + S.SITTING_GAP)), 3);
});
