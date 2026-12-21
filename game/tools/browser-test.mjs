// Plays the start of the game in a real browser with real key presses, over
// the WebDriver BiDi protocol, and reports what happened. No packages needed.
//
// Start a browser with an empty profile and a debugging port first. Firefox:
//   open -n -g -a Firefox --args --headless --no-remote --profile <empty folder> --remote-debugging-port 9334
// Then:
//   node game/tools/browser-test.mjs <address of the game> [port] [folder for pictures] [again]
//
// The run starts with a new game, so it deletes the progress saved for that
// address in the test profile. With "again" as the last word it only loads
// the game and compiles once, keeping the progress: run it after the server
// has been stopped, to see that the game works without a connection.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const [url, port = '9334', dir = '.', again] = process.argv.slice(2);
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
await send('browsingContext.setViewport', { context, viewport: { width: 1280, height: 720 } });

/** Evaluates an expression in the page; promises are awaited. */
async function page(expression) {
  const r = await send('script.evaluate', { expression: `(async () => JSON.stringify(await (${expression})) ?? 'null')()`, target: { context }, awaitPromise: true });
  if (r.type === 'exception') throw new Error(`in the page: ${r.exceptionDetails.text}`);
  return JSON.parse(r.result.value);
}
const KEY = { Enter: '\uE007', Left: '\uE012', Right: '\uE014', Escape: '\uE00C', Control: '\uE009', Meta: '\uE03D', Backspace: '\uE003' };
const act = (actions) => send('input.performActions', { context, actions: [{ type: 'key', id: 'keyboard', actions }] });
const press = (key) => act([{ type: 'keyDown', value: KEY[key] ?? key }, { type: 'keyUp', value: KEY[key] ?? key }]);
const hold = (key, ms) => act([{ type: 'keyDown', value: KEY[key] }, { type: 'pause', duration: ms }, { type: 'keyUp', value: KEY[key] }]);
const type = (text) => act([...text].flatMap((c) => [{ type: 'keyDown', value: c }, { type: 'keyUp', value: c }]));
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

try {
  // A new game.
  await page(`(localStorage.removeItem('cpp-reflection-game.save'), true)`);
  const t0 = Date.now();
  await send('browsingContext.navigate', { context, url, wait: 'complete' });
  await until(`!!window.workshop`, 'the game to start');
  report.browser = await page(`navigator.userAgent`);
  report.address = await page(`location.href`);
  await shot('1-welcome');
  expect('welcome is shown', await page(`document.querySelector('#slip h1')?.textContent`) === 'You are Theo. This is your workshop.');

  // Into the workshop, to the bubble bench.
  await press('Enter');
  const x0 = await page(`document.getElementById('theo').getAttribute('transform')`);
  await hold('Right', 260);
  await sleep(150);
  const x1 = await page(`document.getElementById('theo').getAttribute('transform')`);
  expect('Theo walks', x0 !== x1, { x0, x1 });
  const prompt = await page(`document.getElementById('prompt').textContent`);
  expect('Theo reaches the bubble bench', /bubble bench.*New tool/.test(prompt), prompt);
  await shot('2-workshop');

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
  await sleep(500);
  await shot('4-not-yet');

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
  await sleep(1200);
  await press('Enter');
  expect('back in the workshop', await page(`document.getElementById('sheet').hidden`) === true);
  expect('the answer is saved', (await page(`JSON.parse(localStorage.getItem('cpp-reflection-game.save')).log.length`)) === 1);

  // Four hours later an order waits at the counter.
  await press('h');
  await hold('Left', 420);
  await sleep(150);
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
  await press('Escape');

  // Offline: is everything kept?
  await sleep(1500);
  report.offline = await page(`(async () => {
    if (!('serviceWorker' in navigator)) return 'no service worker in this browser';
    const regs = await navigator.serviceWorker.getRegistrations();
    const names = await caches.keys();
    const kept = names.length ? (await (await caches.open(names[0])).keys()).map((r) => new URL(r.url).pathname) : [];
    return { controlled: !!navigator.serviceWorker.controller, registrations: regs.map((r) => r.scope), kept: kept.length, compilerKept: kept.some((p) => p.endsWith('cc1plus.wasm')), startPageKept: kept.some((p) => p.endsWith('/game/') === false && p.endsWith('/')) };
  })()`);
  report.errors = await page(`window.__errors ?? []`);
} catch (e) {
  report.stopped = String(e);
  failed = true;
  try { await shot('stopped'); } catch { /* no picture then */ }
}
console.log(JSON.stringify(report, null, 2));
await end(failed ? 1 : 0);
