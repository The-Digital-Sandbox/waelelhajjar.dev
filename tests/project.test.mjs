import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { withServer, smoke } from './helpers/serve.mjs';

// Every project page follows this order; a page may leave out the optional sections.
const IDS = ['head', 'hero', 'problem', 'lineup', 'built', 'bento', 'beat', 'underneath', 'layers', 'next'];
const OPTIONAL = ['lineup'];

const PAGES = [
  {
    file: 'spondula-apps.html',
    text: ['Spondula apps', 'Founding engineer', 'Live in both stores', 'href="../index.html"', 'href="spondula-web.html"'],
    layers: ['What people see', 'What signs it', 'What holds it', 'What moves it'],
  },
  {
    file: 'thursday.html',
    text: [
      '<title>Thursday</title>',
      "An assistant that runs a company from Telegram, and sleeps on it. Every night it turns the day's conversations into memory it can use the next morning.",
      'Designed and built', 'Telegram, WhatsApp, email',
      'A three-stage sleep cycle over a markdown vault, released as vault-brain', 'Running daily',
      'github.com/The-Digital-Sandbox/vault-brain',
      "Let's see how we used a 400-billion-parameter model to rename a file.", 'We did, actually. Moving on.',
      'class="constellation"', 'href="../index.html"', 'href="the-digital-sandbox.html"', 'The Digital Sandbox',
    ],
    layers: ['What you talk to', 'What decides', 'What remembers', 'What acts'],
  },
  {
    file: 'spondula-web.html',
    text: [
      '<title>Spondula web</title>',
      'The wallet webapp and the marketing site behind the apps: one TypeScript codebase for the parts people open in a browser.',
      'Built and run', 'TypeScript, Next.js, Firebase, Google Cloud', 'The same ledger as the apps, with a compatible signing implementation', 'spondula.com',
      "Let's walk through the 14 micro-interactions on the balance tile.", 'There are two. Hover, and not hover.',
      'class="laptop"', 'A status page that says what is down', 'href="../index.html"', 'href="crimson-desert.html"', 'Crimson Desert',
    ],
    layers: ['What people see', 'What signs it', 'What holds it', 'What moves it'],
  },
  {
    file: 'crimson-desert.html',
    text: [
      '<title>Crimson Desert</title>',
      'Game of Thrones dragons rebuilt inside a game that never had them, by reverse engineering a mesh format nobody had documented.',
      'Python, C++, PIX, Blender', 'A codec for a format that stores no positions', 'Playable, public repo',
      'github.com/The-Digital-Sandbox/crimson-desert-got-dragon-mod', 'No positions in the file', 'Six bytes per vertex',
      "Let's see how we applied agile methodology to a dragon.", 'We did not. We traced one draw call for eleven hours.',
      'placeholder-dragon.png', 'href="../index.html"', 'href="thursday.html"', 'Thursday',
    ],
    layers: ['What the game shows', 'What the shader rebuilds', 'What the file holds', 'What the loader swaps'],
  },
  {
    file: 'the-digital-sandbox.html',
    text: [
      '<title>The Digital Sandbox</title>',
      'A studio that builds apps and platforms for fintech and regulated businesses, and the customer-messaging platform it grew out of. Both built, hosted and run end to end.',
      'Founder, engineer', 'Next.js, React Native, Google Cloud, Meta APIs', 'Campaign flows, a chat widget, a render queue for Autotube',
      'thedigitalsandbox.co.uk', "Let's see how we grew the audience 400% with one weird trick.", 'We replied to the comments. That was the trick.',
      'tds-home.jpg', 'A comment becomes a customer.', 'href="../index.html"', 'href="smaller-things.html"', 'Smaller things',
    ],
    layers: ['What customers see', 'What replies', 'What holds the conversation', 'What it runs on'],
  },
  {
    file: 'smaller-things.html',
    omit: ['problem', 'built', 'underneath', 'lineup', 'bento', 'beat', 'layers'],
    text: [
      '<title>Smaller things</title>',
      'The pieces underneath, and the side projects that keep the tools sharp.',
      'Rust signing crate', 'github.com/The-Digital-Sandbox/sr25519-uniffi', 'Memory pipeline', 'github.com/The-Digital-Sandbox/vault-brain',
      'Token gating', 'github.com/The-Digital-Sandbox/token-gating-admin',
      'id="sr25519-uniffi"', 'id="vault-brain"', 'id="token-gating-admin"', 'id="hermes-mobile"', 'id="pixel-agents-fork"', 'id="digiskale"', 'id="bd-1"',
      'class="code"', 'href="../index.html"', 'href="spondula-apps.html"', 'Spondula<br>apps',
    ],
  },
];

const run = (file, opts = {}) => withServer((base) => smoke(`${base}/projects/${file}`, opts));

for (const page of PAGES) {
  test(`${page.file}: every section in order, with no console output`, async () => {
    const optional = [...OPTIONAL, ...(page.omit || [])];
    const required = IDS.filter((i) => !optional.includes(i));
    const r = await run(page.file, { asserts: [...required.map((i) => `id="${i}"`), ...page.text] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    let last = -1;
    for (const id of IDS) {
      const at = r.stdout.indexOf(`id="${id}"`);
      if (at < 0 && optional.includes(id)) continue;
      assert.ok(at > last, `id="${id}" out of order`);
      last = at;
    }
  });

  test(`${page.file}: clean under reduced motion`, async () => {
    const r = await run(page.file, { reducedMotion: true, asserts: ['id="next"'] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });

  if (page.layers) test(`${page.file}: layers render all four rows, fully open, under ?spread=1`, async () => {
    const r = await run(`${page.file}?spread=1`, { asserts: [...page.layers, 'top: 450px'] });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  });
}

test('the next links chain every project page back round to the first', () => {
  const next = Object.fromEntries(readdirSync('projects').filter((f) => f.endsWith('.html')).map((f) => {
    const html = readFileSync(`projects/${f}`, 'utf8');
    const m = html.match(/<a class="next"[^>]*href="([^"]+)"/);
    assert.ok(m, `${f} has no .next link`);
    return [f, m[1]];
  }));
  const order = ['spondula-apps', 'spondula-web', 'crimson-desert', 'thursday', 'the-digital-sandbox', 'smaller-things'];
  assert.equal(Object.keys(next).length, order.length);
  order.forEach((slug, i) => assert.equal(next[`${slug}.html`], `${order[(i + 1) % order.length]}.html`));
});

const EXCHANGE = [
  ['in', 'Weekly email is drafted. 412 recipients, three segments. Send?'],
  ['out', 'Change the subject line, then go.'],
  ['in', 'Sent at 09:02. Two replies need you, summaries below.'],
];

test('thursday.html: the hero walks the graph, then the exchange arrives one bubble at a time', async () => {
  const r = await run('thursday.html', {
    budget: 9000,
    height: 1700, // the whole hero in view at load: headless Chrome draws no frames after a scroll
    asserts: ['data-state="done"', 'class="constellation-tip"', ...EXCHANGE.map(([s, t]) => `<div class="bubble ${s} is-new">${t}</div>`)],
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('thursday.html: under reduced motion the final state is drawn at once', async () => {
  const r = await run('thursday.html', {
    reducedMotion: true,
    asserts: ['data-state="done"', ...EXCHANGE.map(([s, t]) => `<div class="bubble ${s}">${t}</div>`)],
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('thursday.html: the hero composites the chat onto the Thursday bezel', async () => {
  const r = await run('thursday.html', {
    asserts: ['class="scene is-rendered" data-scene="thursday-hero"', 'src="../renders/thursday-phone-blank.png"', 'id="thursday-chat"'],
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('lineup devices are scenes that consume the standalone renders and fall back while unmeasured', async () => {
  const apps = await run('spondula-apps.html', { asserts: ['id="lineup"'] });
  assert.equal(apps.status, 0, apps.stdout + apps.stderr);
  assert.equal(apps.stdout.split('class="scene is-fallback" data-scene="phone-upright"').length - 1, 5);
  const web = await run('spondula-web.html', { asserts: ['class="scene is-fallback" data-scene="laptop-open"'] });
  assert.equal(web.status, 0, web.stdout + web.stderr);
  assert.equal(web.stdout.split('class="scene is-fallback" data-scene="phone-upright"').length - 1, 2);
});

test('copy rulings: Thursday captions, Spondula pages never name the crate, apps layers say 88 currencies once', () => {
  const thursday = readFileSync('projects/thursday.html', 'utf8');
  assert.equal(thursday.split('<p class="caption">Illustrative. Real exchanges stay private.</p>').length - 1, 2);
  assert.ok(!readFileSync('index.html', 'utf8').includes('class="caption"'), 'the home card stays uncaptioned');
  for (const f of ['spondula-apps.html', 'spondula-web.html']) {
    const html = readFileSync(`projects/${f}`, 'utf8');
    assert.ok(!/sr25519|uniffi|crate/i.test(html), `${f} names or links the crate`);
  }
  const st = readFileSync('projects/smaller-things.html', 'utf8');
  const entry = st.slice(st.indexOf('id="sr25519-uniffi"'), st.indexOf('</section>', st.indexOf('id="sr25519-uniffi"')));
  assert.ok(!/spondula/i.test(entry), 'the sr25519 entry does not mention Spondula');
  const layers = JSON.parse(readFileSync('projects/spondula-apps.html', 'utf8').match(/data-layers='([^']+)'/)[1]);
  assert.equal(layers.filter((l) => l.line.includes('88 currencies')).length, 1);
  assert.equal(layers[1 + 2].line, 'Money in and out, every corridor the apps support.');
  for (const f of readdirSync('projects').filter((n) => n.endsWith('.html'))) {
    const m = readFileSync(`projects/${f}`, 'utf8').match(/data-layers='([^']+)'/);
    if (!m) continue;
    const stops = JSON.parse(m[1]).map((l) => l.line.endsWith('.'));
    assert.ok(stops.every((x) => x === stops[0]), `${f}: trailing full stops are inconsistent`);
  }
});

test('crimson-desert.html at a true 390: the open layers figure clips nothing', async () => {
  const r = await run('crimson-desert.html?spread=1', { frame: '390x844', asserts: ['data-inner-width="390"', 'class="layers is-live is-open"'] });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
