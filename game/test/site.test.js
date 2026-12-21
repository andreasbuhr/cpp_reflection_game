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
