// @ts-check
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// The game: Theo walks through his workshop, learns tools at the benches and
// serves orders at the counter. This file ties the parts together; the rules
// are in schedule.js, the content in content.js.

import { PLAYABLE, ORDER, CORNERS, SKILL, TEMPLATES, LESSONS, givenFor } from './content.js';
import { pickOrder, sourceFor, missingUses, visibleCode, detourNotes } from './orders.js';
import { parse, summarize, compilerWords, HINT } from './diagnostics.js';
import * as S from './schedule.js';
import { KEY, Keeper, fromBackup, replaceWith, startOver } from './save.js';
import { versionLabel, versionLine } from './version.js';
import { bugText, issueLink } from './report.js';
import { Compiler } from './compiler.js';
import { CodeView, staticCode, esc } from './editor.js';

/**
 * The row of keys below the code on a phone: the signs that are hard to reach
 * on its keyboard, and undo and redo, which it has no keys for at all.
 */
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5 4 9.5 8.5 14"/><path d="M4.5 9.5h9.5a5.2 5.2 0 0 1 0 10.4h-3.5"/></svg>';
const SIGNS = `<div class="symbols" id="symbols">${[...'^[]:()<>{}"_=;*&'].map((c) => `<button type="button" tabindex="-1" data-ch="${esc(c).replace(/"/g, '&quot;')}">${esc(c)}</button>`).join('')}<span class="edits">${
  ['undo', 'redo'].map((what) => `<button type="button" tabindex="-1" class="off ${what}" data-edit="${what}" aria-label="${what}" aria-disabled="true">${ARROW}</button>`).join('')}</span></div>`;
/** The undo and redo keys are pale while there is nothing to take back or to make again. */
function showEdits() {
  if (sheet?.kind !== 'order' && sheet?.kind !== 'project') return;
  const h = sheet.view.history;
  for (const [what, can] of /** @type {const} */ ([['undo', h.past.length > 1], ['redo', h.future.length > 0]])) {
    const b = document.querySelector(`#symbols [data-edit=${what}]`);
    b?.classList.toggle('off', !can);
    b?.setAttribute('aria-disabled', String(!can));
  }
}
document.addEventListener('edits', showEdits);
import { Theo, danceMoves, TRICKS, pickTrick, trickPause } from './theo.js';
import { Mouse, mousePause } from './mouse.js';
import { Dog, dogPause, dogFirstPause, pickOuting, DOG_RANGE } from './dog.js';
import { Welcome } from './welcome.js';
import { PLACES, FLOOR, W, H, WORLD, MIN_X, MAX_X, BED_X, PASSAGE_X, placeAt, drawWorkshop, drawWall, drawPointer, cardSvg, cardParts } from './world.js';
import { ROOM_W, ROOM_MIN, ROOM_MAX, ROOM_START, ROOM_ENTER, DOORWAY, STANDS, standAt, drawRoom, drawRoomWall } from './room.js';
import { PROJECTS, PROJECT, stateOf, sourceFor as projectSource, judge, TEST_BASE } from './projects.js';

/** @param {string} id */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const TIER_WORD = ['not learned yet', 'bronze', 'silver', 'gold'];
const FORM_WORD = { write: 'Write', fill: 'Fill in', predict: 'Predict', fix: 'Repair' };
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const params = new URLSearchParams(location.search);

// A phone has no keyboard for walking and no Ctrl key: there every key hint is
// a button, and Theo walks to where the player taps. ?touch shows that on a desktop.
const touch = window.matchMedia('(pointer: coarse)').matches || params.has('touch');
document.documentElement.classList.toggle('touch', touch);
/** The upright layout of a phone: see the end of style.css. */
const narrow = window.matchMedia('(max-width: 700px)');
/**
 * A key hint that is also a button.
 * @param {string} act a name in ACTS @param {string} key @param {string} label @param {boolean} [main]
 */
const K = (act, key, label, main = false) => `<button type="button" tabindex="-1" class="k${main ? ' main' : ''}" data-act="${act}"><kbd>${key}</kbd> ${label}</button>`;
/** The page about the licence, the source code and the player's data. */
const ABOUT = 'about.html';
/**
 * The about page is shown over the game, in a frame. It is a page of its own,
 * so that it can be read and linked without the game; but going to it and
 * coming back loaded the whole game again, and closing it took a second.
 * @type {{ box: HTMLElement, frame: HTMLIFrameElement, before: Element | null } | null}
 */
let about = null;
const aboutOpen = () => !!about && !about.box.hidden;
function openAbout() {
  if (aboutOpen()) return;
  if (!about) {
    const box = document.createElement('div');
    box.id = 'about';
    const frame = document.createElement('iframe');
    frame.title = 'About The Reflection Workshop';
    frame.src = ABOUT;
    box.append(frame);
    document.body.append(box);
    about = { box, frame, before: null };
    // A licence text that was opened from the about page has no keys of its own: Esc closes from there too.
    frame.addEventListener('load', () => {
      try {
        const inside = frame.contentWindow;
        if (aboutOpen()) inside?.focus();
        if (inside && !inside.location.pathname.endsWith(`/${ABOUT}`)) inside.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeAbout(); } });
      } catch { /* a page from elsewhere: it has its own way back */ }
    });
  }
  about.before = document.activeElement;
  about.box.hidden = false;
  // The keys go to the page in the frame, and Enter is "back to the game", as when the page is opened on its own.
  try {
    about.frame.contentWindow?.focus();
    about.frame.contentDocument?.getElementById('back')?.focus();
  } catch { /* not loaded yet: the page takes the keys itself when it is */ }
  down.clear();
}
function closeAbout() {
  if (!about || about.box.hidden) return;
  about.box.hidden = true;
  // The next time it opens at its start, whatever was read in it last.
  try {
    const inside = about.frame.contentWindow;
    if (inside && !inside.location.pathname.endsWith(`/${ABOUT}`)) about.frame.src = ABOUT;
    else inside?.scrollTo(0, 0);
  } catch { about.frame.src = ABOUT; }
  window.focus();
  if (about.before instanceof HTMLElement && about.before.isConnected) about.before.focus(); else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
// The about page says when it is to be closed: its own Esc, and its link back to the game.
window.addEventListener('message', (e) => {
  if (e.origin === location.origin && about && e.source === about.frame.contentWindow && e.data === 'workshop: close about') closeAbout();
});
/** Pages the offline copy keeps although the game itself does not load them. */
const LEGAL = [ABOUT, '../LICENSE.txt', '../spike/web/licenses.html', 'fonts/PatrickHand-OFL.txt', 'fonts/JetBrainsMono-OFL.txt'];
const WALK = '<span class="keys-only"><kbd>A</kbd> <kbd>D</kbd> walk</span><span class="touch-only">Tap there.</span>';

// ---------------------------------------------------------------- the save
// The game can be open in several tabs, and all of them store in the same
// place. The keeper takes in what another tab has stored before this tab
// writes, so that no tab overwrites newer progress with its older copy.
const keeper = new Keeper(localStorage, Date.now());
const save = keeper.save;
const now = () => Date.now() + save.clockOffset;
/**
 * What is stored is another game, or the save of a newer version of the game:
 * the progress was deleted or loaded from a file in another tab, or another
 * tab runs a newer game. This tab starts again from what is stored.
 */
let restarting = false;
function restart() {
  if (restarting) return;
  restarting = true;
  location.reload();
}
function persist() {
  if (restarting) return;
  save.lastVisit = now();
  if (keeper.store(Date.now()) === 'other') restart();
}
/** Takes in what another tab has stored. */
function syncTabs() {
  if (restarting) return;
  const what = keeper.sync(Date.now());
  if (what === 'other') restart();
  else if (what === 'changed' && mode === 'walk') refresh();
}
window.addEventListener('storage', (e) => {
  if (e.storageArea !== localStorage || (e.key !== null && e.key !== KEY) || keeper.frozen) return;
  // Gone: the progress was deleted in another tab. This tab must not write it back.
  if (e.newValue === null) restart(); else syncTabs();
});
// A tab that slept may have missed that: it looks again when it is looked at.
window.addEventListener('focus', syncTabs);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncTabs(); });

/** Everything that follows from the save at this moment. */
function look() {
  const t = now();
  const statuses = S.derive(save.log);
  const sitting = S.currentSitting(save.sitting, t);
  const queue = S.counterQueue(statuses, sitting, t, S.gentleStart(save.log, sitting));
  const nextId = S.nextNewSkill(PLAYABLE, statuses);
  const next = nextId ? SKILL.get(nextId) ?? null : null;
  // A sitting has an end: so many new tools and no more. `offer` is the tool a bench offers now.
  const newLeft = next ? S.newToolsLeft(save.log, sitting, queue.set.length) : 0;
  const offer = newLeft > 0 ? next : null;
  // Done for now: this sitting has begun, and neither the counter nor a bench has anything left.
  const closed = sitting === save.sitting && queue.set.length === 0 && !offer;
  // When there is something again: with the next sitting, or, if every tool is learned, with the next order.
  const end = sitting.start + S.SITTING_GAP, due = S.nextDue(statuses);
  const opens = next || queue.backRoom.length || due === null ? end : sitting.served < S.CAP ? due : Math.max(due, end);
  return { t, statuses, sitting, queue, next, offer, newLeft, closed, opens };
}

// Safari deletes what a website has stored after seven days of use without a
// visit to the site, unless the site was added to the Dock as a web app.
const ua = navigator.userAgent;
const safari = /Safari\//.test(ua) && !/Chrom(e|ium)\/|Firefox\/|Edg\//.test(ua);
const asApp = window.matchMedia('(display-mode: standalone)').matches;
/** Asks the browser not to clear the saved progress when space runs short. */
function keepStorage() {
  // Firefox would ask the player with a dialog; the other browsers decide silently.
  if (!/Firefox\//.test(ua)) navigator.storage?.persist?.().catch(() => {});
}

// ------------------------------------------------------------------ pieces
// The layers of the stage: the long workshop with Theo in it, which moves under
// the view; the tool wall, which stays; signs at the edges. Made here, so that
// this file does not depend on a page that a browser may still have kept.
$('stage').innerHTML = '<g id="world"><g id="scene"></g><g id="dog-layers" pointer-events="none"><g id="bed"></g><g id="dog"></g><g id="bed-rim"></g><g id="ball"></g></g><g id="mouse" pointer-events="none"></g><g id="theo"></g></g><g id="wall-art"></g><g id="pointers"></g>';
$('board').innerHTML = '<use href="#wall-art"/>';
const compiler = new Compiler();
const theo = new Theo($('theo'), { x: 0, y: FLOOR + 10, h: 128 });
const big = new Theo($('theo-big'), { x: 150, y: 216, h: 112 });
/** The mouse runs along the foot of the wall: in front of the benches, behind Theo. */
const mouse = new Mouse($('mouse'), FLOOR + 3);
/** The old dog has his bed beside the counter. He walks where the mouse runs: behind Theo. */
const dog = new Dog({ bed: $('bed'), dog: $('dog'), rim: $('bed-rim'), ball: $('ball') }, { bedX: BED_X, ground: FLOOR + 2, from: 30, to: WORLD - 30 });
/** Where Theo stands when the game opens, and where he comes in from: outside the view, on the left. */
const START_X = PLACES[1].x - 70, ENTER_X = -64;
let theoX = START_X;
/** Where a tap sends Theo, whether he uses the place when he gets there, and what he does there otherwise. @type {{ x: number, use: boolean, then?: () => void } | null} */
let goal = null;
/** @type {'walk' | 'sheet' | 'wall'} */
let mode = 'walk';
const held = new Set();
/** Every key that is down now, and those that were down when a sheet opened and have not been let go since. @type {Set<string>} */
const down = new Set();
/** @type {Set<string>} */
const stale = new Set();
let danced = 0;

// ------------------------------------------------------------ the two rooms
// Theo is in the workshop, or in the project room to the left of it. They are
// two scenes: when he walks out of one, it goes and the other one comes.
/** @type {'shop' | 'room'} */
let scene = 'shop';
/** Set while one room goes and the other one comes. */
let switching = false;
const inRoom = () => scene === 'room';
/** Up to here, at the left end of the workshop, Theo stands in the passage to the project room. */
const PASSAGE_END = PASSAGE_X + 60;
/** How long the room is that Theo is in, and how far he can go in it. */
const bounds = () => (inRoom() ? { w: ROOM_W, min: ROOM_MIN, max: ROOM_MAX } : { w: WORLD, min: MIN_X, max: MAX_X });
/** What Theo stands at, as one word. The prompt is renewed when it changes. */
function spot() {
  if (inRoom()) return standAt(theoX)?.id ?? (theoX >= DOORWAY ? 'doorway' : null);
  return placeAt(theoX)?.id ?? (theoX < PASSAGE_END ? 'passage' : null);
}
const TITLES = { shop: $('title').innerHTML, room: 'The Project <br>Room<small>of the Reflection Workshop</small>' };

/** How each project stands in the room. The room asks the learning one thing only: how many tools Theo has. */
function projectStates() {
  const tools = look().statuses.size;
  /** @type {Record<string, ReturnType<typeof stateOf>>} */
  const states = {};
  for (const p of PROJECTS) states[p.id] = stateOf(p, tools, save.projects[p.id]);
  return states;
}

/** Theo walks out of one room and into the other. @param {'shop' | 'room'} to */
function go(to) {
  if (switching || scene === to || mode !== 'walk') return;
  switching = true;
  endWelcome();
  goal = null;
  const swap = () => {
    scene = to;
    switching = false;
    $('app').classList.toggle('room', to === 'room');
    document.documentElement.classList.toggle('room', to === 'room');   // on a phone the page shows around the game
    $('app').classList.remove('fading');
    $('title').innerHTML = TITLES[to];
    $('stage').setAttribute('aria-label', to === 'room' ? 'The project room' : 'The workshop');
    $('board').setAttribute('aria-label', to === 'room' ? 'The wall of the project room' : 'Your tool wall');
    // The dog and the mouse live in the workshop.
    for (const id of ['dog-layers', 'mouse']) $(id).style.display = to === 'room' ? 'none' : '';
    mouse.stop();
    theo.watch = 0;
    theoX = to === 'room' ? ROOM_ENTER : ENTER_X;
    goal = { x: to === 'room' ? ROOM_START : PASSAGE_END + 14, use: false };
    cam = NaN;
    refresh();
    showKeys();
    lastPlace = spot();
    if (to === 'shop') greetIfOwed();
  };
  if (calm.matches) swap();
  else { $('app').classList.add('fading'); window.setTimeout(swap, 230); }
}
/** Sends Theo to the way out of the room he is in. */
function leave() {
  if (mode !== 'walk' || switching) return;
  goal = inRoom() ? { x: ROOM_MAX, use: false, then: () => go('shop') } : { x: MIN_X, use: false, then: () => go('room') };
}

function refreshRoom() {
  const states = projectStates();
  $('scene').innerHTML = drawRoom({ states });
  $('wall-art').innerHTML = drawRoomWall();
  targets = [{ what: 'shop', x: ROOM_W - 44 }];
  // Where the view is narrower than the room: a sign to the project that waits, or to the last one that is open.
  const open = STANDS.filter((q) => states[q.id] !== 'locked');
  const next = open.find((q) => states[q.id] !== 'done') ?? open.at(-1);
  if (next) targets.push({ what: 'stand', x: next.x });
  pointersShown = '';
  placeTheo();
  showPrompt();
  showStatus();
}

function showRoomPrompt() {
  const tools = look().statuses.size;
  const stand = standAt(theoX);
  const p = stand ? PROJECT.get(stand.id) : undefined;
  const have = tools ? `You have ${tools === 1 ? 'one tool' : `${tools} tools`}.` : 'You have none yet.';
  let html;
  if (!p) {
    if (theoX >= DOORWAY) html = `<b>The doorway.</b> The workshop is to the right. ${K('leave', 'D', 'go back', true)}`;
    else if (tools < PROJECTS[0].after) html = `<b>The project room.</b> The first project opens when you have ${PROJECTS[0].after} tools. ${have} <span class="keys-only"><kbd>A</kbd> <kbd>D</kbd> walk</span>`;
    else html = `<b>The project room.</b> What you write here stays exactly as you leave it, and counts for nothing in the workshop. ${WALK.replace('Tap there.', 'Tap a project.')}`;
  } else {
    const state = stateOf(p, tools, save.projects[p.id]);
    if (state === 'locked') html = `<b>${esc(p.title)}.</b> Still under its dust sheet. It opens when you have ${p.after} tools. ${have}`;
    else if (state === 'done') html = `<b>${esc(p.title)}.</b> Finished. ${K('use', 'Enter', 'open it again')}`;
    else html = `<b>${esc(p.title)}.</b> ${esc(p.job)}. ${K('use', 'Enter', state === 'new' ? 'begin' : 'go on', true)}`;
  }
  $('prompt').innerHTML = html;
}

// ------------------------------------------------------------- the workshop
function refresh() {
  if (inRoom()) { refreshRoom(); return; }
  const v = look();
  /** @type {Record<string, { id: string, tier: number }[]>} */
  const toolsAt = {};
  for (const s of PLAYABLE) { const st = v.statuses.get(s.id); if (st) (toolsAt[s.area] ??= []).push({ id: s.id, tier: st.tier }); }
  const scene = {
    cards: PLAYABLE.map((s) => ({ id: s.id, tier: v.statuses.get(s.id)?.tier ?? 0 })),
    newAt: v.offer && v.queue.set.length === 0 ? v.offer.area : null,
    newTool: v.offer && v.queue.set.length === 0 ? v.offer.id : null,
    closed: v.closed,
    orders: v.queue.set.length,
    backRoom: v.queue.backRoom.length,
    toolsAt,
    project: Object.values(projectStates()).some((st) => st === 'new' || st === 'begun'),
  };
  $('scene').innerHTML = drawWorkshop(scene);
  $('wall-art').innerHTML = drawWall(scene.cards);
  // What may be out of sight: the bench with the new tool, the counter with its orders.
  targets = [];
  if (scene.orders) targets.push({ what: 'orders', x: PLACES[0].x });
  const newPlace = PLACES.find((p) => p.id === scene.newAt);
  if (newPlace) targets.push({ what: 'new', x: newPlace.x });
  // No sign points to the project room: it is for spare time, not part of a day's ten minutes.
  pointersShown = '';
  placeTheo();
  showPrompt();
  showStatus();
}

/** How often "back in ..." reads. @param {number} ms */
const backIn = (ms) => (ms <= 0 ? 'now' : `in ${S.inWords(ms)}`);

/**
 * What is in reach glows: the tools of the bench Theo stands at, the orders at the counter.
 * Somebody who walks past sees where a key would do something, before reading the line at the bottom.
 */
function showReach() {
  const here = inRoom() ? null : placeAt(theoX)?.id ?? null;
  for (const g of $('scene').querySelectorAll('.glow')) g.classList.toggle('on', /** @type {SVGElement} */ (g).dataset.at === here);
}

function showPrompt() {
  showReach();
  if (inRoom()) { showRoomPrompt(); return; }
  // The dog waits with his ball: that comes first, it does not take long.
  if (dog.wants) { $('prompt').innerHTML = `The dog has brought you his ball. ${K('ball', 'B', 'throw it', true)}`; return; }
  const v = look();
  const place = placeAt(theoX);
  const orders = v.queue.set.length, back = v.queue.backRoom.length;
  let html = '';
  if (!place) {
    if (theoX < PASSAGE_END) html = `<b>The passage.</b> The project room is to the left. ${K('leave', 'A', 'go in', true)}`;
    else if (orders) html = `${orders === 1 ? 'An order waits' : `${orders} orders wait`} at the counter. ${WALK}`;
    else if (v.offer) html = `A new tool waits at ${placeName(v.offer.area)}. ${WALK}`;
    else if (v.closed) html = `Done for now. The workshop opens again ${backIn(v.opens - v.t)}.`;
    else html = `All is quiet. You have every tool${PLAYABLE.length < ORDER.length ? ' that is built so far' : ''}. ${WALK}`;
  } else if (place.id === 'counter') {
    if (orders) html = `<b>The counter.</b> ${orders === 1 ? 'One order waits' : `${orders} orders wait`}. ${K('use', 'Enter', 'serve', true)}`;
    else if (back) html = `<b>The counter.</b> This sitting is done. ${back === 1 ? 'One older order waits' : `${back} older orders wait`} in the back room. ${K('use', 'Enter', 'take one')}`;
    else if (v.closed) html = `<b>The counter.</b> Done for now. The workshop opens again ${backIn(v.opens - v.t)}.`;
    else {
      const due = S.nextDue(v.statuses);
      html = due === null ? '<b>The counter.</b> No orders yet. Learn a tool at a bench, and customers will come.'
        : `<b>The counter.</b> No orders. The next one comes ${backIn(due - v.t)}.`;
    }
  } else {
    const earned = PLAYABLE.filter((s) => s.area === place.corner && v.statuses.has(s.id)).length;
    const practise = earned ? ` ${K('practise', 'P', 'practise')}` : '';
    if (v.offer && v.offer.area === place.corner) {
      html = orders ? `<b>${place.name}.</b> A new tool waits here, but first the orders at the counter.${practise}`
        : `<b>${place.name}.</b> New tool: ${esc(v.offer.title)}. ${K('use', 'Enter', 'learn it', true)}${practise}`;
    } else if (v.next && v.next.area === place.corner) html = `<b>${place.name}.</b> The next tool here waits for the next sitting.${practise}`;
    else if (earned) html = `<b>${place.name}.</b> ${earned === 1 ? 'One tool' : `${earned} tools`} of yours. ${K('practise', 'P', 'practise')}`;
    else html = `<b>${place.name}.</b> Nothing to do here yet.`;
  }
  $('prompt').innerHTML = html;
}

/** @param {string} corner */
function placeName(corner) {
  const p = PLACES.find((q) => q.corner === corner);
  return p ? p.name.replace(/^The /, 'the ').replace(/^Wands/, 'wands') : 'a bench';
}

function showStatus() {
  const lines = [];
  if (compiler.state === 'loading') lines.push('the compiler is warming up…');
  if (compiler.state === 'failed') lines.push('<span class="warn">the compiler did not load</span>');
  if (save.clockOffset) {
    const d = Math.floor(save.clockOffset / S.DAY), h = Math.round((save.clockOffset % S.DAY) / S.HOUR);
    lines.push(`test clock <br><span class="nowrap">+${d ? `${d} d ` : ''}${h || !d ? `${h} h` : ''}</span>`);
  }
  if (keeper.problem) lines.push(`<span class="warn">${esc(keeper.problem)}</span>`);
  $('status').innerHTML = lines.join('<br>');
}

/** The legend of keys. The keys of the test clock are in it only when that clock is switched on. */
function showKeys() {
  // The project room has no tool wall, and no dog to wake.
  if (inRoom()) {
    $('keys').innerHTML = `<span class="keys-only"><kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd> walk · <kbd>W</kbd> or <kbd>Enter</kbd> use · </span>${K('about', 'I', 'about')}`;
    return;
  }
  $('keys').innerHTML = `<span class="keys-only"><kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd> walk · <kbd>W</kbd> or <kbd>Enter</kbd> use · </span>${K('wall', 'T', 'tool wall')} · ${K('about', 'I', 'about')}`
    + (save.testing ? `<br><span class="testing">test clock: ${K('h4', 'H', '4 hours')} · ${K('day', 'J', 'a day')} · ${K('week', 'K', 'a week')} later · ${K('dog', 'G', 'wake the dog')}</span>` : '');
}
showKeys();

// The fonts are fetched early, but a browser makes a font ready only when
// text first needs it. Until then that text is invisible, and the first use
// of the bold code font is the ^^ of the first lesson. So ask for all now.
for (const font of ['400 1em "JetBrains Mono"', '700 1em "JetBrains Mono"', '400 1em "Patrick Hand"', '700 1em "Patrick Hand"']) document.fonts?.load(font).catch(() => {});

// The version, in a corner of the screen beside the link to the game's page
// on GitHub. A click on that link must not leave it holding the keyboard.
// The page the browser kept can be older than this file (each file is renewed
// on its own): then the corner is made here, without the link.
if (!document.getElementById('version')) {
  const el = document.createElement('div');
  el.id = 'corner';
  el.innerHTML = '<span id="version"></span>';
  $('app').append(el);
}
$('version').textContent = versionLabel();
document.getElementById('report')?.addEventListener('click', (e) => /** @type {HTMLElement} */ (e.currentTarget).blur());
// The place for the card of a new tool, above Theo on the sheet of its lesson.
{
  const el = document.createElement('div');
  el.id = 'symbol';
  $('big').before(el);
}

let toastTimer = 0;
/** @param {string} html @param {number} [ms] */
function toast(html, ms = 3200) {
  const el = $('toast');
  el.innerHTML = html;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { el.hidden = true; }, ms);
}

// --------------------------------------------------------------- coming back
// The workshop greets Theo when he comes back, the warmer the longer he was
// away. Nothing counts the days, and nothing here speaks of work that piled up.
const welcome = new Welcome($('wall-art'), $('world'), $('theo'));
const GREETING = {
  none: '', hours: '',
  day: 'Welcome back, Theo.',
  week: 'Welcome back, Theo. Your tools are glad to see you.',
  month: 'Welcome back, Theo! The whole workshop is glad to see you.',
};
/** What Theo does himself: nothing, a wave of the eyebrows, a jump, the long dance. @type {Record<string, string[]>} */
const THEO_GREETS = { none: [], hours: [], day: ['browWave'], week: ['browWave', 'jump'], month: ['jump', 'wiggle', 'spin', 'browWave'] };
/** Theo's part of a welcome, kept until he has come in. @type {string[] | null} */
let onArrival = null;
let greetDance = false;
/** A welcome that is owed: Theo came back while a sheet or the list of tools was open. */
let owedAway = 0;
/** Time that the test clock has let pass since the last answer. */
let pretended = 0;

/**
 * @param {number} away milliseconds since Theo was last here
 * @param {boolean} [enter] Theo comes in from outside
 * @returns {string} the words of the welcome; empty if there are none
 */
function greet(away, enter = false) {
  const kind = S.welcomeFor(away);
  if (kind === 'none') return '';
  if (mode !== 'walk' || inRoom()) { owedAway = Math.max(owedAway, away); return ''; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return GREETING[kind];
  const v = look();
  const benches = PLACES.filter((p) => p.corner && PLAYABLE.some((s) => s.area === p.corner && v.statuses.has(s.id))).map((p) => p.x);
  endWelcome();
  welcome.start(kind, benches);
  // The dog is glad too: his tail thumps, and after a long absence he gets up and comes.
  dog.greet(kind === 'week' || kind === 'month');
  if (enter) {
    theoX = ENTER_X;
    goal = { x: START_X, use: false };
    onArrival = THEO_GREETS[kind];
    placeTheo();
  } else theoGreets(THEO_GREETS[kind]);
  return GREETING[kind];
}
/** @param {string[]} moves */
function theoGreets(moves) {
  if (!moves.length) return;
  greetDance = true;
  theo.play(moves, () => { greetDance = false; });
}
/** Any key or tap ends a welcome at once. */
function endWelcome() {
  welcome.stop();
  onArrival = null;
  if (greetDance) { greetDance = false; theo.play([]); }
}
/** The welcome that could not be shown while a sheet or the list of tools was open. */
function greetIfOwed() {
  if (!owedAway) return false;
  const away = owedAway;
  owedAway = 0;
  const hello = greet(away);
  if (hello) toast(hello, 4200);
  return true;
}

/** Enter at a place. */
function use() {
  if (inRoom()) {
    const stand = standAt(theoX), p = stand ? PROJECT.get(stand.id) : undefined;
    if (p && stateOf(p, look().statuses.size, save.projects[p.id]) !== 'locked') openProject(p.id);
    return;
  }
  const v = look();
  const place = placeAt(theoX);
  if (!place) return;
  if (place.id === 'counter') {
    if (v.queue.set.length) {
      const [first, ...rest] = v.queue.set;
      openOrder(first, 'order', { rest, index: 1, total: v.queue.set.length, firsts: 0 });
    } else if (v.queue.backRoom.length) {
      openOrder(v.queue.backRoom[0], 'order', { rest: [], index: 0, total: 0, firsts: 0 });
    }
    return;
  }
  if (v.offer && v.offer.area === place.corner && v.queue.set.length === 0) openLesson(v.offer.id);
}

/** P at a bench: one more order for a tool of this corner, outside the schedule. */
function practise() {
  if (inRoom()) return;
  const v = look();
  const place = placeAt(theoX);
  if (!place || !place.corner) return;
  const mine = PLAYABLE.filter((s) => s.area === place.corner && v.statuses.has(s.id));
  if (!mine.length) return;
  // With several tools the player chooses. The one that was answered least often is picked first.
  const least = [...mine].sort((a, b) => (save.asked[a.id] ?? 0) - (save.asked[b.id] ?? 0))[0];
  if (mine.length === 1) openOrder(least.id, 'extra', { rest: [], index: 0, total: 0, firsts: 0 });
  else openBench(place, mine, least.id);
}

/**
 * The test clock is hidden. 15 taps on the sign of the counter within 20
 * seconds switch it on, and it stays on: that is part of the save.
 */
const SIGN_TAPS = 15, SIGN_TIME = 20e3;
/** @type {number[]} */
let signTaps = [];
function signTap() {
  if (save.testing) return;
  const t = performance.now();
  signTaps = signTaps.filter((u) => t - u < SIGN_TIME);
  signTaps.push(t);
  if (signTaps.length < SIGN_TAPS) return;
  signTaps = [];
  save.testing = true;
  persist();
  showKeys();
  toast(`The test clock is switched on, and stays on. <span class="keys-only"><kbd>H</kbd> <kbd>J</kbd> <kbd>K</kbd> let time pass.</span><span class="touch-only">The buttons at the bottom let time pass.</span>`, 5000);
}

/** The test keys: let time pass. @param {number} ms */
function later(ms) {
  if (!save.testing) return;
  save.clockOffset += ms;
  pretended += ms;
  persist();
  refresh();
  const v = look();
  // Time that passes on the test clock is time away: the workshop greets Theo
  // as it would after that long, counted from the last answer.
  const hello = greet(pretended);
  const orders = v.queue.set.length ? `${v.queue.set.length === 1 ? 'An order waits' : `${v.queue.set.length} orders wait`} at the counter.` : 'No orders yet.';
  toast(`${S.inWords(ms)[0].toUpperCase()}${S.inWords(ms).slice(1)} later. ${hello || orders}`, hello ? 4200 : 2200);
}

// ----------------------------------------------------------------- the sheet
/**
 * @typedef {{ rest: string[], index: number, total: number, firsts: number }} Run  the orders of a set at the counter
 * @typedef {{ kind: 'lesson', skill: string, from: 'bench' | 'wall' } | { kind: 'intro' } | {
 *   kind: 'order', skill: string, why: 'learn' | 'order' | 'extra', order: import('./orders.js').Order, view: CodeView,
 *   attempts: number, hints: number, shown: boolean, lesson: boolean, state: 'typing' | 'compiling' | 'reading' | 'done',
 *   doneAt: number, run: Run, solved: boolean, said: string, words: boolean } | {
 *   kind: 'project', project: import('./projects.js').Project, view: CodeView, state: 'typing' | 'compiling', sample: boolean, finished: boolean,
 *   last: { source: string, output: string } | null, said: string, words: boolean }} Sheet
 * said: what the compiler said about the last compile that failed, in its own words; words: whether that is in view.
 * lesson: the lesson was looked up during this order. state 'reading': it is in view right now.
 * solved: the order is done and counted. If it is in state 'typing' all the same, other answers are being tried: they count for nothing.
 */
/** @type {Sheet | null} */
let sheet = null;

/** @param {string} html */
function showSheet(html) {
  endWelcome();
  mode = 'sheet';
  held.clear();
  for (const code of down) stale.add(code);
  $('slip').classList.remove('long');
  $('slip').innerHTML = html;
  $('slip').scrollTop = 0;
  $('caption').innerHTML = '';
  $('symbol').innerHTML = '';
  $('sheet').hidden = false;
  $('sheet').classList.remove('done', 'project');
  $('sheet').scrollTop = 0;
  big.gold = false;
  big.play([]);
  big.setLoop('idle');
}

function closeSheet() {
  sheet = null;
  mode = 'walk';
  $('sheet').hidden = true;
  theo.setLoop('idle');
  refresh();
}

function openIntro() {
  sheet = { kind: 'intro' };
  showSheet(`
    <header><span class="form f-new">Welcome</span><span class="what"></span></header>
    <h1>You are Theo. This is your workshop.</h1>
    <div class="lesson">
      <p>Here you learn the tools of C++26 reflection, one at a time, by using them. A real compiler checks everything you type.</p>
      <p>At a <b>bench</b> you learn a new tool. Later, customers bring <b>orders</b> to the counter that need the tools you know: first after a few hours, then after a day, then after longer and longer breaks. That is how the tools stay with you.</p>
      <p>Ten minutes a day are enough: five in the morning, five after lunch. <span class="keys-only">Everything is played on the keyboard, and everything stays in this browser.</span><span class="touch-only">Everything stays in this browser; nothing is sent anywhere.</span></p>
      <p class="early">${PLAYABLE.length < ORDER.length ? `This is an early version: ${PLAYABLE.length} of the ${ORDER.length} planned tools can be learned so far. The tool wall lists the rest.` : `This is an early version. All ${ORDER.length} tools can be learned.`}</p>
      <p class="early">No data about you is collected or stored: no account, no cookies, no tracking. Free software under the GNU General Public License, without any warranty. ${K('about', 'I', 'your data, licence, source code')}</p>
    </div>
    <footer>${K('onward', 'Enter', 'into the workshop', true)}<span>Played before? ${K('load', 'L', 'load your progress from a file')} <span id="backup-note"></span></span></footer>`);
  big.play(['browWave', 'browWave']);
}

/** "a cabinet with a sign: namespace", with what it stands for in bold. @param {string} text */
function describe(text) {
  const i = text.indexOf(': ');
  return i < 0 ? esc(text) : `${esc(text.slice(0, i))}: <b>${esc(text.slice(i + 2))}</b>`;
}

/**
 * The lesson of a tool: at its bench when the tool is new, or from the tool
 * wall for any tool Theo has.
 * @param {string} id
 * @param {'bench' | 'wall'} [from]
 */
function openLesson(id, from = 'bench') {
  const skill = /** @type {NonNullable<ReturnType<typeof SKILL.get>>} */ (SKILL.get(id));
  // A look while an order for the tool waits counts, as it does during the order.
  const st = from === 'wall' ? look().statuses.get(id) : undefined;
  const costs = !!st && st.due <= now();
  if (costs) { save.looked[id] = now(); persist(); }
  sheet = { kind: 'lesson', skill: id, from };
  const given = givenFor(skill.code);
  const keys = from === 'wall'
    ? `${K('onward', 'Enter', 'back to the tool wall', true)}${K('tryIt', 'P', 'practise it')}`
    : `${K('onward', 'Enter', 'try it', true)}${K('away', 'Esc', 'step away')}`;
  showSheet(`
    <header><span class="form f-new">${from === 'wall' ? 'The lesson' : 'New tool'}</span><span class="what">${esc(placeName(skill.area))}</span><span class="count">${skill.since ? `since ${esc(skill.since)}` : ''}</span></header>
    <h1>${esc(skill.title)}</h1>
    ${costs ? '<div class="hint-label">An order for this tool is waiting. You looked the lesson up, so that order comes back tomorrow.</div>' : ''}
    <div class="lesson">${LESSONS[id].map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    ${given ? `<div class="given-label">The example takes these as given:</div><div class="code given">${staticCode(given)}</div>` : ''}
    <div class="code static">${staticCode(skill.code)}</div>
    <footer>${keys}<span class="more keys-only"><kbd>↑</kbd> <kbd>↓</kbd> scroll the lesson</span></footer>`);
  showCard(id);
  big.setLoop('think');
}

/** Beside a lesson: the card that the tool is on the wall, large, and what is to be seen on it. @param {string} id */
function showCard(id) {
  const parts = cardParts(id);
  $('symbol').innerHTML = `<div class="sym-label">Its card on your tool wall</div>${cardSvg(id, 1, 150)}
    <ul>${parts.map((p) => `<li>${p.svg}<span>${describe(p.text)}</span></li>`).join('')}</ul>`;
  // A lesson that is taller than the sheet: its keys stay in view.
  $('slip').classList.toggle('long', !narrow.matches && $('slip').scrollHeight > $('slip').clientHeight + 2);
}

/**
 * @param {string} id
 * @param {'learn' | 'order' | 'extra'} why
 * @param {Run} run
 */
function openOrder(id, why, run) {
  const skill = /** @type {NonNullable<ReturnType<typeof SKILL.get>>} */ (SKILL.get(id));
  const order = pickOrder(id, TEMPLATES[id], save.asked[id] ?? 0, save.recent[id], Math.random);
  const count = why === 'learn' ? 'first try with the new tool' : why === 'extra' ? 'practice' : run.total ? `order ${run.index} of ${run.total}` : 'from the back room';
  showSheet(`
    <header><span class="form f-${order.form}">${FORM_WORD[order.form]}</span><span class="what">${esc(skill.title)}</span><span class="count">${count}</span></header>
    <p class="ask">${esc(order.ask)}</p>
    <div class="code" id="code"></div>
    ${SIGNS}
    <div class="verdict" id="verdict"></div>
    <div class="details" id="details" hidden></div>
    <div id="words" hidden></div>
    <div class="hints" id="hints"></div>
    <footer id="foot"></footer>`);
  const view = new CodeView($('code'), order, { onSubmit: submit, onChange: () => {} });
  sheet = { kind: 'order', skill: id, why, order, view, attempts: 0, hints: 0, shown: false, lesson: why !== 'learn' && id in save.looked, state: 'typing', doneAt: 0, run, solved: false, said: '', words: false };
  foot();
  view.focus();
}

function foot() {
  const mac = /Mac/.test(navigator.platform);
  if (sheet?.kind === 'project') {
    const done = !!save.projects[sheet.project.id]?.done;
    $('foot').innerHTML = K('submit', mac ? '⌘ Enter' : 'Ctrl Enter', 'compile and test', true)
      + (done ? K('sample', 'Ctrl S', sheet.sample ? 'hide the sample solution' : 'a sample solution') : '') + K('away', 'Esc', 'back to the room');
    return;
  }
  if (!sheet || sheet.kind !== 'order') return;
  const o = sheet;
  const compileKey = o.order.multiline ? (mac ? '⌘ Enter' : 'Ctrl Enter') : 'Enter';
  const onwards = o.run.rest.length ? 'next order' : 'back to the workshop';
  if (o.state === 'done') {
    $('foot').innerHTML = K('onward', 'Enter', onwards, true) + K('again', 'E', 'try another answer');
    return;
  }
  // Solved, and trying what else would compile: nothing but compiling and going on.
  if (o.solved) {
    $('foot').innerHTML = K('submit', compileKey, 'compile again', true) + K('onward', 'Esc', onwards);
    return;
  }
  const next = o.hints < o.order.hints.length ? ['a nudge', 'the name of the tool'][o.hints] ?? 'a hint' : o.shown ? null : 'the solution';
  // What the look into the lesson costs is said before it is taken.
  const price = lessonCosts(o) && !o.lesson && !o.shown ? ' <span class="price">(the order then comes back tomorrow)</span>' : '';
  $('foot').innerHTML = K('submit', compileKey, 'compile', true)
    + (next ? K('hint', 'Ctrl H', next) : '') + (lessonOffered(o) ? K('lesson', 'Ctrl L', `the lesson${price}`) : '') + K('away', 'Esc', 'step away');
}

/**
 * The lesson can be looked up once an order went wrong or a hint was taken:
 * first the player tries from memory. With a new tool it is there from the
 * start, since it was read a moment ago and stepping away would show it too.
 * @param {Extract<Sheet, { kind: 'order' }>} o
 */
const lessonOffered = (o) => o.why === 'learn' || o.attempts > 0 || o.hints > 0 || o.lesson;
/** @param {Extract<Sheet, { kind: 'order' }>} o */
const lessonCosts = (o) => o.why !== 'learn';

/** In the middle of an order: opens the lesson of its tool, or goes back to the order. What was typed stays. */
function lesson() {
  if (!sheet || sheet.kind !== 'order') return;
  const o = sheet;
  const slip = $('slip');
  if (o.state === 'reading') {
    slip.classList.remove('reading', 'long');
    slip.scrollTop = 0;
    $('sheet').scrollTop = 0;
    $('symbol').innerHTML = '';
    for (const code of down) stale.add(code);    // the Enter that leads back does not compile
    o.state = 'typing';
    o.view.lock(false);
    big.setLoop('idle');
    foot();
    o.view.focus();
    return;
  }
  if (o.state !== 'typing' || o.solved || !lessonOffered(o)) return;
  const skill = /** @type {NonNullable<ReturnType<typeof SKILL.get>>} */ (SKILL.get(o.skill));
  if (!slip.querySelector('.reread')) {
    const given = givenFor(skill.code);
    slip.insertAdjacentHTML('beforeend', `
      <header class="reread"><span class="form f-new">The lesson</span><span class="what">${esc(placeName(skill.area))}</span><span class="count">${skill.since ? `since ${esc(skill.since)}` : ''}</span></header>
      <h1 class="reread">${esc(skill.title)}</h1>
      ${lessonCosts(o) ? '<div class="hint-label reread">You looked it up, so this order comes back tomorrow.</div>' : ''}
      <div class="lesson reread">${LESSONS[o.skill].map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      ${given ? `<div class="given-label reread">The example takes these as given:</div><div class="code given reread">${staticCode(given)}</div>` : ''}
      <div class="code static reread">${staticCode(skill.code)}</div>
      <footer class="reread">${K('lesson', 'Enter', 'back to the order', true)}<span class="more keys-only"><kbd>↑</kbd> <kbd>↓</kbd> scroll the lesson</span></footer>`);
  }
  o.lesson = true;
  // Kept beyond this sheet: stepping away and coming back does not undo the look.
  if (lessonCosts(o)) { save.looked[o.skill] = now(); persist(); }
  o.state = 'reading';
  o.view.lock(true);
  o.view.area.blur();                            // a phone puts its keyboard away
  slip.classList.add('reading');
  slip.scrollTop = 0;
  $('sheet').scrollTop = 0;
  $('caption').textContent = '';
  showCard(o.skill);
  big.play([]);
  big.setLoop('think');
}

/** @param {string} text @param {'' | 'bad' | 'good' | 'wait'} kind @param {string[]} [details] */
function verdict(text, kind, details = []) {
  const v = $('verdict');
  v.textContent = text;
  v.className = `verdict ${kind}`;
  const d = $('details');
  d.hidden = details.length === 0;
  d.innerHTML = details.map(noteHtml).join('');
}

/**
 * A line below a result. What the game itself says about what to change (it starts with HINT) is set
 * apart from the words of the compiler.
 * @param {string} line
 */
function noteHtml(line) {
  const text = line.trimStart();
  return text.startsWith(HINT) ? `<p class="tip">${esc(text.slice(HINT.length))}</p>` : `<p>${esc(text)}</p>`;
}

/** What to say when the compiler did not come to an end. @param {import('./compiler.js').Result} r @returns {[string, string[]]} */
function noResult(r) {
  if (/took too long/.test(r.output)) return [r.output.trim(), []];
  // It started and then fell over: that is the compiler's own fault, and no matter of the connection.
  if (!r.failed) return ['The compiler itself broke down on this code. It is a compiler that is still being built. Try to write it another way.', [r.output.trim().split('\n').pop() ?? '']];
  return ['The compiler could not be loaded. Check the connection, then compile again.', [r.output.trim()]];
}

/**
 * Below a result that is no success: the key for reading all that the compiler said, in its own words.
 * @param {string} [said] what it said; left out: as it is
 */
function showWords(said) {
  if (sheet?.kind !== 'order' && sheet?.kind !== 'project') return;
  if (said !== undefined) { sheet.said = said; if (!said) sheet.words = false; }
  const el = $('words');
  el.hidden = !sheet.said;
  el.innerHTML = sheet.said ? `${K('words', 'Ctrl G', sheet.words ? 'hide the compiler\'s own words' : 'the compiler\'s own words')}${sheet.words ? `<pre class="raw" tabindex="-1">${esc(sheet.said)}</pre>` : ''}` : '';
}
function toggleWords() {
  if (sheet?.kind !== 'order' && sheet?.kind !== 'project' || !sheet.said || sheet.state === 'compiling') return;
  sheet.words = !sheet.words;
  showWords();
  if (sheet.words && !narrow.matches) $('words').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
}

async function submit() {
  if (sheet?.kind === 'project') { submitProject(); return; }
  if (!sheet || sheet.kind !== 'order' || sheet.state !== 'typing') return;
  // An Enter still held down from the page before is not a wish to compile.
  if (stale.has('Enter') || stale.has('NumpadEnter')) return;
  const o = sheet;
  const typed = o.view.value;
  if (!typed.trim()) { verdict('Type your code into the yellow gap first.', ''); return; }
  o.state = 'compiling';
  o.view.lock(true, true);
  big.setLoop('think');
  verdict(compiler.state === 'ready' ? 'Compiling…' : 'The compiler is still warming up. One moment…', 'wait');
  const { source, hidden, gapLine, gapLines } = sourceFor(o.order, typed);
  showWords('');
  const r = await compiler.compile(source);
  if (sheet !== o) return;                       // stepped away meanwhile
  big.setLoop('idle');
  const back = () => { o.state = 'typing'; o.view.lock(false); o.view.focus(); foot(); };
  if (r.failed || r.exitCode < 0) {
    const [why, more] = noResult(r);
    verdict(why, 'bad', more);
    return back();
  }
  const sum = summarize(parse(r.output, hidden), r.exitCode, { code: visibleCode(o.order, typed), gap: [gapLine, gapLine + gapLines - 1], answer: o.order.answer });
  if (r.exitCode !== 0) showWords(compilerWords(r.output, hidden));
  const missing = r.exitCode === 0 ? missingUses(o.order, typed) : [];
  if (o.solved) {
    // Another answer to an order that is done: the compiler says what it thinks, and nothing is counted.
    o.view.clearMarks();
    if (r.exitCode !== 0) { verdict(sum.headline, 'bad', sum.details); o.view.mark(sum.line); }
    else if (missing.length) verdict(`This compiles, but it goes around the task: the order asks you to use ${missing.join(' and ')}.`, 'bad');
    else verdict('This compiles too, and passes the same check.', 'good', detourNotes(o.order, typed).map((n) => HINT + n));
    return back();
  }
  if (r.exitCode === 0 && missing.length === 0) return solved(o, typed);
  o.attempts++;
  if (r.exitCode === 0) verdict(`It compiles, but it goes around the task. The order asks you to use ${missing.join(' and ')}.`, 'bad');
  else { verdict(sum.headline, 'bad', sum.details); o.view.mark(sum.line); }
  $('caption').textContent = 'Not yet.';
  big.play(['notYet'], () => { if (sheet === o && o.state === 'typing') $('caption').textContent = ''; });
  back();
}

/** @param {Extract<Sheet, { kind: 'order' }>} o @param {string} typed the answer that compiled */
function solved(o, typed) {
  const t = now();
  /** @type {S.Entry['result']} */
  const result = S.resultOf({ attempts: o.attempts, hints: o.hints, shown: o.shown, lesson: o.lesson, kind: o.why });
  /** @type {S.Entry} */
  const entry = { skill: o.skill, t, result, kind: o.why };
  const { status, counted, tierUp } = S.apply(S.derive(save.log).get(o.skill), entry);
  save.log.push(entry);
  delete save.looked[o.skill];
  pretended = 0;
  // An order served or a tool learned belongs to a sitting, and begins one if none is running.
  if (o.why === 'order' || o.why === 'learn') {
    const sitting = S.currentSitting(save.sitting, t);
    save.sitting = { start: sitting.start, served: sitting.served + (o.why === 'order' ? 1 : 0) };
  }
  save.asked[o.skill] = (save.asked[o.skill] ?? 0) + 1;
  save.recent[o.skill] = o.order.key;
  persist();
  if (result === 'first') o.run.firsts++;

  const run = S.firstTryRun(save.log, save.sitting?.start ?? t - S.SITTING_GAP);
  const dance = S.danceFor({ tierUp, tier: status.tier, run, result });
  const title = SKILL.get(o.skill)?.title ?? o.skill;
  const again = `It comes back ${backIn(status.due - t)}.`;
  let line;
  if (o.why === 'learn') line = `A new tool on your wall: ${title}. ${again}`;
  else if (tierUp) line = `${status.tier === 3 ? 'Gold! Remembered after more than a month.' : 'Silver! Remembered after more than a week.'} ${again}`;
  else if (!counted) line = `It compiles. Practice does not move the schedule: the order comes ${backIn(status.due - t)}.`;
  else if (result === 'first') line = `It compiles. Remembered at the first try. ${again}`;
  else if (result === 'retry') line = `It compiles. That one was shaky, so it keeps its place. ${again}`;
  else line = `It compiles. You ${o.shown ? 'typed it from the solution' : 'looked into the lesson'}, so it comes back tomorrow.`;
  // An answer that took a detour is right all the same. It is told, once it counts, why the shorter way would have done.
  verdict(line, 'good', detourNotes(o.order, typed).map((n) => HINT + n));
  $('caption').innerHTML = `${result === 'shown' ? 'Done.' : ['Yes!', 'There it is!', 'It holds!', 'Clean!'][danced % 4]}${run >= 2 ? `<span class="run">${run} in a row at the first try</span>` : ''}`;
  o.state = 'done';
  o.solved = true;
  o.doneAt = performance.now();
  o.view.lock(true);
  o.view.clearMarks();
  foot();
  // On a phone the keyboard goes away and Theo gets the room to dance.
  $('sheet').classList.add('done');
  $('symbols').hidden = true;
  if (touch) { o.view.area.blur(); $('sheet').scrollTo({ top: 0, behavior: 'smooth' }); }
  big.gold = dance === 'gold';
  const moves = danceMoves(dance, danced++);
  const first = o.why === 'learn' && SKILL.get(o.skill)?.area === 'bubbles' && o.skill === 'reflect-type';
  big.play(first ? ['reflect', ...moves] : moves);
}

/**
 * After an order is solved: the line can be changed and compiled again, as
 * often as one likes, to see what else the compiler takes. The order is done
 * and counted; what is tried now changes nothing.
 */
function again() {
  if (!sheet || sheet.kind !== 'order' || sheet.state !== 'done' || performance.now() - sheet.doneAt < 500) return;
  const o = sheet;
  o.state = 'typing';
  for (const code of down) stale.add(code);      // the key that led here types nothing
  $('sheet').classList.remove('done');
  $('symbols').hidden = false;
  $('caption').textContent = '';
  big.gold = false;
  big.play([]);
  verdict('Solved, and counted. Change the line and compile again as often as you like: what you try now counts for nothing.', '');
  o.view.lock(false);
  foot();
  o.view.focus();
}

function hint() {
  if (!sheet || sheet.kind !== 'order' || sheet.state !== 'typing' || sheet.solved) return;
  const o = sheet;
  if (o.hints < o.order.hints.length) o.hints++;
  else o.shown = true;
  const labels = ['A nudge', 'The tool'];
  $('hints').innerHTML = o.order.hints.slice(0, o.hints).map((h, i) => `<div class="hint-label">${labels[i] ?? 'Hint'}</div><p>${esc(h)}</p>`).join('')
    + (o.shown ? `<div class="hint-label">The solution. Type it yourself; the order then comes back tomorrow.</div><div class="code static">${staticCode(o.order.answer)}</div>` : '');
  foot();
  o.view.focus();
}

/** From a lesson that was opened on the tool wall: back to the wall. */
function backToWall() {
  closeSheet();
  openWall();
}

/** From a lesson that was opened on the tool wall: an order to practise the tool. */
function tryIt() {
  if (sheet?.kind === 'lesson' && sheet.from === 'wall') openOrder(sheet.skill, 'extra', { rest: [], index: 0, total: 0, firsts: 0 });
}

function stepAway() {
  if (sheet?.kind === 'project') { closeProject(); return; }
  if (sheet?.kind === 'lesson' && sheet.from === 'wall') { backToWall(); return; }
  const wasOrder = sheet?.kind === 'order' && !sheet.solved;
  const why = sheet?.kind === 'order' ? sheet.why : null;
  closeSheet();
  if (greetIfOwed()) return;
  if (wasOrder) toast(why === 'order' ? 'You step away. The order stays on the counter.' : 'You step away. Nothing is lost.', 1800);
}

/** Enter on a sheet that is not waiting for code. */
function onward() {
  if (!sheet || sheet.kind === 'project') return;
  if (sheet.kind === 'intro') { closeSheet(); return; }
  if (sheet.kind === 'lesson' && sheet.from === 'wall') { backToWall(); return; }
  if (sheet.kind === 'lesson') { openOrder(sheet.skill, 'learn', { rest: [], index: 0, total: 0, firsts: 0 }); return; }
  // Done, or done and trying other answers: on to what comes next.
  if (!sheet.solved || sheet.state === 'reading' || (sheet.state === 'done' && performance.now() - sheet.doneAt < 500)) return;
  const { run, why } = sheet;
  if (run.rest.length) { openOrder(run.rest[0], 'order', { ...run, rest: run.rest.slice(1), index: run.index + 1 }); return; }
  closeSheet();
  owedAway = 0;                                  // Theo has just celebrated: that is welcome enough
  const v = look();
  // The last thing of the sitting: the workshop closes, and says so.
  const closing = v.closed && (why === 'learn' || (why === 'order' && run.total > 0));
  if (why === 'order' && run.total > 0) {
    const more = v.queue.backRoom.length ? ` ${v.queue.backRoom.length} older ${v.queue.backRoom.length === 1 ? 'order waits' : 'orders wait'} in the back room, if you like.` : v.offer ? ` A new tool waits at ${placeName(v.offer.area)}.` : '';
    if (closing) closeUp(v);
    else {
      toast(`${run.total === 1 ? 'The order is done.' : `The set is done: ${run.firsts} of ${run.total} at the first try.`}${more}`, 4200);
      theo.play(['jump']);
    }
  } else if (why === 'learn') {
    keepStorage();
    if (safari && !asApp && save.log.length === 1) toast('Safari forgets a website after seven days without a visit. The tool wall shows how to keep your progress.', 6000);
    else if (!v.next) {
      toast(PLAYABLE.length === ORDER.length
        ? `That was the last tool: all ${ORDER.length} are on your wall now. The orders will keep them fresh.`
        : `That was the last tool of this early version: ${PLAYABLE.length} of ${ORDER.length} planned. The tool wall lists what is still to come. The orders will keep yours fresh.`, 7000);
    }
    else if (closing) closeUp(v);
  }
}

/**
 * The end of a sitting: what was done, and when there is something again.
 * @param {ReturnType<typeof look>} v
 */
function closeUp(v) {
  const orders = v.sitting.served;
  const tools = save.log.filter((e) => e.kind === 'learn' && e.t >= v.sitting.start).length;
  const done = [orders ? `${orders} ${orders === 1 ? 'order' : 'orders'}` : '', tools ? `${tools} new ${tools === 1 ? 'tool' : 'tools'}` : ''].filter(Boolean).join(' and ');
  toast(`Done for now${done ? `: ${done}` : ''}. The workshop opens again ${backIn(v.opens - v.t)}.`, 5600);
  theo.play(['wiggle', 'browWave']);
}

// ------------------------------------------------------------- the projects
// A project of the project room: a task, code that is given, a part that the
// player writes, a test that can be seen, and tests that are only compiled.
// The player's part is kept with every change, exactly as it is. Nothing
// here writes to the log of answers: the learning does not know of it.

/** The paragraphs of a task as HTML: `code` in backticks, lines that begin with "- " as a list. @param {string[]} task */
function taskHtml(task) {
  const marked = (/** @type {string} */ text) => esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  let html = '', list = false;
  for (const para of task) {
    const item = para.startsWith('- ');
    if (item !== list) { html += item ? '<ul>' : '</ul>'; list = item; }
    html += item ? `<li>${marked(para.slice(2))}</li>` : `<p>${marked(para)}</p>`;
  }
  return html + (list ? '</ul>' : '');
}

/** @param {string} id */
function openProject(id) {
  const p = PROJECT.get(id);
  if (!p) return;
  const kept = save.projects[id];
  showSheet(`
    <header><span class="form f-project">Project</span><span class="what">${esc(p.job)}</span><span class="count">project ${PROJECTS.indexOf(p) + 1} of ${PROJECTS.length}</span></header>
    <h1>${esc(p.title)}</h1>
    <div class="task">${taskHtml(p.task)}</div>
    <div class="code" id="code"></div>
    ${SIGNS}
    <div class="verdict" id="verdict"></div>
    <ul class="tests" id="tests" hidden></ul>
    <div class="details" id="details" hidden></div>
    <div id="words" hidden></div>
    <div id="bug" hidden></div>
    <div id="sample" hidden></div>
    <footer id="foot"></footer>`);
  $('sheet').classList.add('project');
  if (!narrow.matches) $('slip').classList.add('long');
  const view = new CodeView($('code'), { before: p.given, pre: '', post: '', start: kept ? kept.code : p.start, after: p.shown, multiline: true }, { onSubmit: submit, onChange: keep });
  sheet = { kind: 'project', project: p, view, state: 'typing', sample: false, finished: false, last: null, said: '', words: false };
  verdict(kept?.done ? 'Finished. You can still change it and test it again: finished stays finished.' : '', '');
  foot();
  // On a phone the keyboard would cover the task before it is read: there it comes when the code is tapped.
  if (!touch) view.focus();
}

/** Set while a change waits to be written to the browser's storage. */
let keepTimer = 0;
/** Keeps the player's code as it is now. Called with every change. */
function keep() {
  if (sheet?.kind !== 'project') return;
  const id = sheet.project.id;
  save.projects[id] = { code: sheet.view.value, edited: Date.now(), done: save.projects[id]?.done ?? null };
  $('sheet').classList.remove('done');
  clearTimeout(keepTimer);
  keepTimer = window.setTimeout(keepNow, 400);
}
/** Writes what was kept, if something waits. */
function keepNow() {
  if (!keepTimer) return;
  clearTimeout(keepTimer);
  keepTimer = 0;
  persist();
}
window.addEventListener('pagehide', keepNow);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepNow(); });

/** The list of tests below the code: which hold, and what is known of those that do not. @param {import('./projects.js').Judged | null} j */
function showTests(j) {
  const el = $('tests');
  el.hidden = !j || !!j.broken;
  if (!j || j.broken) { el.innerHTML = ''; return; }
  el.innerHTML = j.tests.map((t) => `<li class="${t.ok ? 'holds' : 'fails'}"><span class="mark">${t.ok ? '\u2713' : '\u2717'}</span><span>${esc(t.name)}${t.shown ? '' : ' <span class="unseen">(not shown)</span>'}${
    t.notes.length ? `<div class="notes">${t.notes.map(noteHtml).join('')}</div>` : ''}</span></li>`).join('');
}

/** After a compile: what came of it is brought into view. It is often below the code. */
function showResult() {
  const el = !$('details').hidden ? $('details') : !$('tests').hidden ? $('tests') : $('verdict');
  if (narrow.matches) return;                     // on a phone the page is not moved under the keyboard
  el.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
}

async function submitProject() {
  if (!sheet || sheet.kind !== 'project' || sheet.state !== 'typing') return;
  if (stale.has('Enter') || stale.has('NumpadEnter')) return;
  const o = sheet, p = o.project, code = o.view.value;
  o.state = 'compiling';
  o.view.lock(true, true);
  $('sheet').classList.remove('done');
  big.gold = false;
  big.play([]);
  big.setLoop('think');
  $('caption').textContent = '';
  verdict(compiler.state === 'ready' ? 'Compiling, and running the tests…' : 'The compiler is still warming up. One moment…', 'wait');
  const source = projectSource(p, code).source;
  o.last = null;
  showBug();
  showWords('');
  const r = await compiler.compile(source);
  if (sheet !== o) return;                       // stepped away meanwhile
  big.setLoop('idle');
  o.state = 'typing';
  o.view.lock(false);
  o.view.clearMarks();
  if (r.failed || r.exitCode < 0) {
    showTests(null);
    const [why, more] = noResult(r);
    verdict(why, 'bad', more);
    // A compiler that fell over on this code: that is a bug of the compiler, and can be reported as one.
    if (!r.failed) { o.last = { source, output: r.output }; showBug(); }
    if (!touch) o.view.focus();
    showResult();
    return;
  }
  const j = judge(p, code, r.output, r.exitCode);
  showTests(j);
  if (j.passed) { projectPassed(o, j.tests.length); showResult(); return; }
  // It does not compile, or a test does not hold. If the player is sure that it should: that can be reported.
  if (j.broken || j.tests.some((t) => !t.ok)) { o.last = { source, output: r.output }; showBug(); showWords(compilerWords(r.output, 0, TEST_BASE)); }
  if (j.broken) { verdict(j.broken.line ? `Line ${j.broken.line}: ${j.broken.headline}` : j.broken.headline, 'bad', j.broken.details); o.view.mark(j.broken.line); }
  else if (j.tests.every((t) => t.ok)) verdict(`Every test holds, but the code goes around the task: it asks you to use ${j.missing.join(' and ')}.`, 'bad');
  else {
    const n = j.tests.filter((t) => !t.ok).length;
    verdict(n === 1 ? 'One test does not hold.' : n === j.tests.length ? `It compiles, but none of the ${n} tests holds yet.` : `${n} of the ${j.tests.length} tests do not hold.`, 'bad');
    // The first line that a failed test names, in the code that can be seen.
    const at = /^line (\d+): /.exec(j.tests.flatMap((t) => t.notes).find((note) => /^line \d+: /.test(note)) ?? '');
    if (at) o.view.mark(Number(at[1]));
  }
  $('caption').textContent = 'Not yet.';
  big.play(['notYet'], () => { if (sheet === o && o.state === 'typing') $('caption').textContent = ''; });
  if (!touch) o.view.focus();
  showResult();
}

/**
 * Every test holds. The first time, the project is finished, and stays so.
 * @param {Extract<Sheet, { kind: 'project' }>} o @param {number} tests
 */
function projectPassed(o, tests) {
  const id = o.project.id;
  const kept = save.projects[id] ?? { code: o.view.value, edited: Date.now(), done: null };
  const first = !kept.done;
  if (first) {
    save.projects[id] = { ...kept, done: Date.now() };
    clearTimeout(keepTimer);
    keepTimer = 0;
    persist();
    o.finished = true;
  }
  verdict(first ? `All ${tests} tests hold. ${o.project.title} is finished.` : `All ${tests} tests hold.`, 'good');
  $('caption').textContent = first ? 'Finished!' : ['It holds!', 'Still good!', 'Clean!'][danced % 3];
  foot();
  big.gold = first;
  big.play(danceMoves(first ? 'gold' : 'move', danced++));
  // On a phone the keyboard goes away the first time, and Theo gets the room to dance.
  if (first && touch) { $('sheet').classList.add('done'); o.view.area.blur(); $('sheet').scrollTo({ top: 0, behavior: 'smooth' }); }
  else if (!touch) o.view.focus();
}

/** After a project is finished: one way to do it, to compare with one's own. */
/**
 * Below what the compiler said: the key for reporting a bug of the compiler.
 * It is there after a compile that did not pass, until the next compile.
 * @param {'' | 'copied' | 'by hand'} [after] what the key has just done
 */
function showBug(after = '') {
  if (sheet?.kind !== 'project') return;
  const el = $('bug'), paste = /Mac/.test(navigator.platform) ? '⌘ V' : 'Ctrl V';
  el.hidden = !sheet.last;
  if (!sheet.last) { el.innerHTML = ''; return; }
  el.innerHTML = `${K('bug', 'Ctrl B', 'this should compile: report a compiler bug')}<span class="bug-note">${
    after === 'copied' ? `Copied. A new issue has opened on github.com, in another tab: paste the report there<span class="keys-only"> (${paste})</span> and submit it.`
    : after === 'by hand' ? 'A new issue has opened on github.com, in another tab. The report could not be copied for you: copy it from here and paste it there.'
    : 'Copies all of the code, the tests and what the compiler said, and opens a new issue on github.com to paste it into. Nothing is sent before you paste it there.'}</span>${
    after === 'by hand' ? '<textarea id="bug-text" readonly rows="6" spellcheck="false"></textarea>' : ''}`;
  if (after === 'by hand') {
    const area = /** @type {HTMLTextAreaElement} */ ($('bug-text'));
    area.value = bugReport();
    area.focus();
    area.select();
  }
}
/** The report of the last compile, as text. */
function bugReport() {
  if (sheet?.kind !== 'project' || !sheet.last) return '';
  return bugText(bugOf(sheet.project, sheet.last));
}
/** @param {import('./projects.js').Project} p @param {{ source: string, output: string }} last @returns {import('./report.js').Bug} */
const bugOf = (p, last) => ({ title: p.title, id: p.id, source: last.source, output: last.output, game: versionLine(), compiler: compiler.version, commit: compiler.commit, flags: compiler.flags });
/**
 * Copies a text, in the moment of the key press or tap that asked for it.
 * @param {string} text @returns {boolean} whether it is copied
 */
function copyText(text) {
  const before = document.activeElement;
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px;';
  document.body.append(area);
  let copied = false;
  try {
    area.select();
    area.setSelectionRange(0, text.length);
    copied = document.execCommand('copy');
  } catch { copied = false; }
  area.remove();
  if (before instanceof HTMLElement) before.focus({ preventScroll: true });
  return copied;
}
/** "This should compile": the report is copied, and the page for a new issue opens, to paste it into. */
function reportBug() {
  if (sheet?.kind !== 'project' || !sheet.last || sheet.state !== 'typing') return;
  const bug = bugOf(sheet.project, sheet.last);
  const copied = copyText(bugText(bug));
  window.open(issueLink(bug, /** @type {HTMLAnchorElement} */ ($('report')).href), '_blank', 'noopener,noreferrer');
  showBug(copied ? 'copied' : 'by hand');
}

function sample() {
  if (sheet?.kind !== 'project' || !save.projects[sheet.project.id]?.done) return;
  const o = sheet, el = $('sample');
  o.sample = !o.sample;
  el.hidden = !o.sample;
  if (o.sample && !el.innerHTML) {
    el.innerHTML = `<div class="hint-label">One way to do it, with the tools you had when the project opened. Yours is as good: it passes the same tests.</div><div class="code static">${staticCode(o.project.solution)}</div>`;
  }
  foot();
  if (o.sample) el.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
}

function closeProject() {
  if (sheet?.kind !== 'project') return;
  const { finished, project } = sheet;
  keepNow();
  closeSheet();
  if (finished) {
    toast(`${esc(project.title)} is finished. It has its colours now.`, 4200);
    theo.play(['jump', 'wiggle']);
  }
}

// -------------------------------------------------------------- the tool wall
let deleteArmed = false;
/** The tool that is picked in the list that is open: the tool wall, or the tools of a bench. */
let picked = '';
/** The tool that was picked on the tool wall the last time. */
let wallPick = '';
/** Whether the list shows the tools of one bench, to choose what to practise, and not the whole tool wall. */
let benchList = false;
/** The tools Theo has, in the order of the list. */
const pickable = () => /** @type {HTMLElement[]} */ ([...$('wall').querySelectorAll('.tool[data-tool]')]);

/** Marks the picked tool in the list. @param {boolean} [show] bring it into view */
function showPick(show = false) {
  for (const el of pickable()) {
    el.classList.toggle('picked', el.dataset.tool === picked);
    if (show && el.dataset.tool === picked) el.scrollIntoView({ block: 'nearest' });
  }
}

/**
 * The arrow keys walk the list. It has two columns, filled one after the other.
 * @param {number} down @param {number} right
 */
function movePick(down, right) {
  const all = /** @type {HTMLElement[]} */ ([...$('wall').querySelectorAll('.tool')]);
  const rows = Math.ceil(all.length / 2);
  let i = all.findIndex((el) => el.dataset.tool === picked);
  if (i < 0) return;
  const start = i;
  if (right) i += right * rows;
  if (i < 0 || i > all.length - 1) i = start;
  if (down) { do i += down; while (all[i] && !all[i].dataset.tool); }
  // A place without a tool Theo has: the nearest one before it.
  while (i > 0 && all[i] && !all[i].dataset.tool) i--;
  if (!all[i]?.dataset.tool) return;
  picked = all[i].dataset.tool ?? picked;
  showPick(true);
}

/** Opens the lesson of a tool Theo has. @param {string} [id] */
function wallLesson(id = picked) {
  if (mode !== 'wall' || benchList || !look().statuses.has(id)) return;
  wallPick = picked = id;
  $('wall').hidden = true;
  openLesson(id, 'wall');
}

/**
 * One line of a list of tools.
 * @param {{ id: string, title: string }} s @param {ReturnType<typeof look>} v
 */
function toolRow(s, v) {
  const st = v.statuses.get(s.id);
  const when = !st ? 'not learned yet' : st.due <= v.t ? 'an order is waiting' : `next order ${backIn(st.due - v.t)}`;
  return `<div class="tool${st ? '' : ' none'}"${st ? ` data-tool="${s.id}"` : ''}>${cardSvg(s.id, st?.tier ?? 0, 60)}<span class="name">${esc(s.title)}${st ? ` · ${TIER_WORD[st.tier]}` : ''}</span><span class="when${st && st.due <= v.t ? ' due' : ''}">${when}</span></div>`;
}

/**
 * At a bench with several tools of Theo's: the list to choose what to practise.
 * @param {{ name: string }} place @param {{ id: string, title: string }[]} mine @param {string} first the tool that is picked at the start
 */
function openBench(place, mine, first) {
  endWelcome();
  mode = 'wall';
  held.clear();
  deleteArmed = false;
  benchList = true;
  const v = look();
  $('wall').classList.add('bench');
  $('wall').innerHTML = `
    <h1>${esc(place.name)}: what to practise?</h1><span class="touch-only top-close">${K('closeWall', 'Esc', 'close', true)}</span>
    <p class="how"><span class="keys-only"><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> pick a tool, ${K('benchGo', 'Enter', 'practise it', true)}, ${K('closeWall', 'Esc', 'close')}.</span><span class="touch-only">Tap a tool to practise it.</span> Practice does not move the schedule. Only where an order is waiting, it counts as that order.</p>
    <div class="scroll" id="wall-scroll"><div class="tools" style="--rows: ${Math.ceil(mine.length / 2)}">${mine.map((s) => toolRow(s, v)).join('')}</div></div>`;
  $('wall').hidden = false;
  picked = first;
  showPick(true);
}

/** Starts a practice order for a tool of the list of a bench. @param {string} [id] */
function benchGo(id = picked) {
  if (mode !== 'wall' || !benchList || !look().statuses.has(id)) return;
  benchList = false;
  $('wall').hidden = true;
  $('wall').classList.remove('bench');
  openOrder(id, 'extra', { rest: [], index: 0, total: 0, firsts: 0 });
}

function openWall() {
  if (inRoom()) return;                           // the tools hang in the workshop
  endWelcome();
  mode = 'wall';
  held.clear();
  deleteArmed = false;
  benchList = false;
  $('wall').classList.remove('bench');
  const v = look();
  const rows = PLAYABLE.map((s) => toolRow(s, v)).join('');
  const count = (/** @type {number} */ tier) => [...v.statuses.values()].filter((st) => st.tier === tier).length;
  const offline = 'serviceWorker' in navigator && navigator.serviceWorker.controller && compiler.state === 'ready';
  const built = new Set(PLAYABLE.map((s) => s.id));
  const toCome = CORNERS.map((c) => ({ c, list: ORDER.filter((s) => s.area === c.id && !built.has(s.id)) })).filter((g) => g.list.length)
    .map((g) => `<p><b>${esc(g.c.title)}</b> ${g.list.map((s) => esc(s.title)).join(' · ')}</p>`).join('');
  const missing = ORDER.length - PLAYABLE.length;
  $('wall').innerHTML = `
    <h1>Your tool wall</h1><span class="touch-only top-close">${K('closeWall', 'Esc', 'close', true)}</span>
    ${v.statuses.size ? `<p class="how"><span class="keys-only"><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> pick a tool, ${K('wallLesson', 'Enter', 'read its lesson')}.</span><span class="touch-only">Tap a tool to read its lesson.</span> Where an order is waiting, the look counts: that order then comes back tomorrow.</p>` : ''}
    <div class="scroll" id="wall-scroll">
      <div class="tools" style="--rows: ${Math.ceil(PLAYABLE.length / 2)}">${rows}</div>
      ${missing ? `<div class="to-come">
        <h2>Not built yet: ${missing} more tools</h2>
        <p>This is an early version of the game. ${PLAYABLE.length} of the ${ORDER.length} planned tools can be learned so far. These come later:</p>
        ${toCome}
      </div>` : ''}
    </div>
    <div class="progress">
      <span>Your progress is kept in this browser only.</span>
      <span>${K('save', 'S', 'save it to a file')}</span>
      <span>${K('load', 'L', 'load it from a file')}</span>
      <span id="backup-note"></span>
    </div>
    <footer>
      <span>No data about you is collected or stored. Free software under the GNU GPL, without warranty. ${K('about', 'I', 'about')}</span>
      <span>${v.statuses.size} of ${missing ? `the ${PLAYABLE.length} tools built so far, ${missing} more planned` : `${ORDER.length} tools`} · ${count(1)} bronze, ${count(2)} silver, ${count(3)} gold · ${save.log.length} answers</span>
      <span>Bronze: used once. Silver: remembered after a week. Gold: after a month.</span>
      ${offline ? '<span>Works without internet.</span>' : ''}
      ${safari && !asApp ? `<span class="danger">Safari deletes a website's data after seven days without a visit. Save your progress to a file now and then, or add the game to the ${touch ? 'Home Screen (Share menu)' : 'Dock (File menu)'}, where this does not happen.</span>` : ''}
      <span>${esc(versionLine())}, by Andreas Buhr.</span>
      <span>Compiler: ${compiler.version ? esc(compiler.version) : 'GCC'}, under the GPL (<a href="../spike/web/licenses.html">licenses and source</a>). Fonts: Patrick Hand (<a href="fonts/PatrickHand-OFL.txt">OFL</a>), JetBrains Mono (<a href="fonts/JetBrainsMono-OFL.txt">OFL</a>).</span>
      <span>${K('closeWall', 'Esc', 'close', true)} · ${K('del', 'X', '<span class="danger" id="del">delete all progress</span>')}</span>
    </footer>`;
  $('wall').hidden = false;
  picked = v.statuses.has(wallPick) ? wallPick : PLAYABLE.find((s) => v.statuses.has(s.id))?.id ?? '';
  showPick(true);
}
function closeWall() {
  if (!benchList) wallPick = picked;
  benchList = false;
  mode = 'walk';
  $('wall').hidden = true;
  $('wall').classList.remove('bench');
  refresh();
  greetIfOwed();
}
/** Deleting takes two steps. */
function deleteStep() {
  if (!deleteArmed) { deleteArmed = true; $('del').textContent = touch ? 'tap again to delete everything, anything else to keep it' : 'press X again to delete everything, any other key to keep it'; }
  else if (startOver(localStorage, Date.now())) restart();
}
function keepProgress() { if (deleteArmed) { deleteArmed = false; $('del').textContent = 'delete all progress'; } }

/** Set while the page reloads with progress from a file: the name of the file. */
const LOADED = 'cpp-reflection-game.loaded';

function saveBackup() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(save, null, 1)], { type: 'application/json' }));
  link.download = `reflection-workshop-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10e3);
  $('backup-note').textContent = `Saved as ${link.download}, in your downloads.`;
  $('backup-note').classList.remove('danger');
}

/** @param {string} text */
function complain(text) {
  const note = document.getElementById('backup-note');
  if (note) { note.textContent = text; note.classList.add('danger'); }
}

function loadBackup() {
  if (mode === 'sheet' && sheet?.kind !== 'intro') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const restored = fromBackup(await file.text(), Date.now());
      if (!replaceWith(localStorage, restored, Date.now())) { complain('The browser refused to store the progress. Nothing was changed.'); return; }
      sessionStorage.setItem(LOADED, file.name);
      restart();
    } catch {
      complain(`${file.name} is not saved progress of this game. Nothing was changed.`);
    }
  };
  input.click();
}

// --------------------------------------------------------------- idle tricks
// When nobody has touched the game for a few minutes, Theo passes the time in
// the workshop: he juggles, skips a rope or reads. Any key, tap, click or turn
// of the wheel ends a trick at once, and then does what it always does.
let lastTrick = '';
/** When the next trick may start, on the clock of performance.now(). */
let trickAt = performance.now() + trickPause(Math.random());
function touched() {
  trickAt = performance.now() + trickPause(Math.random());
  if (theo.act === 'trick') theo.play([]);
}
for (const type of ['keydown', 'pointerdown', 'wheel', 'touchstart']) window.addEventListener(type, touched, { capture: true, passive: true });
// A game that was out of sight starts to count anew when it is looked at again.
document.addEventListener('visibilitychange', touched);
/** @param {string} [name] the trick; one at random, never the last one again, if left out */
function startTrick(name = pickTrick(lastTrick, Math.random())) {
  if (!TRICKS[name]) return;
  lastTrick = name;
  theo.play(TRICKS[name], () => { trickAt = performance.now() + trickPause(Math.random()); }, 'trick');
}
/** Theo stands in the workshop with nothing going on, and the pause is over. @param {number} t */
function trickDue(t) {
  return t >= trickAt && mode === 'walk' && !theo.busy && !welcome.running && !onArrival && !dog.wants
    && document.visibilityState === 'visible' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ----------------------------------------------------------------- the mouse
// Seldom, a mouse runs through the workshop. It does not wait for a quiet
// moment as the tricks do: it comes when it comes, every four to twelve
// minutes, if the workshop is to be seen then.
/** When the mouse runs next, on the clock of performance.now(). */
let mouseAt = performance.now() + mousePause(Math.random());
/** The part of the workshop that is in view. */
function inView() { const from = cam === null || Number.isNaN(cam) ? 0 : cam; return { from, to: from + viewW }; }
function mouseMay() {
  return mode === 'walk' && !inRoom() && !welcome.running && cam !== null && !Number.isNaN(cam)
    && document.visibilityState === 'visible' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
/** @param {number} t @param {number} dt @param {number} dir the way Theo walks */
function mouseStep(t, dt, dir) {
  if (mode !== 'walk') mouse.stop();
  if (t >= mouseAt) {
    if (mouseMay()) { mouse.start(inView(), Math.random, theoX); mouseAt = t + mousePause(Math.random()); }
    else mouseAt = t + (3 + 9 * Math.random()) * 1000;      // not now: in a moment
  }
  if (mouse.running) mouse.tick(dt, inView(), { x: theoX, walking: dir !== 0 });
  // Theo's eyes follow it.
  theo.watch = mouse.running && Math.abs(mouse.x - theoX) > 30 ? Math.sign(mouse.x - theoX) : 0;
}

// ------------------------------------------------------------------- the dog
// The old dog lies in his bed. Seldom he gets up: every ten to twenty-five
// minutes that the game is on screen, counted from a random point when the game
// opens, so that a short sitting has its fair chance. Then he walks around, or
// comes to Theo, or, most seldom, brings his ball.
/** Milliseconds on screen until he gets up next. */
let dogWait = dogFirstPause(Math.random(), Math.random());
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function dogMay() { return mode === 'walk' && !inRoom() && !welcome.running && Math.abs(theoX - BED_X) <= DOG_RANGE; }
/** @param {number} dt @param {number} dir the way Theo walks */
function dogStep(dt, dir) {
  if (calm.matches) return;                                   // he sleeps, and that is all
  if (document.visibilityState === 'visible') dogWait -= dt * 1000 * dog.haste;
  if (dogWait <= 0) {
    if (dog.resting && dogMay()) { dog.start(pickOuting(Math.random()), inView()); dogWait = dogPause(Math.random()); }
    else dogWait = (5 + 10 * Math.random()) * 1000;          // not now: in a moment
  }
  dog.tick(dt, { x: theoX, walking: dir !== 0 });
  // Theo looks at him when he is up and about, unless the mouse runs.
  if (!inRoom() && !theo.watch && dog.out && Math.abs(dog.x - theoX) > 30 && Math.abs(dog.x - theoX) < 600) theo.watch = Math.sign(dog.x - theoX);
}
dog.onWants = () => showPrompt();
/**
 * Theo throws the ball that the dog has put down for him: away from the dog,
 * as far as the view is wide, so that it can be watched. From further away he
 * walks to the ball first.
 */
function throwBall() {
  if (mode !== 'walk' || inRoom() || !dog.wants) return;
  const ball = dog.ball.x, side = dog.x >= ball ? 1 : -1;      // the side of the ball that the dog is on
  if (Math.abs(theoX - ball) > 70) {
    goal = { x: Math.max(MIN_X, Math.min(MAX_X, ball - side * 34)), use: false, then: throwBall };
    return;
  }
  const far = Math.max(160, Math.min(380, viewW * 0.4));
  let way = -side;
  if (way > 0 ? MAX_X - theoX < far + 60 : theoX - MIN_X < far + 60) way = -way;   // no room there: over the dog's head
  theo.play([way > 0 ? 'throwR' : 'throwL'], null, 'throw');
  dog.thrown(way, theoX, FLOOR + 10, far);
}
/** For trying the dog out with the test clock: each time another outing. */
let dogTry = 0;
function tryDog() {
  if (!save.testing || mode !== 'walk' || inRoom()) return;
  dog.start(/** @type {const} */ (['ball', 'visit', 'stroll'])[dogTry++ % 3], inView());
}

// ---------------------------------------------------------------------- keys
document.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  // The about page lies over the game: the keys are not for the game then.
  if (aboutOpen()) { if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); closeAbout(); } return; }
  // A key still held down from the workshop must not type into the answer.
  if (e.repeat && stale.has(e.code)) { e.preventDefault(); return; }
  stale.delete(e.code);
  down.add(e.code);
  if (mode === 'sheet') {
    const reading = sheet?.kind === 'order' && sheet.state === 'reading';
    const trying = sheet?.kind === 'order' && sheet.solved && sheet.state !== 'done';
    // A project is a text that is being written: Enter and the arrows belong to the text.
    const project = sheet?.kind === 'project';
    if (e.key === 'Escape') { e.preventDefault(); if (reading) lesson(); else if (trying) onward(); else stepAway(); }
    else if (sheet?.kind === 'order' && sheet.state === 'done' && e.code === 'KeyE' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); again(); }
    else if (e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyH') { e.preventDefault(); hint(); }
    else if (sheet?.kind === 'order' && e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyL') { e.preventDefault(); if (!e.repeat) lesson(); }
    else if (project && e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyS') { e.preventDefault(); if (!e.repeat) sample(); }
    else if (project && e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyB') { e.preventDefault(); if (!e.repeat) reportBug(); }
    else if ((project || sheet?.kind === 'order') && e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyG') { e.preventDefault(); if (!e.repeat) toggleWords(); }
    else if (project) { /* everything else is typing */ }
    else if (reading && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) lesson(); }
    else if (e.key === 'Enter' && !e.repeat && !(sheet?.kind === 'order' && sheet.state !== 'done')) { e.preventDefault(); onward(); }
    else if (sheet?.kind === 'lesson' && sheet.from === 'wall' && e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); tryIt(); }
    else if (sheet?.kind === 'intro' && e.code === 'KeyL' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) loadBackup();
    else if (sheet?.kind === 'intro' && e.code === 'KeyI' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) openAbout();
    else if ((sheet?.kind !== 'order' || reading) && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'].includes(e.key)) {
      // A long lesson: the keys scroll it, since nothing is being typed.
      e.preventDefault();
      const box = narrow.matches ? $('sheet') : $('slip');
      box.scrollBy({ top: (e.key.endsWith('Down') ? 1 : -1) * box.clientHeight * (e.key.startsWith('Page') ? 0.85 : 0.3) });
    }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'wall' && benchList) {
    // The list of a bench: only choosing. Enter or a second P starts the practice.
    if (e.key === 'Enter' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) benchGo(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeWall(); }
    else if (!narrow.matches && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      movePick(e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
    }
    return;
  }
  if (mode === 'wall') {
    if (e.code === 'KeyX') { if (!e.repeat) deleteStep(); return; }
    keepProgress();
    if (e.key === 'Enter' && picked) { e.preventDefault(); if (!e.repeat) wallLesson(); }
    else if (e.key === 'Escape' || e.code === 'KeyT' || e.key === 'Enter') { e.preventDefault(); closeWall(); }
    else if (e.code === 'KeyS' && !e.repeat) saveBackup();
    else if (e.code === 'KeyL' && !e.repeat) loadBackup();
    else if (e.code === 'KeyI' && !e.repeat) openAbout();
    else if (picked && !narrow.matches && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      movePick(e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
    }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault();
      const box = narrow.matches ? $('wall') : $('wall-scroll');
      const step = e.key.startsWith('Page') ? box.clientHeight * 0.85 : box.clientHeight * 0.3;
      box.scrollBy({ top: e.key.endsWith('Down') ? step : -step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    return;
  }
  if (!e.repeat) endWelcome();
  if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { held.add(e.code); e.preventDefault(); return; }
  if (e.repeat) return;
  // W and the arrow up stand for "step up to it", so the left hand can stay
  // on A and D. These are places on the keyboard, whatever the letters there.
  if (e.key === 'Enter' || e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyW' || e.code === 'ArrowUp') { e.preventDefault(); use(); }
  // Without preventDefault the letter itself would land in the answer: the
  // order opens and takes the typing place before the browser types the key.
  else if (e.code === 'KeyP') { e.preventDefault(); practise(); }
  else if (e.code === 'KeyT') openWall();
  else if (e.code === 'KeyI') openAbout();
  else if (e.code === 'KeyH') later(4 * S.HOUR);
  else if (e.code === 'KeyJ') later(S.DAY);
  else if (e.code === 'KeyK') later(7 * S.DAY);
  else if (e.code === 'KeyB') throwBall();
  else if (e.code === 'KeyG') tryDog();
});
document.addEventListener('keyup', (e) => { held.delete(e.code); down.delete(e.code); stale.delete(e.code); });
window.addEventListener('blur', () => { held.clear(); down.clear(); stale.clear(); });
$('sheet').addEventListener('mousedown', (e) => {
  // A click never takes the typing place away. On a phone it does not bring
  // the keyboard back either, when the player has put it away to read.
  if ((sheet?.kind === 'order' || sheet?.kind === 'project') && !(e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); if (!touch) sheet.view.area.focus({ preventScroll: true }); }
});

// ------------------------------------------------------------ taps and clicks
/** What the buttons do: the same as the keys. @type {Record<string, () => void>} */
const ACTS = {
  use: () => { if (mode === 'walk') use(); },
  practise: () => { if (mode === 'walk') practise(); },
  wall: () => { if (mode === 'walk') openWall(); },
  h4: () => { if (mode === 'walk') later(4 * S.HOUR); },
  day: () => { if (mode === 'walk') later(S.DAY); },
  week: () => { if (mode === 'walk') later(7 * S.DAY); },
  ball: throwBall, dog: tryDog, leave, sample, bug: reportBug, words: toggleWords,
  onward, submit, hint, lesson, again, tryIt, wallLesson: () => wallLesson(), benchGo: () => benchGo(), away: stepAway,
  closeWall: () => { if (mode === 'wall') closeWall(); },
  save: saveBackup, load: loadBackup, del: deleteStep,
  about: () => { if (mode !== 'sheet' || sheet?.kind === 'intro') openAbout(); },
};
// A button never takes the typing place: the keys keep working after a click.
$('app').addEventListener('mousedown', (e) => { if (e.target instanceof Element && e.target.closest('.k, [data-ch], [data-edit]')) e.preventDefault(); });
// A tap in the workshop can open a sheet at once, under the finger. The click
// that ends this tap then arrives on a button of that sheet, which nobody
// meant to press. So a press that began in the workshop presses no button.
let pressOnStage = false;
document.addEventListener('pointerdown', (e) => { pressOnStage = e.target instanceof Node && $('stage').contains(e.target); }, true);
for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => { window.setTimeout(() => { pressOnStage = false; }, 350); }, true);
$('app').addEventListener('click', (e) => {
  if (pressOnStage) return;
  const el = e.target instanceof Element ? e.target : null;
  const ch = /** @type {HTMLElement | null} */ (el?.closest('[data-ch]'));
  if (ch) { if ((sheet?.kind === 'order' || sheet?.kind === 'project') && sheet.state === 'typing') sheet.view.insert(ch.dataset.ch ?? ''); return; }
  const edit = /** @type {HTMLElement | null} */ (el?.closest('[data-edit]'));
  if (edit) {
    if ((sheet?.kind === 'order' || sheet?.kind === 'project') && sheet.state === 'typing') { if (edit.dataset.edit === 'undo') sheet.view.undo(); else sheet.view.redo(); }
    return;
  }
  const b = /** @type {HTMLElement | null} */ (el?.closest('[data-act]'));
  // A tool in the list of the tool wall: its lesson.
  const tool = /** @type {HTMLElement | null} */ (b ? null : el?.closest('#wall .tool[data-tool]'));
  if (tool && mode === 'wall' && benchList) { benchGo(tool.dataset.tool); return; }
  if (tool && mode === 'wall' && !deleteArmed) { wallLesson(tool.dataset.tool); return; }
  if (mode === 'wall' && b?.dataset.act !== 'del') keepProgress();
  if (b) ACTS[b.dataset.act ?? '']?.();
});

/** A tap in the workshop: Theo walks there, and uses the place he was sent to. */
$('stage').addEventListener('pointerdown', (e) => {
  if (mode !== 'walk' || e.button > 0) return;
  endWelcome();
  // A tap on a sign at the edge: Theo goes to what it points to.
  const sign = e.target instanceof Element ? e.target.closest('[data-go]') : null;
  const far = sign && targets.find((t) => t.what === sign.getAttribute('data-go'));
  if (far) { if (far.what === 'shop') leave(); else goal = { x: far.x, use: far.what !== 'stand' }; return; }
  // A tap on the sign of the counter: Theo goes there, and the taps are counted.
  if (e.target instanceof Element && e.target.closest('[data-sign="counter"]')) { signTap(); goal = { x: PLACES[0].x, use: false }; return; }
  const stage = /** @type {SVGSVGElement} */ (/** @type {unknown} */ ($('stage')));
  const m = stage.getScreenCTM();
  if (!m) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  const x = p.x + (cam ?? 0);                      // from the view to the workshop
  if (inRoom()) {
    if (p.y < STAGE_TOP) return;
    if (x >= DOORWAY) { leave(); return; }
    const stand = STANDS.find((q) => Math.abs(q.x - x) < 80) ?? null;
    if (stand && standAt(theoX)?.id === stand.id) { goal = null; use(); return; }
    goal = { x: Math.max(ROOM_MIN, Math.min(ROOM_MAX, stand ? stand.x : x)), use: !!stand };
    return;
  }
  if (p.y < STAGE_TOP) { openWall(); return; }
  // A tap into the passage: Theo goes through.
  if (x < PASSAGE_END - 10) { leave(); return; }
  // A tap on the ball that the dog has put down: Theo throws it.
  if (dog.wants && Math.hypot(x - dog.ball.x, p.y - dog.ball.y) < 40) { throwBall(); return; }
  const place = PLACES.find((q) => Math.abs(q.x - x) < 72) ?? null;
  if (place && placeAt(theoX)?.id === place.id) { goal = null; use(); return; }
  goal = { x: Math.max(MIN_X, Math.min(MAX_X, place ? place.x : x)), use: !!place };
});
$('board').addEventListener('click', () => { if (mode === 'walk' && !inRoom()) openWall(); });

// On a phone the keyboard covers the lower half of the screen. The sheet is
// made as high as the part that is still to be seen.
const vv = window.visualViewport;
/** What the sheet was last fitted to. */
let fitted = '';
/**
 * Fits the sheet to what is to be seen. Safari on a phone does not always say
 * when that changes, so this is also asked with every frame (see frame), and
 * does nothing while the answer is the same.
 */
function fit() {
  if (!vv) return;
  // When the keyboard comes, Safari pushes the whole page up to bring the field
  // that is typed into above it, and leaves an empty band between the page and
  // the keyboard. The sheet has made room for the keyboard itself, and this
  // page has nothing to scroll: so a push is taken back.
  if (window.scrollY > 0) {
    const root = document.documentElement;
    if (root.scrollHeight <= root.clientHeight + 1) window.scrollTo(0, 0);
  }
  const now = `${vv.height} ${vv.offsetTop}`;
  if (now === fitted) return;
  fitted = now;
  const st = document.documentElement.style;
  st.setProperty('--vvh', `${vv.height}px`);
  st.setProperty('--vvt', `${vv.offsetTop}px`);
  // What is being typed into stays in sight: in the long editor of a project, the line of the caret.
  if (sheet?.kind === 'order' && document.activeElement === sheet.view.area) sheet.view.area.scrollIntoView({ block: 'nearest' });
  else if (sheet?.kind === 'project' && document.activeElement === sheet.view.area) sheet.view.reveal();
}
if (vv) {
  vv.addEventListener('resize', fit);
  vv.addEventListener('scroll', fit);
  fit();
}

// ---------------------------------------------------------------------- loop
let last = performance.now(), lastPlace = spot();
function step() {
  const t = performance.now();
  const dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  if (mode === 'sheet') { mouseStep(t, dt, 0); dogStep(dt, 0); big.tick(dt); return; }
  let dir = mode === 'walk' ? (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0) : 0;
  let arrived = false;
  if (mode === 'walk') welcome.tick(dt);
  if (switching) dir = 0;                         // between the rooms nothing moves
  else if (dir || mode !== 'walk') { goal = null; onArrival = null; }   // the keys win over a tap
  // Theo never stays outside a room: if nothing leads him, he comes in by himself.
  if (!switching && !dir && !goal && mode === 'walk') {
    const b = bounds();
    if (theoX < b.min) goal = { x: inRoom() ? b.min : PASSAGE_END + 14, use: false };
    else if (theoX > b.max) goal = { x: inRoom() ? ROOM_START : b.max, use: false };
  }
  if (switching || dir || mode !== 'walk') { /* nothing to walk to */ }
  else if (goal) {
    const d = goal.x - theoX;
    if (Math.abs(d) <= speed() * dt) { theoX = goal.x; arrived = true; } else dir = Math.sign(d);
  }
  // The workshop is long: after half a second on the way, Theo gets faster.
  walked = dir && dir === walkDir ? walked + dt : 0;
  walkDir = dir;
  if (dir || arrived) {
    if (theo.busy) theo.play([]);               // walking ends a dance
    // Theo may come in from outside the room. Where a room ends, he does not walk on.
    const b = bounds();
    theoX = Math.max(Math.min(b.min, theoX), Math.min(Math.max(b.max, theoX), theoX + dir * speed() * dt));
    const here = spot();
    if (here !== lastPlace) { lastPlace = here; showPrompt(); }
    // But at the left end of the workshop he walks on into the project room, and from there back.
    if (dir < 0 && !inRoom() && theoX <= b.min) go('room');
    else if (dir > 0 && inRoom() && theoX >= b.max) go('shop');
  }
  theo.dir = dir;
  theo.setLoop(dir ? 'walk' : 'idle');
  if (!dir && !goal && trickDue(t)) startTrick();
  theo.tick(dt);
  placeTheo(dt);
  mouseStep(t, dt, dir);
  dogStep(dt, dir);
  if (arrived) {
    const useIt = goal?.use, then = goal?.then;
    goal = null;
    if (onArrival) { theoGreets(onArrival); onArrival = null; }
    if (useIt) use();
    then?.();
  }
}

let walked = 0, walkDir = 0;
/** Units per second: a walk, and after half a second on the way up to a run. */
function speed() { return 340 * (1 + 1.3 * Math.max(0, Math.min(1, (walked - 0.5) / 0.5))); }

// The view shows a part of the long workshop, and that part follows Theo. The
// tool wall stays where it is. In the upright layout the view is only the
// part below the wall; the wall is shown above it.
const STAGE_TOP = 294;
/** Where the view starts in the workshop. @type {number | null} */
let cam = null;
/** How wide the view is, in the units of the workshop. */
let viewW = W;
let stageRatio = 16 / 9;
/** @type {{ what: 'new' | 'orders' | 'shop' | 'stand', x: number }[]} */
let targets = [];
let pointersShown = '';
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (width > 0 && height > 0) stageRatio = width / height;
  // Where the workshop is on the page: on a phone the messages go to its upper part.
  const box = $('stage').getBoundingClientRect(), app = $('app').getBoundingClientRect();
  $('app').style.setProperty('--stage-top', `${(box.top - app.top).toFixed(0)}px`);
  $('app').style.setProperty('--stage-h', `${box.height.toFixed(0)}px`);
  cam = cam === null ? null : NaN;                 // jump, do not glide, after a change of size
}).observe($('stage'));
/** @param {number} [dt] */
function placeTheo(dt = 0) {
  $('theo').setAttribute('transform', `translate(${theoX.toFixed(1)} 0)`);
  const upright = narrow.matches;
  const h = upright ? H - STAGE_TOP : H, w = upright ? Math.min(W, h * stageRatio) : W;
  const box = upright ? `0 ${STAGE_TOP} ${w.toFixed(1)} ${h}` : `0 0 ${W} ${H}`;
  if ($('stage').getAttribute('viewBox') !== box) { $('stage').setAttribute('viewBox', box); cam = NaN; }
  viewW = w;
  const want = Math.max(0, Math.min(bounds().w - w, theoX - w / 2));
  // Glide after Theo; jump when the view has no place yet or its size changed.
  let at = cam === null || Number.isNaN(cam) ? want : cam + (want - cam) * Math.min(1, dt * 5);
  if (Math.abs(want - at) < 0.05) at = want;
  cam = at;
  $('world').setAttribute('transform', `translate(${(-at).toFixed(1)} 0)`);
  // Signs at the edge for what is out of sight.
  const signs = targets.map((t) => (t.x < at - 30 ? `${t.what}<` : t.x > at + w + 30 ? `${t.what}>` : '')).filter(Boolean);
  const key = `${signs.join(' ')} ${w.toFixed(0)}`;
  if (key !== pointersShown) {
    pointersShown = key;
    $('pointers').innerHTML = signs.map((sg, i) => {
      const left = sg.endsWith('<');
      return drawPointer(/** @type {'new' | 'orders' | 'shop' | 'stand'} */ (sg.slice(0, -1)), left ? -1 : 1, left ? 56 : w - 56, 318 + 36 * signs.slice(0, i).filter((o) => o.endsWith(sg.slice(-1))).length);
    }).join('');
  }
}
function frame() { fit(); step(); requestAnimationFrame(frame); }
// A browser may hold animation frames back, for instance while the window is
// covered. A timer keeps the game moving then.
setInterval(() => { if (performance.now() - last > 90) step(); }, 45);

// --------------------------------------------------------------------- start
/** The service worker keeps a copy of every file, so the game works without a connection. */
async function goOffline() {
  // During development the files change all the time, and there is no service
  // worker at the top of the repository: it is used only with ?sw, on a built site.
  const wanted = 'serviceWorker' in navigator && (!local || params.has('sw'));
  try {
    if (!wanted) {
      for (const r of await navigator.serviceWorker?.getRegistrations() ?? []) await r.unregister();
      return;
    }
    const had = !!navigator.serviceWorker.controller;
    // On the website the service worker sits one folder up, beside the start
    // page, so that the start address works offline too.
    const top = new URL('../', location.href);
    await navigator.serviceWorker.register(new URL('sw.js', top), { scope: top.pathname });
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((done) => { navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }); setTimeout(done, 3000); });
    }
    if (!had && navigator.serviceWorker.controller) {
      // The first visit: these files were loaded before the service worker
      // was there. Asking for them once more lets it keep them.
      const urls = [top.href, location.href.split('#')[0], ...performance.getEntriesByType('resource').map((r) => r.name)].filter((u) => u.startsWith(location.origin));
      await Promise.all([...new Set(urls)].map((u) => fetch(u).catch(() => null)));
    }
    // The about page and the licence texts: the game does not load them, so
    // they are asked for once, also for players from before they existed.
    if (navigator.serviceWorker.controller) {
      for (const f of LEGAL) {
        const u = new URL(f, location.href).href;
        if (!(await caches.match(u))) await fetch(u).catch(() => null);
      }
    }
  } catch { /* without a service worker the game still runs, only not offline */ }
}

compiler.onchange = () => { showStatus(); };
const before = save.lastVisit;
refresh();
placeTheo();
requestAnimationFrame(frame);
goOffline().finally(() => compiler.start());
setInterval(() => { if (mode === 'walk') refresh(); }, 30e3);

const fromFile = sessionStorage.getItem(LOADED);
sessionStorage.removeItem(LOADED);
if (fromFile !== null) {
  const n = look().statuses.size;
  toast(`Your progress is loaded from ${esc(fromFile)}: ${n} ${n === 1 ? 'tool' : 'tools'} on the wall.`, 5200);
  theo.play(['browWave', 'jump']);
} else if (save.log.length === 0) openIntro();
else if (before !== null) {
  // Theo comes in, and what he has earned greets him.
  const hello = greet(now() - before, true);
  if (hello) toast(hello, 4200);
}
persist();

// A game that stayed open while Theo was away greets him too: when its tab is
// looked at again, or when the computer wakes up.
let seen = Date.now();
function back() {
  const away = Date.now() - seen;
  seen = Date.now();
  if (S.welcomeFor(away) === 'none' || save.log.length === 0) return;
  if (mode === 'walk') refresh();
  const hello = greet(away);
  if (hello) toast(hello, 4200);
  persist();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') back(); });
setInterval(() => { if (document.visibilityState === 'visible') back(); }, 30e3);

// For looking inside from the browser's console.
Object.assign(window, { workshop: {
  get save() { return save; }, get sheet() { return sheet; }, look, compiler,
  /** Opens a practice order for a tool, learned or not. @param {string} id */
  open: (id) => openOrder(id, 'extra', { rest: [], index: 0, total: 0, firsts: 0 }),
  /** Shows the lesson of a tool, learned or not. @param {string} id */
  lesson: (id) => openLesson(id),
  /** Plays the welcome for an absence of so many milliseconds. @param {number} away @param {boolean} [enter] */
  greet: (away, enter) => greet(away, enter),
  get welcome() { return welcome; }, get theoX() { return theoX; }, theo,
  /** Starts a trick now: 'juggle', 'skip' or 'read'; one at random if left out. @param {string} [name] */
  trick: (name) => startTrick(name),
  /** Lets the next trick start after so many seconds without a key or tap. @param {number} seconds */
  trickIn: (seconds) => { trickAt = performance.now() + seconds * 1000; },
  /** The mouse of the workshop. */
  mouse,
  /** Lets the mouse run after so many seconds, if the workshop is to be seen then. @param {number} [seconds] */
  mouseIn: (seconds = 0) => { mouseAt = performance.now() + seconds * 1000; },
  /** The dog of the workshop. `dog.haste = 6` makes him six times as fast. */
  dog,
  /** Lets the dog set out now: 'stroll', 'visit' or 'ball'. @param {'stroll' | 'visit' | 'ball'} kind */
  dogDo: (kind) => dog.start(kind, inView()),
  /** Lets the dog set out by himself after so many seconds on screen. @param {number} [seconds] */
  dogIn: (seconds = 0) => { dogWait = seconds * 1000; },
  /** Theo throws the ball, if the dog waits for that. */
  throwBall,
  /** Where Theo is: 'shop' or 'room'. */
  get scene() { return scene; },
  /** Theo walks into the other room: 'shop' or 'room'. @param {'shop' | 'room'} to */
  go: (to) => go(to),
  /** Opens a project of the project room, open or not. @param {string} id */
  project: (id) => openProject(id),
} });
