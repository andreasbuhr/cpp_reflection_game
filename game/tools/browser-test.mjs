// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
// Plays the start of the game in a real browser with real key presses, over
// the WebDriver BiDi protocol, and reports what happened. No packages needed.
//
// Start a browser with an empty profile and a debugging port first. Firefox:
//   open -n -g -a Firefox --args --headless --no-remote --profile <empty folder> --remote-debugging-port 9334
// Then:
//   node game/tools/browser-test.mjs <address of the game> [port] [folder for pictures] [again | phone]
//
// The run starts with a new game, so it deletes the progress saved for that
// address in the test profile. With "again" as the last word it only loads
// the game and compiles once, keeping the progress: run it after the server
// has been stopped, to see that the game works without a connection.
// With "phone" it plays the start at the size of a phone held upright, with
// taps on the buttons that stand in for the keys there.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [url, port = '9334', dir = '.', how] = process.argv.slice(2);
const again = how === 'again', phone = how === 'phone';
if (!url) { console.error('usage: browser-test.mjs <address> [port] [folder]'); process.exit(2); }
mkdirSync(dir, { recursive: true });

const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error(`no browser on port ${port}`)); });
let id = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  const p = pending.get(m.id);
  if (!p) return;
  pending.delete(m.id);
  if (m.type === 'error') p.fail(new Error(`${m.error}: ${m.message}`)); else p.ok(m.result);
};
const send = (method, params = {}) => new Promise((ok, fail) => {
  pending.set(++id, { ok, fail: (e) => fail(new Error(`${method}: ${e.message}`)) });
  ws.send(JSON.stringify({ id, method, params }));
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send('session.new', { capabilities: {} });
// A browser allows one session at a time: always end it, also after an error.
const end = async (code) => { await send('session.end', {}).catch(() => {}); ws.close(); process.exit(code); };
process.on('uncaughtException', (e) => { console.error(String(e)); end(1); });
process.on('unhandledRejection', (e) => { console.error(String(e)); end(1); });
const { context } = await send('browsingContext.create', { type: 'tab' });
await send('browsingContext.navigate', { context, url, wait: 'complete' });
await send('browsingContext.setViewport', { context, viewport: phone ? { width: 390, height: 760 } : { width: 1280, height: 720 } });

/** Evaluates an expression in the page; promises are awaited. */
async function page(expression) {
  const r = await send('script.evaluate', { expression: `(async () => JSON.stringify(await (${expression})) ?? 'null')()`, target: { context }, awaitPromise: true });
  if (r.type === 'exception') throw new Error(`in the page: ${r.exceptionDetails.text}`);
  return JSON.parse(r.result.value);
}
const KEY = { Enter: '\uE007', Left: '\uE012', Right: '\uE014', Escape: '\uE00C', Control: '\uE009', Meta: '\uE03D', Backspace: '\uE003', Tab: '\uE004', Shift: '\uE008' };
const act = (actions) => send('input.performActions', { context, actions: [{ type: 'key', id: 'keyboard', actions }] });
const press = (key) => act([{ type: 'keyDown', value: KEY[key] ?? key }, { type: 'keyUp', value: KEY[key] ?? key }]);
const chord = (mod, key) => act([{ type: 'keyDown', value: KEY[mod] }, { type: 'keyDown', value: key }, { type: 'keyUp', value: key }, { type: 'keyUp', value: KEY[mod] }]);
const hold = (key, ms) => act([{ type: 'keyDown', value: KEY[key] }, { type: 'pause', duration: ms }, { type: 'keyUp', value: KEY[key] }]);
const type = (text) => act([...text].flatMap((c) => [{ type: 'keyDown', value: c }, { type: 'keyUp', value: c }]));
/** A mouse click at a place of the long workshop, given in its own coordinates. The place must be in view. */
async function clickWorkshop(x, y) {
  const r = await page(`(() => { const p = new DOMPoint(${x}, ${y}).matrixTransform(document.getElementById('scene').getScreenCTM()); return [p.x, p.y]; })()`);
  await send('input.performActions', { context, actions: [{ type: 'pointer', id: 'mouse', parameters: { pointerType: 'mouse' }, actions: [
    { type: 'pointerMove', x: Math.round(r[0]), y: Math.round(r[1]) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 30 }, { type: 'pointerUp', button: 0 }] }] });
}

async function shot(name) {
  const r = await send('browsingContext.captureScreenshot', { context });
  writeFileSync(join(dir, `${name}.png`), Buffer.from(r.data, 'base64'));
}
async function until(expression, what, ms = 60000) {
  const t0 = Date.now();
  for (;;) {
    const v = await page(expression);
    if (v) return Date.now() - t0;
    if (Date.now() - t0 > ms) throw new Error(`waited ${ms} ms for: ${what}`);
    await sleep(100);
  }
}
const report = {};
let failed = false;
function expect(name, ok, detail) {
  report[name] = ok ? 'ok' : `FAILED ${JSON.stringify(detail)}`;
  if (!ok) failed = true;
}

if (again) {
  try {
    await send('browsingContext.reload', { context, wait: 'complete' });
    report.address = await page(`location.href`);
    await until(`!!window.workshop`, 'the game to start', 15000);
    report.title = await page(`document.title`);
    report['tools kept'] = await page(`window.workshop.look().statuses.size`);
    const r = await page(`window.workshop.compiler.compile('#include <meta>\\nstatic_assert(^^int == ^^int);\\n')`);
    expect('the compiler works', r.exitCode === 0, r);
    report['server'] = await page(`fetch(location.href + '?probe=' + Date.now(), { cache: 'no-store' }).then(() => 'answers', () => 'unreachable')`);
    await shot('again');
  } catch (e) { report.stopped = String(e); failed = true; }
  console.log(JSON.stringify(report, null, 2));
  await end(failed ? 1 : 0);
}

if (phone) {
  /** Taps the middle of an element, or a point of the workshop given in its own coordinates. */
  const tapAt = (x, y) => send('input.performActions', { context, actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [
    { type: 'pointerMove', x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 40 }, { type: 'pointerUp', button: 0 }] }] });
  async function tap(selector, text) {
    const r = await page(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length && (${JSON.stringify(text ?? '')} === '' || e.textContent.includes(${JSON.stringify(text ?? '')}))); if (!el) return null; el.scrollIntoView({ block: 'nearest' }); const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()`);
    if (!r) throw new Error(`nothing to tap: ${selector} ${text ?? ''}`);
    await tapAt(r[0], r[1]);
    await sleep(120);
  }
  /** A tap at a place of the long workshop, given in its own coordinates. The place must be in view. */
  async function tapWorkshop(x, y) {
    const r = await page(`(() => { const p = new DOMPoint(${x}, ${y}).matrixTransform(document.getElementById('scene').getScreenCTM()); return [p.x, p.y]; })()`);
    await tapAt(r[0], r[1]);
  }
  /** Nothing may stick out of the screen to the side. */
  const fits = (name) => page(`(() => { const w = innerWidth; const out = [...document.querySelectorAll('#app *')].filter((e) => e.getClientRects().length && !e.closest('svg') && (e.getBoundingClientRect().right > w + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.tagName + '.' + e.className + '#' + e.id); return out.slice(0, 5); })()`).then((out) => expect(`${name}: nothing sticks out`, out.length === 0, out));
  try {
    const sep = url.includes('?') ? '&' : '?';
    await send('browsingContext.navigate', { context, url: `${url}${sep}touch`, wait: 'complete' });
    await page(`(localStorage.removeItem('cpp-reflection-game.save'), true)`);
    await send('browsingContext.navigate', { context, url: `${url}${sep}touch`, wait: 'complete' });
    await until(`!!window.workshop`, 'the game to start');
    report.address = await page(`location.href`);
    report.version = await page(`document.getElementById('version')?.textContent`);
    report.screen = await page(`[innerWidth, innerHeight]`);
    expect('the link to GitHub is in front of everything', await page(`(() => { const a = document.getElementById('report'), r = a.getBoundingClientRect(); return a.textContent === 'GitHub' && a.href === 'https://github.com/andreasbuhr/cpp_reflection_game' && a.target === '_blank' && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === a; })()`) === true);
    await sleep(400);
    await shot('p1-welcome');
    await fits('welcome');
    // The about page lies over the game; its link back closes it, and the game is not loaded again.
    const started = await page(`performance.timeOrigin`);
    await tap('.k', 'your data, licence, source code');
    await until(`(() => { const f = document.querySelector('#about iframe'); return !!f && !document.getElementById('about').hidden && f.contentDocument?.getElementById('gcc')?.hidden === false; })()`, 'the about page to open over the game');
    expect('the about page fills the screen and names the compiler', await page(`(() => { const r = document.querySelector('#about iframe').getBoundingClientRect(); return r.width === innerWidth && r.height >= innerHeight - 1; })()`) === true);
    await shot('p1b-about');
    await page(`(document.querySelector('#about iframe').contentDocument.getElementById('back').click(), true)`);
    await sleep(100);
    expect('"back to the game" closes it at once, and the game is still the same', await page(`document.getElementById('about').hidden && !document.getElementById('sheet').hidden`) === true && await page(`performance.timeOrigin`) === started);
    await tap('.k', 'into the workshop');
    expect('the welcome closes on a tap', await page(`document.getElementById('sheet').hidden`) === true);
    await sleep(300);
    await shot('p2-workshop');
    await fits('workshop');

    // The old dog lies in his bed beside the counter, where Theo comes in: in view from the start.
    expect('the dog lies asleep in his bed, in view, his ball beside him', await page(`(() => {
      const d = window.workshop.dog, b = document.getElementById('bed').getBoundingClientRect();
      return d.resting && d.asleep && d.ball.where === 'bed' && b.width > 40 && b.left >= 0 && b.right <= innerWidth
        && document.getElementById('dog').innerHTML.length > 1000 && document.getElementById('ball').innerHTML.includes('circle');
    })()`) === true);
    // A tap on the bubble bench: Theo walks there and the lesson opens.
    await tapWorkshop(547, 372);
    await until(`window.workshop.sheet?.kind === 'lesson'`, 'Theo to reach the bench and open the lesson', 8000);
    await sleep(300);
    await shot('p3-lesson');
    await fits('lesson');
    await tap('.k', 'try it');
    expect('the first order opens', await page(`window.workshop.sheet?.kind`) === 'order');
    await tap('.gap textarea');
    await type('^int');
    await sleep(200);
    await shot('p4-typing');
    await fits('order');
    await tap('.k[data-act="submit"]');
    await until(`document.getElementById('verdict').className.includes('bad')`, 'the verdict on a wrong answer', 120000);
    expect('the gap keeps the typing place after a wrong answer', await page(`document.activeElement?.tagName`) === 'TEXTAREA');
    expect('under the message stands what to change', await page(`document.querySelector('#details .tip')?.textContent ?? ''`) === 'The reflection operator is two carets: ^^');
    await tap('.k', "the compiler's own words");
    expect("a tap shows the compiler's own words", /error: expected primary-expression before '\^' token/.test(await page(`document.querySelector('#words .raw')?.textContent ?? ''`)));
    await sleep(300);
    await shot('p5a-own-words');
    await tap('.k', "hide the compiler's own words");
    expect('and a tap hides them again', await page(`document.querySelector('#words .raw')`) === null);
    await sleep(500);
    await shot('p5-not-yet');
    await fits('not yet');

    // The lesson can be looked up from the order, and what was typed stays.
    await tap('.k', 'the lesson');
    expect('the lesson opens from the order', await page(`window.workshop.sheet?.state`) === 'reading');
    await sleep(300);
    await shot('p5b-lesson-again');
    await fits('lesson during an order');
    await tap('.k', 'back to the order');
    expect('back at the order, with what was typed', await page(`window.workshop.sheet?.state + ' ' + document.querySelector('.gap textarea').value + ' ' + document.activeElement?.tagName`) === 'typing ^int TEXTAREA');

    // The right answer, its first two signs from the row of symbols.
    for (let i = 0; i < 4; i++) await press('Backspace');
    const answer = await page(`window.workshop.sheet.order.answer`);
    await tap('.symbols button', '^');
    await tap('.symbols button', '^');
    const typed = await page(`document.querySelector('.gap textarea').value`);
    expect('the symbol buttons type', typed === '^^', typed);
    // The quotation mark is one of them: one straight mark, not a pair.
    await tap('.symbols button', '"');
    expect('the quotation mark button types one straight mark', await page(`document.querySelector('.gap textarea').value`) === '^^"');
    await press('Backspace');
    expect('all sixteen signs are there, in one or two rows', await page(`(() => { const b = [...document.querySelectorAll('#symbols [data-ch]')]; const tops = new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))); return b.map((x) => x.dataset.ch).join('') + ' ' + (tops.size <= 2) + ' ' + b.every((x) => x.getBoundingClientRect().right <= innerWidth); })()`) === '^[]:()<>{}"_=;*& true true');
    // A long line wraps on a phone. The typing field and the coloured text under it
    // have to break at the same places, whatever is typed or deleted: a line of the
    // field that is out of sight cannot be reached with the caret.
    const wraps = await page(`(() => {
      const area = document.querySelector('.gap textarea'), layer = document.querySelector('.gap pre'), was = area.value;
      const lh = parseFloat(getComputedStyle(layer).lineHeight), bad = [];
      let most = 0;
      for (let n = 70; n >= 0; n--) {
        area.value = 'constexpr std::meta::info r = ^^store::sort(1, 2); // and some more to be sure'.slice(0, n);
        area.dispatchEvent(new Event('input'));
        const drawn = Math.round(layer.getBoundingClientRect().height / lh), field = Math.round(area.scrollHeight / lh), shown = Math.round(area.clientHeight / lh);
        most = Math.max(most, drawn);
        if (field > shown || field !== drawn || area.scrollTop !== 0) bad.push([n, drawn, field, shown, area.scrollTop]);
      }
      area.value = was; area.dispatchEvent(new Event('input'));
      return { most, bad, inset: getComputedStyle(document.documentElement).getPropertyValue('--area-inset') };
    })()`);
    expect('a wrapped line that is shortened keeps all of its lines in reach', wraps.most >= 2 && wraps.bad.length === 0 && wraps.inset !== '', wraps);
    await type(answer.slice(2));
    await tap('.k[data-act="submit"]');
    await until(`window.workshop.sheet?.state === 'done'`, 'the order to be solved', 30000);
    report.verdict = await page(`document.getElementById('verdict').textContent`);
    await sleep(1500);
    await shot('p6-solved');
    await fits('solved');
    await sleep(1500);
    // A solved order can be tried further, by taps too: nothing is counted.
    const logBefore = await page(`JSON.stringify(window.workshop.save.log)`);
    await tap('.k', 'try another answer');
    await sleep(300);
    expect('the line is open again, with the symbol buttons', await page(`window.workshop.sheet.state + ' ' + !document.getElementById('symbols').hidden + ' ' + document.activeElement?.tagName`) === 'typing true TEXTAREA');
    await type('x');
    await tap('.k[data-act="submit"]');
    await until(`document.getElementById('verdict').className === 'verdict bad'`, 'the compiler to refuse the changed answer', 30000);
    await shot('p6-again');
    await fits('trying again');
    expect('trying further records nothing', await page(`JSON.stringify(window.workshop.save.log)`) === logBefore);
    await tap('.k', 'back to the workshop');
    expect('back in the workshop', await page(`document.getElementById('sheet').hidden`) === true);
    // The tool Theo has now stands on its bench as a small card. The next new tool waits at the same bench.
    const bench = await page(`(() => {
    const lit = [...document.querySelectorAll('#scene .glow.on')].map((g) => g.dataset.at);
    const tiles = [...document.querySelectorAll('#scene .tile')].map((t) => t.dataset.tool + ':' + t.dataset.tier);
    const tile = document.querySelector('#scene .tile')?.getBoundingClientRect();
    return { lit, tiles, w: Math.round(tile?.width ?? 0) };
  })()`);
    expect('the earned tool stands on the bench, the next new one beside it in outline, and the bench glows', bench.lit.join() === 'bubbles' && bench.tiles.join() === 'reflect-type:1,info-compare:0' && bench.w >= 12, bench);

    // The test clock is hidden: its buttons appear after 15 taps on the sign of the counter.
    expect('no test clock before the taps', await page(`!document.querySelector('[data-act=h4]')`) === true);
    // From the bubble bench the counter is out of sight on a phone: Theo walks back past the dog's bed first.
    for (const x of [384, 299]) {
      await tapWorkshop(x, 600);
      await until(`Math.abs(window.workshop.theoX - ${x}) < 1`, `Theo to walk to ${x}`, 6000);
      await sleep(600);
    }
    for (let i = 0; i < 15; i++) { await tapWorkshop(210, 322); await sleep(50); }
    await until(`!!document.querySelector('[data-act=h4]')`, 'the test clock to be switched on by 15 taps', 5000);
    expect('the switch is stored with the progress', await page(`JSON.parse(localStorage.getItem('cpp-reflection-game.save')).testing`) === true);
    expect('the taps open nothing', await page(`document.getElementById('sheet').hidden`) === true);

    // Four hours later: a tap on the counter serves the order.
    await tap('.k', '4 hours');
    await sleep(300);
    await tapWorkshop(210, 420);
    await until(`window.workshop.sheet?.kind === 'order'`, 'Theo to reach the counter and take the order', 8000);
    const second = await page(`window.workshop.sheet.order`);
    await tap('.gap textarea');
    await type(second.answer);
    await sleep(200);
    await shot('p7-counter-order');
    await fits('counter order');
    await tap('.k[data-act="submit"]');
    await until(`window.workshop.sheet?.state === 'done'`, 'the counter order to be solved', 30000);
    report['verdict at the counter'] = await page(`document.getElementById('verdict').textContent`);
    await sleep(700);
    await tap('.k', 'back to the workshop');
    await sleep(300);
    await tap('#board');
    await sleep(300);
    expect('a tap on the tool wall opens the list', await page(`document.getElementById('wall').hidden`) === false);
    await shot('p8-tool-wall');
    await fits('tool wall');
    // A tap on a tool Theo has: its lesson, and from there back to the list.
    await tap('#wall .tool[data-tool]');
    await sleep(300);
    expect('a tap on a tool in the list opens its lesson', await page(`window.workshop.sheet?.kind + ' ' + window.workshop.sheet?.from`) === 'lesson wall');
    await fits('lesson from the tool wall');
    await tap('.k', 'back to the tool wall');
    await sleep(200);
    expect('the lesson leads back to the list', await page(`document.getElementById('wall').hidden === false && document.getElementById('sheet').hidden`) === true);
    await tap('.k', 'close');
    expect('the list closes', await page(`document.getElementById('wall').hidden`) === true);

    // The project room: a tap into the passage beside the counter, and the scene changes.
    const before = await page(`JSON.stringify([window.workshop.save.log, window.workshop.save.attempts ?? null])`);
    await tapWorkshop(58, 520);
    await until(`window.workshop.scene === 'room'`, 'Theo to walk through the passage into the project room', 10000);
    await until(`/^The project room/.test(document.getElementById('prompt').textContent)`, 'Theo to come into the project room', 6000);
    await sleep(300);
    expect('the room is another scene: dark, without tools, dog or mouse', await page(`document.getElementById('app').classList.contains('room') && document.querySelectorAll('#wall-art .hang').length === 0 && document.getElementById('dog-layers').style.display === 'none' && document.querySelectorAll('[data-stand][data-state=locked]').length === 6`) === true);
    await shot('p9-project-room');
    await fits('project room');
    await tap('#board');
    await sleep(200);
    expect('there is no tool wall to open in the room', await page(`document.getElementById('wall').hidden`) === true);
    expect('the page around the game is dark too', await page(`getComputedStyle(document.body).backgroundColor`) === 'rgb(56, 53, 65)', await page(`getComputedStyle(document.body).backgroundColor`));
    await page(`(window.workshop.project('label-maker'), true)`);
    await sleep(300);
    expect('a project opens without the keyboard: the task is read first', await page(`document.activeElement !== document.querySelector('.gap textarea')`) === true);
    await fits('project');
    expect('the code field has a name that Safari does not take for a contact form', await page(`document.querySelector('.gap textarea').name`) === 'search');
    await tap('.gap textarea');
    await sleep(150);
    expect('while the keyboard is open the corner steps aside', await page(`getComputedStyle(document.getElementById('corner')).visibility`) === 'hidden');
    await page(`(() => { const a = document.querySelector('.gap textarea'); a.setSelectionRange(a.value.length, a.value.length); return true; })()`);
    const untouched = await page(`document.querySelector('.gap textarea').value`);
    expect('nothing to undo yet: both keys are pale', await page(`[...document.querySelectorAll('#symbols [data-edit]')].map((b) => b.getAttribute('aria-disabled')).join()`) === 'true,true');
    await type(' // mine');
    await sleep(600);
    const mine = await page(`document.querySelector('.gap textarea').value`);
    // Undo and redo, which the keyboard of a phone has no keys for.
    expect('over a sheet with code the link in the corner takes no taps: a key beneath it gets them', await page(`getComputedStyle(document.getElementById('report')).pointerEvents`) === 'none');
    expect('there is something to undo, and nothing to redo', await page(`[...document.querySelectorAll('#symbols [data-edit]')].map((b) => b.getAttribute('aria-disabled')).join()`) === 'false,true');
    await tap('#symbols [data-edit=undo]');
    const once = await page(`document.querySelector('.gap textarea').value`);
    expect('the undo key takes back the word that was typed last', once.length < mine.length && once.length >= untouched.length && mine.startsWith(once), once);
    let taps = 1;
    while (taps < 12 && await page(`!document.querySelector('#symbols [data-edit=undo]').classList.contains('off')`)) { await tap('#symbols [data-edit=undo]'); taps++; }
    expect('and tapped again, all that was typed, and no more than that', await page(`document.querySelector('.gap textarea').value`) === untouched && taps > 1 && taps < 9, `${taps} taps`);
    await tap('#symbols [data-edit=undo]');
    expect('a pale key does nothing', await page(`document.querySelector('.gap textarea').value`) === untouched);
    expect('the keyboard stays as it was', await page(`document.activeElement === document.querySelector('.gap textarea')`) === true);
    for (let i = 0; i < taps; i++) await tap('#symbols [data-edit=redo]');
    expect('the redo key makes it again', await page(`document.querySelector('.gap textarea').value`) === mine && await page(`document.querySelector('#symbols [data-edit=redo]').classList.contains('off')`) === true);
    await sleep(600);
    expect('what is typed is kept at once', /\/\/ mine$/.test(mine) && await page(`JSON.parse(localStorage.getItem('cpp-reflection-game.save')).projects['label-maker'].code`) === mine, mine);
    await tap('.k[data-act="submit"]');
    await until(`!document.getElementById('tests').hidden`, 'the tests of the project to be run', 40000);
    expect('seven tests, the one that can be seen first, and it does not hold yet', await page(`(() => { const l = [...document.querySelectorAll('#tests li')]; return l.length === 7 && l[0].className === 'fails' && l.filter((x) => x.querySelector('.unseen')).length === 6; })()`) === true, await page(`document.getElementById('tests').textContent`));
    await page(`(() => { window.__opened = []; window.open = (...a) => { window.__opened.push(a); return null; }; window.__copied = []; document.addEventListener('copy', () => { const a = document.activeElement; window.__copied.push(a instanceof HTMLTextAreaElement ? a.value.slice(a.selectionStart, a.selectionEnd) : String(getSelection())); }); return true; })()`);
    await tap('#bug .k', 'this should compile');
    await sleep(150);
    expect('a tap reports a bug of the compiler: the report is copied and a new issue opens', await page(`window.__opened.length === 1 && window.__opened[0][0].startsWith('https://github.com/andreasbuhr/cpp_reflection_game/issues/new?') && window.__copied.length === 1 && window.__copied[0].includes('// mine') && window.__copied[0].includes('namespace t6') && /^Copied\\./.test(document.querySelector('#bug .bug-note').textContent)`) === true, await page(`JSON.stringify([window.__opened, window.__copied.length, document.querySelector('#bug .bug-note')?.textContent])`));
    await sleep(500);
    await shot('p10-project');
    await fits('project with its tests');
    await tap('.k', 'back to the room');
    await sleep(300);
    expect('the project is begun, not finished', await page(`window.workshop.save.projects['label-maker'].done === null && document.getElementById('sheet').hidden`) === true);
    await page(`(window.workshop.project('label-maker'), true)`);
    await sleep(200);
    expect('the code is there exactly as it was left', await page(`document.querySelector('.gap textarea').value`) === mine);
    await tap('.k', 'back to the room');
    expect('the room wrote nothing to the answers', await page(`JSON.stringify([window.workshop.save.log, window.workshop.save.attempts ?? null])`) === before);
    await tap('[data-go=shop]');
    await until(`window.workshop.scene === 'shop'`, 'Theo to walk back into the workshop', 10000);
    await sleep(600);
    expect('the workshop is back, with its tools and its dog', await page(`!document.getElementById('app').classList.contains('room') && document.querySelectorAll('#wall-art .hang').length > 0 && document.getElementById('dog-layers').style.display === ''`) === true);
    await fits('back in the workshop');
    expect('and the page is light again', await page(`getComputedStyle(document.body).backgroundColor`) !== 'rgb(56, 53, 65)');
  } catch (e) {
    report.stopped = String(e);
    failed = true;
    try { await shot('stopped'); } catch { /* no picture then */ }
  }
  console.log(JSON.stringify(report, null, 2));
  await end(failed ? 1 : 0);
}

try {
  // A new game.
  await page(`(localStorage.removeItem('cpp-reflection-game.save'), true)`);
  const t0 = Date.now();
  await send('browsingContext.navigate', { context, url, wait: 'complete' });
  await until(`!!window.workshop`, 'the game to start');
  report.browser = await page(`navigator.userAgent`);
  report.address = await page(`location.href`);
  report.version = await page(`document.getElementById('version')?.textContent`);
  await shot('1-welcome');
  expect('the link to GitHub is in front of everything', await page(`(() => { const a = document.getElementById('report'), r = a.getBoundingClientRect(); return a.textContent === 'GitHub' && a.href === 'https://github.com/andreasbuhr/cpp_reflection_game' && a.target === '_blank' && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === a; })()`) === true);
  expect('welcome is shown', await page(`document.querySelector('#slip h1')?.textContent`) === 'You are Theo. This is your workshop.');

  // The about page opens over the game and closes at once: the game is not loaded again.
  const started = await page(`performance.timeOrigin`);
  await press('i');
  await until(`(() => { const f = document.querySelector('#about iframe'); return !!f && !document.getElementById('about').hidden && f.contentDocument?.getElementById('gcc')?.hidden === false; })()`, 'the about page to open over the game');
  report.compiler = await page(`document.querySelector('#about iframe').contentDocument.getElementById('gcc').textContent.replace(/\\s+/g, ' ').trim()`);
  expect('the about page names the exact compiler: its version and the commit it was built from', /is g\+\+ \(GCC\) \d+\.\d+\.\d+ \d{8}.*, built from commit [0-9a-f]{40} of/.test(report.compiler), report.compiler);
  expect('links to other websites open a tab of their own', await page(`[...document.querySelector('#about iframe').contentDocument.querySelectorAll('a[href^=http]')].every((a) => a.target === '_blank')`) === true);
  await shot('1b-about');
  await press('Escape');
  const closing = await page(`(async () => { const t = performance.now(); while (!document.getElementById('about').hidden && performance.now() - t < 3000) await new Promise((r) => setTimeout(r, 10)); return document.getElementById('about').hidden; })()`);
  expect('Esc closes it', closing === true);
  expect('the game was not loaded again, and the welcome is still there', await page(`performance.timeOrigin`) === started && await page(`document.querySelector('#slip h1')?.textContent`) === 'You are Theo. This is your workshop.');
  await press('i');
  await until(`!document.getElementById('about').hidden`, 'the about page to open again');
  await sleep(150);
  await press('Enter');
  await until(`document.getElementById('about').hidden`, 'Enter on "back to the game" to close the about page');
  expect('and again the same game', await page(`performance.timeOrigin`) === started);

  // Into the workshop, to the bubble bench.
  await press('Enter');
  const x0 = await page(`document.getElementById('theo').getAttribute('transform')`);
  await hold('Right', 260);
  await sleep(150);
  const x1 = await page(`document.getElementById('theo').getAttribute('transform')`);
  expect('Theo walks', x0 !== x1, { x0, x1 });
  const prompt = await page(`document.getElementById('prompt').textContent`);
  expect('Theo reaches the bubble bench', /bubble bench.*New tool/.test(prompt), prompt);
  // What is in reach glows: here the new tool, which lies on the bench in outline. Nothing else is lit.
  const reach = await page(`(() => {
    const lit = [...document.querySelectorAll('#scene .glow.on')];
    const tiles = [...document.querySelectorAll('#scene .tile')].map((t) => t.dataset.tool + ':' + t.dataset.tier);
    return { lit: lit.map((g) => g.dataset.at), seen: lit.length ? Number(getComputedStyle(lit[0]).opacity) : 0, w: lit[0]?.getBoundingClientRect().width ?? 0, tiles };
  })()`);
  expect('the bench in reach glows, with the new tool on it', reach.lit.join() === 'bubbles' && reach.seen > 0.5 && reach.w > 40 && reach.tiles.join() === 'reflect-type:0', reach);
  await shot('2-workshop');
  // The old dog lies in his bed beside the counter, where Theo comes in: in view from the start, on a phone too.
  expect('the dog lies asleep in his bed, in view, his ball beside him', await page(`(() => {
    const d = window.workshop.dog, b = document.getElementById('bed').getBoundingClientRect();
    return d.resting && d.asleep && d.ball.where === 'bed' && b.width > 40 && b.left >= 0 && b.right <= innerWidth
      && document.getElementById('dog').innerHTML.length > 1000 && document.getElementById('ball').innerHTML.includes('circle');
  })()`) === true);

  // The lesson, then a wrong answer.
  await press('Enter');
  expect('the lesson opens', await page(`window.workshop.sheet?.kind`) === 'lesson');
  await shot('3-lesson');
  await press('Enter');
  expect('the first order opens', await page(`window.workshop.sheet?.kind`) === 'order');
  expect('the gap has the typing place', await page(`document.activeElement?.tagName`) === 'TEXTAREA');
  await type('^int');
  expect('typed text arrives', await page(`document.querySelector('.gap textarea').value`) === '^int');
  await press('Enter');
  report['compiler ready after (ms)'] = Date.now() - t0;
  report['first compile, with waiting (ms)'] = await until(`document.getElementById('verdict').className.includes('bad')`, 'the verdict on a wrong answer', 120000);
  report['what the compiler says'] = await page(`document.getElementById('verdict').textContent`);
  // Under the words of the compiler: what to change. And on a key, everything the compiler said.
  expect('under the message stands what to change', await page(`document.querySelector('#details .tip')?.textContent ?? ''`) === 'The reflection operator is two carets: ^^');
  await chord('Control', 'g');
  expect("Ctrl G shows the compiler's own words, with the line of the code as it is seen", /^line 1:\d+: error: expected primary-expression before '\^' token$/m.test(await page(`document.querySelector('#words .raw')?.textContent ?? ''`)));
  expect('the typing place stays in the gap', await page(`document.activeElement?.tagName`) === 'TEXTAREA');
  await sleep(300);
  await shot('4a-own-words');
  await chord('Control', 'g');
  expect('and the same key hides them again', await page(`document.querySelector('#words .raw')`) === null);
  await sleep(500);
  await shot('4-not-yet');

  // The lesson can be looked up from the order. Keys do not reach the answer meanwhile, and what was typed stays.
  await chord('Control', 'l');
  expect('the lesson opens from the order', await page(`window.workshop.sheet?.state`) === 'reading');
  await type('x');
  await sleep(300);
  await shot('4b-lesson-again');
  await press('Enter');
  await sleep(300);
  expect('back at the order, with what was typed', await page(`window.workshop.sheet?.state + ' ' + document.querySelector('.gap textarea').value + ' ' + document.activeElement?.tagName`) === 'typing ^int TEXTAREA');

  // The right answer: delete what is there and type it.
  for (let i = 0; i < 4; i++) await press('Backspace');
  const answer = await page(`window.workshop.sheet.order.answer`);
  await type(answer);
  expect('the gap shows what was typed', await page(`document.querySelector('.gap pre').textContent.trim()`) === answer);
  await press('Enter');
  report['second compile (ms)'] = await until(`window.workshop.sheet?.state === 'done'`, 'the order to be solved', 30000);
  report['verdict'] = await page(`document.getElementById('verdict').textContent`);
  await sleep(900);
  await shot('5-solved');
  await sleep(1600);
  await shot('6-dance');
  // A solved order can be tried further: E, change the line, compile again. It counts for nothing.
  const logBefore = await page(`JSON.stringify(window.workshop.save.log)`);
  const countsBefore = await page(`(() => { const o = window.workshop.sheet; return [o.attempts, o.hints, o.shown, o.lesson].join(' '); })()`);
  expect('a solved order offers to try another answer', /try another answer/.test(await page(`document.getElementById('foot').textContent`)));
  await press('e');
  expect('E opens the line again, and types nothing', await page(`window.workshop.sheet.state + ' ' + document.querySelector('.gap textarea').value + ' ' + document.activeElement?.tagName`) === `typing ${answer} TEXTAREA`);
  await type('x');
  await press('Enter');
  await until(`document.getElementById('verdict').className === 'verdict bad'`, 'the compiler to refuse the changed answer', 30000);
  await shot('6-again-wrong');
  await press('Backspace');
  for (const combo of ['h', 'l']) await chord('Control', combo);
  await press('Enter');
  await until(`/compiles too/.test(document.getElementById('verdict').textContent)`, 'the compiler to take the answer again', 30000);
  expect('trying further counts for nothing: no answer recorded, no hint, no lesson', await page(`JSON.stringify(window.workshop.save.log)`) === logBefore
    && await page(`(() => { const o = window.workshop.sheet; return [o.attempts, o.hints, o.shown, o.lesson, o.state, !!document.querySelector('.reading')].join(' '); })()`) === `${countsBefore} typing false`);
  expect('Esc then leads on', /Esc\s*back to the workshop/.test(await page(`document.getElementById('foot').textContent`)));
  await press('Escape');
  await sleep(300);
  expect('back in the workshop', await page(`document.getElementById('sheet').hidden`) === true);
  // The tool Theo has now stands on its bench as a small card. The next new tool waits at the same bench.
  const bench = await page(`(() => {
    const lit = [...document.querySelectorAll('#scene .glow.on')].map((g) => g.dataset.at);
    const tiles = [...document.querySelectorAll('#scene .tile')].map((t) => t.dataset.tool + ':' + t.dataset.tier);
    const tile = document.querySelector('#scene .tile')?.getBoundingClientRect();
    return { lit, tiles, w: Math.round(tile?.width ?? 0) };
  })()`);
  expect('the earned tool stands on the bench, the next new one beside it in outline, and the bench glows', bench.lit.join() === 'bubbles' && bench.tiles.join() === 'reflect-type:1,info-compare:0' && bench.w >= 12, bench);
  expect('the answer is saved', (await page(`JSON.parse(localStorage.getItem('cpp-reflection-game.save')).log.length`)) === 1);
  // A sitting has an end: after the first tool it offers two more, and is not done yet.
  const sitting = await page(`(() => { const v = window.workshop.look(); return { newLeft: v.newLeft, closed: v.closed, sign: !!document.querySelector('[data-sign="closed"]') }; })()`);
  expect('the sitting offers two more new tools', sitting.newLeft === 2 && sitting.closed === false && sitting.sign === false, sitting);

  // Seldom, a mouse runs through the workshop: in, a stop to sniff, and out again.
  await page(`window.workshop.mouseIn(0)`);
  await until(`window.workshop.mouse.running`, 'the mouse to come', 5000);
  await until(`window.workshop.mouse.pose === 'sit'`, 'the mouse to sit up', 8000);
  await sleep(250);
  await shot('6a-mouse');
  expect('the mouse sits up in view', await page(`(() => { const b = document.getElementById('mouse').getBoundingClientRect(); return b.width > 8 && b.left > 0 && b.right < innerWidth; })()`) === true);
  await until(`!window.workshop.mouse.running`, 'the mouse to leave', 12000);
  expect('nothing of the mouse stays', await page(`document.getElementById('mouse').innerHTML`) === '');

  // Very seldom the dog brings Theo his ball and waits. B throws it; the dog
  // fetches it and carries it back to his bed. He is slow, so he is hurried here.
  await page(`(window.workshop.dog.haste = 5, window.workshop.dogDo('ball'))`);
  await until(`window.workshop.dog.wants`, 'the dog to bring his ball', 20000);
  await page(`window.workshop.dog.haste = 1`);
  await sleep(300);
  await shot('6c-dog-ball');
  expect('the dog stands beside Theo, the ball on the floor between them', await page(`(() => { const d = window.workshop.dog, x = window.workshop.theoX; return d.ball.where === 'floor' && Math.abs(d.x - x) > 90 && Math.abs(d.x - x) < 130 && Math.abs(d.ball.x - x) < Math.abs(d.x - x); })()`) === true);
  expect('the prompt offers to throw the ball', /his ball.*throw it/.test(await page(`document.getElementById('prompt').textContent`)));
  await press('b');
  await until(`window.workshop.dog.ball.where === 'air'`, 'the ball to fly', 3000);
  await shot('6d-dog-throw');
  expect('the prompt is the old one again', !/his ball/.test(await page(`document.getElementById('prompt').textContent`)));
  await page(`window.workshop.dog.haste = 6`);
  await until(`window.workshop.dog.resting && window.workshop.dog.asleep`, 'the dog to come back to his bed', 30000);
  await page(`window.workshop.dog.haste = 1`);
  expect('the dog is back in his bed, and so is the ball', await page(`(() => { const d = window.workshop.dog; return d.ball.where === 'bed' && d.front === 0 && d.rear === 0 && document.getElementById('ball').innerHTML.includes('circle'); })()`) === true);

  // Left alone, Theo does a trick. It starts by itself in the quiet workshop,
  // and the next key ends it at once and still does what it always does.
  await page(`window.workshop.trickIn(0.3)`);
  await until(`window.workshop.theo.act === 'trick'`, 'a trick to start by itself', 5000);
  await sleep(500);
  await shot('6b-trick');
  // P practises at the bench. The key itself must not land in the answer.
  await press('p');
  expect('a key ends the trick at once', await page(`window.workshop.theo.act === '' && !window.workshop.theo.busy`) === true);
  expect('P opens a practice order', await page(`window.workshop.sheet?.why`) === 'extra');
  expect('the practice order starts empty', await page(`document.querySelector('.gap textarea')?.value`) === '', await page(`document.querySelector('.gap textarea')?.value`));
  await press('Escape');
  expect('Esc steps away from it', await page(`document.getElementById('sheet').hidden`) === true);

  // The test clock is hidden: H does nothing until the sign of the counter was clicked 15 times.
  await press('h');
  expect('H does nothing before the test clock is switched on', await page(`window.workshop.save.clockOffset`) === 0);
  for (let i = 0; i < 15; i++) await clickWorkshop(210, 322);
  expect('15 clicks on the sign of the counter switch the test clock on', await page(`window.workshop.save.testing`) === true);
  expect('the switch is stored with the progress', await page(`JSON.parse(localStorage.getItem('cpp-reflection-game.save')).testing`) === true);
  await until(`/^The counter/.test(document.getElementById('prompt').textContent)`, 'Theo to walk to the counter', 8000);

  // Four hours later an order waits at the counter.
  await press('h');
  await sleep(150);
  expect('after four hours the tool on the wall nods', await page(`window.workshop.welcome.kind === 'hours' && document.querySelectorAll('#wall-art .hang[transform]').length === 1`) === true);
  const atCounter = await page(`document.getElementById('prompt').textContent`);
  expect('an order waits at the counter', /The counter\. One order waits/.test(atCounter), atCounter);
  await shot('7-counter');
  await press('Enter');
  const second = await page(`window.workshop.sheet?.order.answer`);
  await type(second);
  await press('Enter');
  await until(`window.workshop.sheet?.state === 'done'`, 'the counter order to be solved', 30000);
  report['verdict at the counter'] = await page(`document.getElementById('verdict').textContent`);
  await sleep(700);
  await press('Enter');
  await press('t');
  await sleep(200);
  await shot('8-tool-wall');
  // Enter on the picked tool: its lesson, and from there back to the list.
  expect('a tool is picked in the list', await page(`document.querySelectorAll('#wall .tool.picked').length`) === 1);
  await press('Enter');
  await sleep(200);
  expect('Enter in the list opens the lesson of the picked tool', await page(`window.workshop.sheet?.kind + ' ' + window.workshop.sheet?.from`) === 'lesson wall');
  await shot('8b-lesson-from-wall');
  await press('Enter');
  await sleep(200);
  expect('the lesson leads back to the list', await page(`document.getElementById('wall').hidden === false && document.getElementById('sheet').hidden`) === true);
  await press('Escape');
  expect('the list closes', await page(`document.getElementById('wall').hidden`) === true);

  // The project room: Theo walks on to the left, and the scene changes.
  const answers = await page(`JSON.stringify([window.workshop.save.log, window.workshop.save.attempts ?? null])`);
  await act([{ type: 'keyDown', value: KEY.Left }]);
  await until(`window.workshop.scene === 'room'`, 'Theo to walk out of the workshop to the left', 25000);
  await act([{ type: 'keyUp', value: KEY.Left }]);
  await until(`/^The project room/.test(document.getElementById('prompt').textContent)`, 'Theo to come into the project room', 6000);
  expect('the room is another scene: dark, without tools, dog or mouse', await page(`document.getElementById('app').classList.contains('room') && document.querySelectorAll('#wall-art .hang').length === 0 && document.getElementById('dog-layers').style.display === 'none' && document.querySelectorAll('[data-stand]').length === 6`) === true);
  expect('with few tools every project is under its dust sheet', await page(`document.querySelectorAll('[data-stand][data-state=locked]').length`) === 6);
  expect('the room says when the first project opens', /first project opens when you have 10 tools/.test(await page(`document.getElementById('prompt').textContent`)));
  await sleep(400);
  await shot('9-project-room');
  await press('t');
  expect('T opens no tool wall here', await page(`document.getElementById('wall').hidden`) === true);
  await act([{ type: 'keyDown', value: KEY.Left }]);
  await until(`/dust sheet/.test(document.getElementById('prompt').textContent)`, 'Theo to reach a stand', 8000);
  await act([{ type: 'keyUp', value: KEY.Left }]);
  await press('Enter');
  expect('a project under its dust sheet does not open', await page(`document.getElementById('sheet').hidden`) === true);

  // A project (opened by hand here: the play-through has too few tools).
  await page(`(window.workshop.project('label-maker'), true)`);
  await sleep(300);
  const project = await page(`import('./src/projects.js').then((m) => { const p = m.PROJECT.get('label-maker'); return { start: p.start, solution: p.solution, tests: p.tests.length + 1 }; })`);
  expect('the project opens with its starting text', await page(`document.querySelector('.gap textarea').value`) === project.start);
  await chord('Control', KEY.Enter);
  await until(`!document.getElementById('tests').hidden`, 'the tests of the project to be run', 40000);
  expect('the tests are listed, the one that can be seen first; it does not hold yet', await page(`(() => { const l = [...document.querySelectorAll('#tests li')]; return l.length === ${project.tests} && l[0].className === 'fails' && !l[0].querySelector('.unseen') && l.filter((x) => x.querySelector('.unseen')).length === ${project.tests} - 1; })()`) === true, await page(`document.getElementById('tests').textContent`));
  expect('of a test that is not shown only the name is told', await page(`[...document.querySelectorAll('#tests li')].filter((x) => x.querySelector('.unseen')).every((x) => !x.querySelector('.notes'))`) === true);
  expect('the test that can be seen says what the code gave', / This check does not hold\. Your code gave "--"\.$/.test(await page(`document.querySelector('#tests li .notes')?.textContent ?? ''`)));
  expect("the compiler's own words are offered, without those about the tests that are not shown", await page(`(() => { document.querySelector('[data-act="words"]').click(); const t = document.querySelector('#words .raw')?.textContent ?? ''; document.querySelector('[data-act="words"]').click(); return /static assertion failed/.test(t) && /Left out: what the compiler said at the tests that are not shown/.test(t) && !/puzzle\.cpp|game\.h|workshop_/.test(t); })()`) === true);
  expect('nothing is finished', await page(`window.workshop.save.projects['label-maker']?.done ?? null`) === null);

  // "This should compile": the report of a bug of the compiler. The new tab is caught here, so that nothing leaves the test.
  await page(`(() => { window.__opened = []; window.open = (...a) => { window.__opened.push(a); return null; }; window.__copied = []; document.addEventListener('copy', () => { const a = document.activeElement; window.__copied.push(a instanceof HTMLTextAreaElement ? a.value.slice(a.selectionStart, a.selectionEnd) : String(getSelection())); }); return true; })()`);
  expect('after a compile that did not pass, a bug of the compiler can be reported', await page(`!document.getElementById('bug').hidden && /this should compile: report a compiler bug/.test(document.querySelector('#bug .k')?.textContent ?? '')`) === true);
  await chord('Control', 'b');
  await sleep(150);
  const sent = await page(`({ opened: window.__opened, copied: window.__copied, note: document.querySelector('#bug .bug-note')?.textContent ?? '', focus: document.activeElement === document.querySelector('.gap textarea') })`);
  expect('Ctrl B opens a new issue of the game on github.com, and the code is not in its address', sent.opened.length === 1 && sent.opened[0][0].startsWith('https://github.com/andreasbuhr/cpp_reflection_game/issues/new?title=This%20should%20compile') && sent.opened[0][1] === '_blank' && !/include|flag|static_assert/.test(sent.opened[0][0]), JSON.stringify(sent.opened));
  const copied = sent.copied[0] ?? '';
  expect('the report is copied: all of the source, with the tests that are not shown', sent.copied.length === 1 && copied.includes('#include <meta>') && copied.includes(project.start) && copied.includes('struct Settings {') && copied.includes('static_assert(flag(^^Settings::max_retries) == "--max-retries");') && copied.includes('namespace t6 { struct Other { bool verbose; bool help; }; }'), copied.slice(0, 300));
  expect('with what the compiler said, and which compiler it is', /static assertion failed/.test(copied) && /- Compiler: g\+\+ \(GCC\) \d+\.\d+\.\d+ \d{8}.*, built from GCC commit [0-9a-f]{40}/.test(copied) && /- Flags: `-std=c\+\+26 -freflection -fsyntax-only -fconstexpr-depth=128`/.test(copied), copied.slice(0, 500));
  expect('and nothing about the browser', !/Mozilla|Firefox|Gecko/.test(copied));
  expect('the sheet says what to do next, and typing goes on', /^Copied\. A new issue has opened on github\.com/.test(sent.note) && sent.focus === true, sent.note);
  // A browser that does not let the game copy: the report is shown, to be copied by hand.
  await page(`(() => { const real = document.execCommand.bind(document); document.execCommand = (c, ...r) => (c === 'copy' ? false : real(c, ...r)); return true; })()`);
  await chord('Control', 'b');
  await sleep(150);
  expect('if it cannot be copied, the report is shown to be copied by hand', await page(`(() => { const a = document.getElementById('bug-text'); return !!a && a.value === ${JSON.stringify('')} + window.__copied[0] && document.activeElement === a && a.selectionEnd === a.value.length; })()`) === true);
  await page(`(() => { delete document.execCommand; document.querySelector('.gap textarea').focus(); return true; })()`);
  // The starting text goes, and the sample solution is typed, line by line, without its indentation:
  // that comes by itself, one step in after an opening brace and back out with the closing one.
  await act([...project.start].flatMap(() => [{ type: 'keyDown', value: KEY.Backspace }, { type: 'keyUp', value: KEY.Backspace }]));
  const lines = project.solution.split('\n').map((l) => l.trim());
  for (const [i, line] of lines.entries()) { if (i) await press('Enter'); if (line) await type(line); }
  await sleep(700);
  const written = await page(`document.querySelector('.gap textarea').value`);
  expect('typed without one blank for indentation, the code is indented like the sample solution', written === project.solution, written);
  expect('and kept with every change', await page(`JSON.parse(localStorage.getItem('cpp-reflection-game.save')).projects['label-maker'].code`) === written);
  // Tab moves the selected lines in, Shift Tab out; Ctrl Z takes a change back, and Ctrl Y makes it again.
  const pushed = written.split('\n').map((l) => (l ? `  ${l}` : l)).join('\n');
  await page(`(() => { const a = document.querySelector('.gap textarea'); a.setSelectionRange(0, a.value.length); })()`);
  await press('Tab');
  expect('Tab moves the selected lines one step in', await page(`document.querySelector('.gap textarea').value`) === pushed, await page(`document.querySelector('.gap textarea').value`));
  expect('and they stay selected', await page(`(() => { const a = document.querySelector('.gap textarea'); return a.selectionStart === 0 && a.selectionEnd === a.value.length; })()`) === true);
  await chord('Shift', KEY.Tab);
  expect('Shift Tab moves them out again', await page(`document.querySelector('.gap textarea').value`) === written);
  await chord('Control', 'z');
  expect('Ctrl Z takes the last change back', await page(`document.querySelector('.gap textarea').value`) === pushed);
  await chord('Control', 'z');
  expect('and the one before', await page(`document.querySelector('.gap textarea').value`) === written);
  await chord('Control', 'z');
  const shorter = await page(`document.querySelector('.gap textarea').value`);
  expect('then the closing brace that was typed last: the line is empty and indented, as it was', shorter === `${written.slice(0, -1)}  `, shorter);
  await chord('Control', 'y');
  expect('Ctrl Y makes it again', await page(`document.querySelector('.gap textarea').value`) === written);
  await sleep(600);
  expect('the save follows', await page(`JSON.parse(localStorage.getItem('cpp-reflection-game.save')).projects['label-maker'].code`) === written);
  await chord('Control', KEY.Enter);
  await until(`document.getElementById('verdict').classList.contains('good')`, 'every test of the project to hold', 40000);
  report['verdict of the project'] = await page(`document.getElementById('verdict').textContent`);
  expect('nothing to report when it compiles and every test holds', await page(`document.getElementById('bug').hidden`) === true);
  expect('every test holds, and the project is finished', await page(`[...document.querySelectorAll('#tests li')].every((x) => x.className === 'holds') && window.workshop.save.projects['label-maker'].done > 0`) === true);
  expect('the sheet stays open: the code can be changed further', await page(`window.workshop.sheet?.kind === 'project' && !document.querySelector('.gap textarea').readOnly`) === true);
  await sleep(900);
  await shot('10-project-finished');
  await chord('Control', 's');
  await sleep(200);
  expect('now a sample solution can be looked at', await page(`!document.getElementById('sample').hidden && document.getElementById('sample').textContent.includes('identifier_of')`) === true);
  await type(' ');
  await sleep(600);
  await press('Escape');
  await sleep(300);
  expect('Esc leads back to the room, and the project stands there finished', await page(`document.getElementById('sheet').hidden && document.querySelector('[data-stand=label-maker]').dataset.state`) === 'done');
  await page(`(window.workshop.project('label-maker'), true)`);
  await sleep(200);
  expect('the code is there exactly as it was left', await page(`document.querySelector('.gap textarea').value`) === written + ' ');
  expect('a change after the end leaves it finished', await page(`window.workshop.save.projects['label-maker'].done > 0`) === true);
  await press('Escape');
  expect('the room wrote nothing to the answers', await page(`JSON.stringify([window.workshop.save.log, window.workshop.save.attempts ?? null])`) === answers);
  await act([{ type: 'keyDown', value: KEY.Right }]);
  await until(`window.workshop.scene === 'shop'`, 'Theo to walk back into the workshop', 15000);
  await act([{ type: 'keyUp', value: KEY.Right }]);
  await sleep(600);
  expect('the workshop is back, with its tools and its dog', await page(`!document.getElementById('app').classList.contains('room') && document.querySelectorAll('#wall-art .hang').length > 0 && document.getElementById('dog-layers').style.display === ''`) === true);
  expect('Theo stands at the passage, and the room is not lost', /^The passage|walk|counter/i.test(await page(`document.getElementById('prompt').textContent`)) && await page(`window.workshop.save.projects['label-maker'].code`) === written + ' ');
  await shot('11-back-in-the-workshop');

  // Offline: is everything kept?
  await sleep(1500);
  report.offline = await page(`(async () => {
    if (!('serviceWorker' in navigator)) return 'no service worker in this browser';
    const regs = await navigator.serviceWorker.getRegistrations();
    const names = await caches.keys();
    const kept = names.length ? (await (await caches.open(names[0])).keys()).map((r) => new URL(r.url).pathname) : [];
    return { controlled: !!navigator.serviceWorker.controller, registrations: regs.map((r) => r.scope), kept: kept.length, compilerKept: kept.some((p) => p.endsWith('cc1plus.wasm')), aboutKept: kept.some((p) => p.endsWith('/about.html')), licenceKept: kept.some((p) => p.endsWith('/LICENSE.txt')), startPageKept: kept.some((p) => p.endsWith('/game/') === false && p.endsWith('/')) };
  })()`);
  report.errors = await page(`window.__errors ?? []`);
} catch (e) {
  report.stopped = String(e);
  failed = true;
  try { await shot('stopped'); } catch { /* no picture then */ }
}
console.log(JSON.stringify(report, null, 2));
await end(failed ? 1 : 0);
