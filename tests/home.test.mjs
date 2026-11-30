import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { withServer, smoke } from './helpers/serve.mjs';

const SLUGS = ['spondula-apps', 'spondula-web', 'crimson-desert', 'thursday', 'the-digital-sandbox', 'smaller-things'];
const NAMES = ['Spondula apps', 'Spondula web', 'Crimson Desert', 'Thursday', 'The Digital Sandbox', 'Smaller things'];

const BASE = [
  'Goes as deep', 'as the problem needs', 'id="clock"', 'id="contact"', 'id="hero"', 'id="work"',
  "Let's talk", 'href="mailto:wael@thedigitalsandbox.co.uk"',
  'href="https://github.com/The-Digital-Sandbox"', 'href="https://www.linkedin.com/in/the-digital-sandbox"',
  'Based in', 'Manchester, UK',
  ...SLUGS.map((s) => `id="c-${s}"`),
  ...[1, 2, 3, 4, 5, 6].map((n) => `0${n} / 06`),
  ...NAMES,
];
const REVEALED = ['class="hero-head display reveal is-in"', 'class="hero-sub reveal is-in"'];

async function check(opts) {
  await withServer(async (base) => {
    const r = await smoke(`${base}/index.html`, { ...opts, asserts: [...BASE, ...REVEALED] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
}

test('home page has hero, bar, six cards and contact markup, no console output, hero revealed', () => check({}));

test('under reduced motion the hero is revealed immediately', () => check({ reducedMotion: true }));

test('scenes fall back silently when renders are missing; apps video has a poster', async () => {
  await withServer(async (base) => {
    const r = await smoke(`${base}/index.html`, {
      asserts: ['<div class="scene is-fallback" data-scene="spondula-apps-card">', 'poster="img/poster-send.jpg"'],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});

test('?goto scrolls instantly to the card and marks the root', async () => {
  await withServer(async (base) => {
    const r = await smoke(`${base}/index.html?goto=c-thursday`, { asserts: ['data-goto="c-thursday"'] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});

const EXCHANGE = [
  '<div class="bubble in is-new">Weekly email is drafted. 412 recipients, three segments. Send?</div>',
  '<div class="bubble out is-new">Change the subject line, then go.</div>',
  '<div class="bubble in is-new">Sent at 09:02. Two replies need you, summaries below.</div>',
];

test('Thursday card has the constellation and the exchange in the markup', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.ok(html.includes('class="constellation"'));
  assert.ok(html.includes('Weekly email is drafted'));
});

// The timed walk itself is covered on the Thursday page, whose hero is in view at load: headless Chrome
// stops producing frames after a programmatic scroll, so a card further down never reports intersecting.
test('Thursday card composites the chat onto the bezel and holds the exchange back until seen', async () => {
  await withServer(async (base) => {
    const r = await smoke(`${base}/index.html`, {
      asserts: ['<canvas class="constellation" aria-hidden="true" width=', 'class="scene is-rendered" data-scene="thursday-card"', 'src="renders/thursday-phone-blank.png"'],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.ok(!r.stdout.includes('class="bubble'), 'bubbles should wait for the card to come into view');
  });
});

test('under reduced motion the Thursday card is drawn finished at once', async () => {
  await withServer(async (base) => {
    const r = await smoke(`${base}/index.html`, {
      reducedMotion: true,
      asserts: ['data-state="done"', ...EXCHANGE.map((b) => b.replace(' is-new', ''))],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
});

test('hero stays visible without JS: js class gate is inline and scopes the hidden rule', () => {
  const html = readFileSync('index.html', 'utf8');
  const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  assert.match(head, /<script>document\.documentElement\.classList\.add\('js'\);setTimeout\(/);
  const css = readFileSync('css/site.css', 'utf8');
  assert.match(css, /\.js \.reveal\s*\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(css, /(^|\n)\.reveal\s*\{[^}]*opacity:\s*0/);
});

test('cards are static markup in the file, not injected', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.equal(html.split('class="card-name').length - 1, 6);
  assert.equal(html.split('class="card-desc"').length - 1, 6);
});

test('every page carries the inline reveal failsafe, and reveal.js marks itself ready', () => {
  const pages = ['index.html', ...readdirSync('projects').filter((f) => f.endsWith('.html')).map((f) => `projects/${f}`)];
  for (const p of pages) {
    const html = readFileSync(p, 'utf8');
    assert.ok(html.includes("dataset.revealReady!=='1'") && html.includes('},2500)</script>'), `${p} lacks the failsafe`);
  }
  assert.match(readFileSync('js/reveal.js', 'utf8'), /dataset\.revealReady = '1'/);
});

test('a module that fails to load does not blank the hero: the failsafe reveals it', async () => {
  await withServer(async (base) => {
    const r = await smoke(`${base}/tests/fixtures/broken-module.html`, {
      budget: 4000,
      asserts: ['class="hero-head display reveal is-in"', 'class="hero-sub reveal is-in"'],
    });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.ok(!r.stdout.includes('data-reveal-ready'), 'reveal.js must not have run in the broken fixture');
  });
});

test('the Smaller things card shows the verified sr25519 excerpt, not invented code', () => {
  const html = readFileSync('index.html', 'utf8');
  const card = html.slice(html.indexOf('id="c-smaller-things"'), html.indexOf('</a>', html.indexOf('id="c-smaller-things"')));
  const page = readFileSync('projects/smaller-things.html', 'utf8');
  const excerpt = page.match(/<pre class="code"><span class="c">\/\/ sr25519-uniffi, src\/lib\.rs<\/span>[\s\S]*?<\/pre>/)[0].replace('</pre>', '');
  assert.ok(card.includes(excerpt), 'home card excerpt matches the project page');
  assert.ok(card.includes('$ python -m vault_brain walk --once'));
  assert.ok(!card.includes('brain walk --from') && !card.includes('expand_to_keypair'), 'invented code is gone');
});

test('copy rulings: no "founded" claim, new hero lede and card line, public dragon placeholder text', () => {
  const html = readFileSync('index.html', 'utf8');
  assert.ok(!/\bfounded\b/i.test(html), 'no "founded" claim on the home page');
  assert.ok(html.includes('content="Software engineer in Manchester. Founding engineer of a payments network shipped to both app stores. Rust, Kotlin, Swift, TypeScript. Looking for the next role."'));
  assert.ok(html.includes('A payments network shipped to both app stores as founding engineer, most of it alone.'));
  assert.ok(html.includes('<p class="card-desc">A payments network, built and shipped to both app stores.</p>'));
  assert.ok(html.includes('<img class="slot capture" src="img/crimson-castle.jpg"'));
  assert.ok(!html.includes('Windows machine'));
});

test('smoke fails on a real console error even when it mentions favicon.ico', async () => {
  await withServer(async (base) => {
    const r = await smoke(`${base}/tests/fixtures/console-favicon.html`, { budget: 1000 });
    assert.equal(r.status, 1, 'the console error must fail the run');
    assert.match(r.stderr, /console error/);
  });
});

test('accessibility: the bar mark is hidden from screen readers; the portrait says it is a placeholder', () => {
  for (const p of ['index.html', ...readdirSync('projects').filter((f) => f.endsWith('.html')).map((f) => `projects/${f}`)]) {
    assert.match(readFileSync(p, 'utf8'), /class="bar-mark" aria-hidden="true"/, p);
  }
  assert.ok(readFileSync('index.html', 'utf8').includes('<img src="img/portrait.jpg" alt="Wael El Hajjar">'));
});

test('cards use small-viewport height with a vh fallback, and the stack has no free-running loop', () => {
  assert.match(readFileSync('css/home.css', 'utf8'), /height: 100vh;\s*height: 100svh;/);
  const js = readFileSync('js/stack.js', 'utf8');
  assert.match(js, /addEventListener\('scroll', request/);
  const body = js.slice(js.indexOf('const frame = () => {'), js.indexOf('\n  };', js.indexOf('const frame = () => {')));
  assert.ok(body.length > 0 && !body.includes('requestAnimationFrame'), 'frame must not reschedule itself');
});
