// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Andreas Buhr. Part of The Reflection Workshop; see LICENSE.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
// What spike/scripts/build-site.sh copies to the website.
const shipped = ['game/src/', 'planning/design-language/tools/', 'planning/design-language/data/', 'planning/curriculum/data/'];

/** Every file reachable through static imports. */
function reach(start) {
  const seen = new Set(), todo = [resolve(repo, start)];
  while (todo.length) {
    const file = todo.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(/^\s*(?:import|export)\b[^'"\n]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
      const spec = m[1] ?? m[2];
      assert.ok(spec.startsWith('.'), `${relative(repo, file)} imports "${spec}": the game has no packages`);
      todo.push(resolve(dirname(file), spec));
    }
  }
  return [...seen].map((f) => relative(repo, f));
}

test('everything the game loads exists and is copied to the website', () => {
  const files = [...reach('game/src/main.js'), ...reach('game/src/compiler-worker.js')];
  assert.ok(files.length > 12);
  for (const f of files) {
    assert.ok(existsSync(resolve(repo, f)), `${f} exists`);
    assert.ok(shipped.some((dir) => f.startsWith(dir)), `${f} is in a folder that the site build copies`);
  }
});

test('what the browser loads does not use Node', () => {
  for (const f of [...reach('game/src/main.js'), ...reach('game/src/compiler-worker.js')]) {
    assert.doesNotMatch(readFileSync(resolve(repo, f), 'utf8'), /from\s*['"]node:/, f);
  }
});

test('the page refers only to files that exist', () => {
  const html = readFileSync(resolve(repo, 'game/index.html'), 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"#:]+)"/g)) assert.ok(existsSync(resolve(repo, 'game', m[1])), m[1]);
  const css = readFileSync(resolve(repo, 'game/style.css'), 'utf8');
  for (const m of css.matchAll(/url\(([^)]+)\)/g)) assert.ok(existsSync(resolve(repo, 'game', m[1])), m[1]);
});

test('the about page states the licence and the privacy, and its links lead to files that are published', () => {
  const html = readFileSync(resolve(repo, 'game/about.html'), 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"#:]+)"/g)) {
    const file = resolve(repo, 'game', m[1] === './' ? 'index.html' : m[1]);
    assert.ok(existsSync(file), m[1]);
  }
  assert.match(html, /GNU General Public License/);
  assert.match(html, /without any warranty/i);
  assert.match(html, /do not collect, receive or store any data about you/);
  assert.match(html, /GitHub/, 'the host, which sees the IP address, is named');
  const build = readFileSync(resolve(repo, 'spike/scripts/build-site.sh'), 'utf8');
  assert.match(build, /game\/about\.html/);
  assert.match(build, /LICENSE\.txt/);
  assert.match(readFileSync(resolve(repo, 'LICENSE.txt'), 'utf8'), /GNU GENERAL PUBLIC LICENSE\s+Version 3, 29 June 2007/);
  assert.match(readFileSync(resolve(repo, 'game/src/main.js'), 'utf8'), /about\.html/, 'the game links the about page');
});

test('nothing the browser loads comes from another website', () => {
  // The promise "no other server is contacted": pages may link to other
  // sites, but may not load a script, style, font, picture or data from one.
  const outside = /https?:\/\/(?!www\.w3\.org\/)/;
  const code = [...reach('game/src/main.js'), ...reach('game/src/compiler-worker.js'), 'game/sw.js', 'game/style.css'];
  for (const f of code) {
    const text = readFileSync(resolve(repo, f), 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');
    assert.doesNotMatch(text, outside, `${f} names another website`);
  }
  for (const f of ['game/index.html', 'game/about.html']) {
    const html = readFileSync(resolve(repo, f), 'utf8');
    for (const m of html.matchAll(/<(?!a\b)[^>]*\b(?:src|href|action)="([^"]+)"/g)) {
      if (m[1].startsWith('data:')) continue;
      assert.doesNotMatch(m[1], /^(https?:)?\/\//, `${f} loads ${m[1]}`);
    }
    assert.doesNotMatch(html.replace(/<a\b[^>]*>/g, ''), outside, `${f} names another website outside a link`);
  }
});

test('the build gives the game its version number, counted from the whole history', async () => {
  const build = readFileSync(resolve(repo, 'spike/scripts/build-site.sh'), 'utf8');
  assert.match(build, /cat > "\$SITE\/game\/src\/version\.js"/);
  assert.match(build, /rev-list --count HEAD/);
  assert.match(build, /is-shallow-repository/);
  assert.match(readFileSync(resolve(repo, '.github/workflows/pages.yml'), 'utf8'), /fetch-depth: 0/);
  // What the build writes offers the same names as the file in the repository.
  const mine = await import('../src/version.js');
  for (const name of Object.keys(mine)) assert.match(build, new RegExp(`export const ${name} =`), name);
  assert.equal(mine.versionLabel(), 'dev');
});
