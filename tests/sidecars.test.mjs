import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

const sidecars = readdirSync('renders').filter((f) => f.endsWith('.json'));
const read = (p) => readFileSync(p, 'utf8');

test('every sidecar parses and has image, width, height and screens', () => {
  assert.ok(sidecars.length > 0);
  for (const f of sidecars) {
    const s = JSON.parse(read(`renders/${f}`));
    assert.ok(s.image === null || typeof s.image === 'string', `${f} image`);
    assert.equal(typeof s.width, 'number', `${f} width`);
    assert.equal(typeof s.height, 'number', `${f} height`);
    assert.ok(Array.isArray(s.screens), `${f} screens`);
    if (s.image === null) {
      assert.equal(s.screens.length, 0, `${f} has no render, so no screens`);
    } else {
      assert.match(s.image, /\.(webp|png)$/, `${f} image extension`);
      assert.ok(s.width > 0 && s.height > 0, `${f} size`);
    }
  }
});

test('every sidecar screen id has a matching data-screen in the page that uses the scene', () => {
  const pages = ['index.html', ...readdirSync('projects').filter((f) => f.endsWith('.html')).map((f) => `projects/${f}`)];
  for (const p of pages) {
    const html = read(p);
    for (const m of html.matchAll(/<div class="scene[^"]*" data-scene="([^"]+)"[^>]*>([\s\S]*?)(?=<div class="scene|<\/section>|<\/main>|<h2 class="card-name|$)/g)) {
      const side = JSON.parse(read(`renders/${m[1]}.json`));
      for (const sc of side.screens) {
        assert.ok(m[2].includes(`data-screen="${sc.id}"`), `${m[1]} sidecar screen ${sc.id} has no data-screen in ${p}`);
      }
    }
  }
});

test('every quad is null or four [x, y] pairs in 0..1', () => {
  for (const f of sidecars) {
    for (const sc of JSON.parse(read(`renders/${f}`)).screens) {
      if (sc.quad === null) continue;
      assert.ok(Array.isArray(sc.quad) && sc.quad.length === 4, `${f} quad length`);
      for (const p of sc.quad) {
        assert.ok(Array.isArray(p) && p.length === 2, `${f} pair`);
        for (const n of p) assert.ok(Number.isFinite(n) && n >= 0 && n <= 1, `${f} range ${n}`);
      }
    }
  }
});

test('every data-scene on the home and project pages has a sidecar', () => {
  const pages = ['index.html', ...readdirSync('projects').filter((f) => f.endsWith('.html')).map((f) => `projects/${f}`)];
  const names = new Set(pages.flatMap((p) => [...read(p).matchAll(/data-scene="([^"]+)"/g)].map((m) => m[1])));
  assert.ok(names.size >= 12, `found ${names.size} scenes`);
  for (const n of names) assert.ok(existsSync(`renders/${n}.json`), `missing renders/${n}.json`);
});

const SECTIONS = ['Scene', 'Ground colour', 'Surface', 'Device', 'Framing', 'Lighting', 'Negative', 'Model', 'Size', 'Inputs', 'Acceptance', 'Go'];
test('every prompt file has all twelve sections and Nano Banana (banned strings are covered by copy-rules)', () => {
  const files = readdirSync('renders/prompts').filter((f) => f.endsWith('.md') && f !== 'README.md');
  assert.equal(files.length, 7);
  for (const f of files) {
    const t = read(`renders/prompts/${f}`);
    for (const h of SECTIONS) assert.match(t, new RegExp(`^## ${h}\\s*$`, 'm'), `${f} lacks ${h}`);
    assert.ok(t.includes('Nano Banana'), `${f} model`);
  }
});
