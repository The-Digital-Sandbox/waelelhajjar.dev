import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { withServer, smoke } from './helpers/serve.mjs';

const PAGES = ['index.html', ...readdirSync('projects').filter((f) => f.endsWith('.html')).map((f) => `projects/${f}`)];

for (const page of PAGES) {
  test(`${page} does not scroll sideways at a true 390 wide`, async () => {
    await withServer(async (base) => {
      const r = await smoke(`${base}/${page}`, { frame: '390x844', asserts: ['data-inner-width="390"', 'data-overflow="0"'] });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      if (page === 'index.html') {
        const lines = /data-herolines="(\d+)"/.exec(r.stdout);
        assert.ok(lines && Number(lines[1]) >= 1 && Number(lines[1]) <= 3, `hero lines: ${lines && lines[1]}`);
      }
    });
  });

  test(`${page} preloads the font stylesheet and gives every video a poster`, () => {
    const html = readFileSync(page, 'utf8');
    assert.ok(html.includes('rel="preload" href="https://fonts.googleapis.com/css2?family=Archivo'), 'font preload');
    assert.ok(html.includes('rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo'), 'font stylesheet');
    for (const tag of html.match(/<video[^>]*>/g) || []) {
      assert.match(tag, /preload="metadata"/);
      assert.match(tag, /poster="[^"]*img\/poster-(send|chat|teaser)\.jpg"/);
    }
  });
}

test('the three poster frames exist and are under 120KB', () => {
  for (const n of ['send', 'chat', 'teaser']) assert.ok(statSync(`img/poster-${n}.jpg`).size < 120 * 1024);
});

test('site.css does not double-load the font', () => {
  assert.ok(!readFileSync('css/site.css', 'utf8').includes('@import'));
});

test('home at 390 under reduced motion: no autoplay, every video has a poster', async () => {
  await withServer(async (base) => {
    const r = await smoke(`${base}/index.html`, { frame: '390x844', reducedMotion: true, budget: 3000, asserts: ['data-inner-width="390"', 'data-videos-playing="0"'] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const tags = r.stdout.match(/<video[^>]*>/g) || [];
    assert.ok(tags.length > 0);
    for (const t of tags) {
      assert.ok(!/\bautoplay\b/.test(t), t);
      assert.match(t, /poster=/);
    }
  });
});

test('the frame wrapper refuses javascript: and cross-origin sources', async () => {
  await withServer(async (base) => {
    for (const src of ['javascript:alert(1)', 'https://example.com/', 'data:text/html,hi']) {
      const r = await smoke(`${base}/tools/frame.html?src=${encodeURIComponent(src)}`, { budget: 1500, asserts: ['data-frame-error="1"'] });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.ok(!r.stdout.includes('<iframe'), `${src}: no iframe may be created`);
    }
  });
});
