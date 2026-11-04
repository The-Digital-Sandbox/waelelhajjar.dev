import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homography, matrix3dString, screenTransform } from '../js/screen.js';

const sq = [[0, 0], [100, 0], [100, 100], [0, 100]];
const near = (a, b, e = 1e-9) => Math.abs(a - b) < e;

test('identity', () => {
  const m = homography(sq, sq);
  assert.ok(near(m[0], 1) && near(m[5], 1) && near(m[15], 1));
});

test('translation', () => {
  const m = homography(sq, sq.map(([x, y]) => [x + 10, y + 20]));
  assert.ok(near(m[12], 10) && near(m[13], 20));
});

test('maps corners of a perspective quad', () => {
  const dst = [[10, 5], [120, 20], [110, 130], [0, 100]];
  const m = homography(sq, dst);
  const apply = ([x, y]) => {
    const X = m[0] * x + m[4] * y + m[12];
    const Y = m[1] * x + m[5] * y + m[13];
    const W = m[3] * x + m[7] * y + m[15];
    return [X / W, Y / W];
  };
  sq.forEach((p, i) => {
    const [X, Y] = apply(p);
    assert.ok(near(X, dst[i][0], 1e-6) && near(Y, dst[i][1], 1e-6));
  });
});

test('string form', () => assert.match(matrix3dString(homography(sq, sq)), /^matrix3d\(/));

test('screenTransform returns null for a null or malformed quad (not measured yet)', () => {
  const box = { w: 200, h: 400 };
  const size = { w: 1000, h: 500 };
  assert.equal(screenTransform(null, box, size), null);
  assert.equal(screenTransform(undefined, box, size), null);
  assert.equal(screenTransform([[0, 0], [1, 0]], box, size), null);
});

test('composite falls back silently when the sidecar says image is null (no render planned)', async () => {
  const { composite } = await import('../js/screen.js');
  const added = [];
  let imagesCreated = 0;
  const scene = {
    dataset: { scene: 'never', renders: 'renders/' },
    classList: { add: (c) => added.push(c), remove: () => {} },
    querySelector: () => ({ offsetWidth: 100, offsetHeight: 200 }),
  };
  const realFetch = globalThis.fetch;
  const realImage = globalThis.Image;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ image: null, width: 0, height: 0, screens: [{ id: 0, quad: [[0, 0], [1, 0], [1, 1], [0, 1]] }] }),
  });
  globalThis.Image = class {
    constructor() { imagesCreated++; }
    set src(_) { queueMicrotask(() => this.onload && this.onload(this)); }
  };
  try {
    await composite(scene);
  } finally {
    globalThis.fetch = realFetch;
    if (realImage === undefined) delete globalThis.Image;
    else globalThis.Image = realImage;
  }
  assert.equal(imagesCreated, 0, 'must not try to load an image');
  assert.deepEqual(added, ['is-fallback']);
});

test('screenTransform scales a normalised quad into image pixels', () => {
  const quad = [[0.4, 0.2], [0.6, 0.2], [0.6, 0.8], [0.4, 0.8]];
  const s = screenTransform(quad, { w: 200, h: 400 }, { w: 1000, h: 500 });
  const m = s.match(/matrix3d\((.*)\)/)[1].split(',').map(Number);
  assert.ok(near(m[0], 1, 1e-6) && near(m[5], 0.75, 1e-6) && near(m[12], 400, 1e-6) && near(m[13], 100, 1e-6));
});

test('with a sidecar and image, the screen is lifted out of the device and transformed', async () => {
  const { withServer, smoke } = await import('./helpers/serve.mjs');
  await withServer(async (base) => {
    const r = await smoke(`${base}/tests/fixtures/scene.html`, {
      // The phone now holds only its notch, so the screen is no longer inside it.
      asserts: ['is-rendered', 'matrix3d(', 'class="render"', '<div class="notch"></div></div>'],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});

test('the composited screen is clipped with circular corners: radius is a fraction of the screen width, in px', async () => {
  const { withServer, smoke } = await import('./helpers/serve.mjs');
  const { readFileSync } = await import('node:fs');
  const { radius } = JSON.parse(readFileSync('tests/fixtures/scene-fixture.json', 'utf8')).screens[0];
  await withServer(async (base) => {
    const r = await smoke(`${base}/tests/fixtures/scene.html`, { asserts: ['is-rendered'] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const style = r.stdout.match(/class="screen" data-screen="0"[^>]*style="([^"]*)"/)?.[1] ?? '';
    const width = Number(style.match(/(?:^|;\s*)width: ([\d.]+)px/)?.[1]);
    assert.ok(width > 0, `no screen width in ${style}`);
    assert.ok(style.includes(`clip-path: inset(0px round ${radius * width}px)`), style);
  });
});

test('coverPlacement matches object-fit: cover anchored at the bottom centre', async () => {
  const { coverPlacement } = await import('../js/screen.js');
  assert.deepEqual(coverPlacement(640, 400, 320, 240), { size: { w: 640, h: 480 }, offset: { x: 0, y: -80 } });
  assert.deepEqual(coverPlacement(400, 400, 320, 160), { size: { w: 800, h: 400 }, offset: { x: -200, y: 0 } });
});

const applyMatrix = (m, [x, y]) => {
  const W = m[3] * x + m[7] * y + m[15];
  return [(m[0] * x + m[4] * y + m[12]) / W, (m[1] * x + m[5] * y + m[13]) / W];
};

test('a landscape render on a laptop scene: laptop hidden, screen mapped through the cover crop, composited once', async () => {
  const { withServer, smoke } = await import('./helpers/serve.mjs');
  const { readFileSync } = await import('node:fs');
  const rule = readFileSync('css/device.css', 'utf8');
  assert.match(rule, /\.scene\.is-rendered > \.laptop[\s\S]*?\{\s*display: none;\s*\}/, 'device.css hides the laptop once rendered');
  await withServer(async (base) => {
    const r = await smoke(`${base}/tests/fixtures/scene-laptop.html`, {
      asserts: ['class="scene is-rendered" data-scene="scene-laptop"', 'matrix3d(', 'data-laptop-display="none"', 'data-render-count="1"'],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const style = r.stdout.match(/class="screen" data-screen="0" style="([^"]*)"/)[1];
    const w = Number(style.match(/(?:^|;\s*)width: ([\d.]+)px/)[1]);
    const h = Number(style.match(/(?:^|;\s*)height: ([\d.]+)px/)[1]);
    const m = style.match(/matrix3d\(([^)]*)\)/)[1].split(',').map(Number);
    // Scene 640x400, image 320x240: cover scale 2, drawn 640x480, bottom-anchored so 80px is cut off the top.
    const expected = [[160, 16], [480, 16], [480, 208], [160, 208]];
    [[0, 0], [w, 0], [w, h], [0, h]].forEach((c, i) => {
      const [X, Y] = applyMatrix(m, c);
      assert.ok(near(X, expected[i][0], 1e-3) && near(Y, expected[i][1], 1e-3), `corner ${i}: ${X},${Y}`);
    });
  });
});

test('a failed composite is retryable, a successful retry clears is-fallback, and a late failure restores the device', async () => {
  const { withServer, smoke } = await import('./helpers/serve.mjs');
  await withServer(async (base) => {
    const r = await smoke(`${base}/tests/fixtures/scene-laptop.html`, {
      asserts: ['data-retry-first="scene is-fallback"', 'data-retry-second="scene is-rendered"', 'data-broken-class="scene is-fallback"', 'data-broken-restored="1"'],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});
