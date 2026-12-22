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

test('silver needs a recall after a week, gold after a month', () => {
  const log = [e('a', 0, 'first', 'learn')];
  let t = 0;
  const tiers = [];
  for (const gap of [4 * HOUR, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY]) { t += gap; log.push(e('a', t)); tiers.push(S.derive(log).get('a').tier); }
  assert.deepEqual(tiers, [1, 1, 1, 2, 2, 3]);
  assert.ok(t / DAY > 61 && t / DAY < 63, 'first gold at about day 62');
});

test('practice long before the due time is recorded but does not move the ladder', () => {
  const base = [e('a', 0, 'first', 'learn'), e('a', 4 * HOUR), e('a', 4 * HOUR + DAY)];
  const before = S.derive(base).get('a');
  const after = S.derive([...base, e('a', 4 * HOUR + DAY + HOUR, 'first', 'extra')]).get('a');
  assert.equal(after.due, before.due);
  assert.equal(after.step, before.step);
  assert.equal(after.answers, before.answers + 1);
});

test('a long absence skips the steps it has already proven', () => {
  const st = S.derive([e('a', 0, 'first', 'learn'), e('a', 40 * DAY)]).get('a');
  assert.equal(st.tier, 3);
  assert.ok(st.due - st.last > 40 * DAY);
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
