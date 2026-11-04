import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { layerOffsets } from '../js/layers.js';

test('at rest the layers sit gapRest apart', () => assert.deepEqual(layerOffsets(0, 4, 12, 150), [0, 12, 24, 36]));
test('fully open they sit gapOpen apart', () => assert.deepEqual(layerOffsets(1, 4, 12, 150), [0, 150, 300, 450]));
test('half way is eased, not linear', () => { const o = layerOffsets(0.5, 2, 12, 150); assert.ok(o[1] > 81 && o[1] < 150); });

test('every layers figure carries its rows as static markup, in step with its data-layers JSON', () => {
  const r = spawnSync('node', ['tools/build-layers.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  for (const f of readdirSync('projects').filter((n) => n.endsWith('.html'))) {
    const html = readFileSync(`projects/${f}`, 'utf8');
    const m = html.match(/data-layers='([^']+)'/);
    if (!m) continue;
    assert.equal(html.split('<div class="layers-row">').length - 1, JSON.parse(m[1]).length, `${f} rows`);
  }
});

test('the rows only go absolute once the script is live; the open state flows on phones', () => {
  const css = readFileSync('css/project.css', 'utf8');
  assert.match(css, /\.layers\.is-live \.layers-row \{ position: absolute;/);
  assert.doesNotMatch(css, /(^|\n)\.layers-row \{[^}]*position: absolute/);
  assert.match(css, /\.layers\.is-live\.is-open \{ height: auto;/);
});
