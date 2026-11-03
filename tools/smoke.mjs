#!/usr/bin/env node
// Usage: node tools/smoke.mjs <path-or-url> [--width W] [--height H] [--frame WxH] [--budget MS] [--reduced-motion] [--assert "<string>"]...
// --frame loads an http URL inside tools/frame.html, a same-origin iframe of exactly WxH (headless Chrome
// will not make its window narrower than about 500px). The iframe's <html> data-* attributes are copied onto
// the dumped page and its markup into <template id="inner">, so assertions work as without --frame.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
let target = null;
let width = 1440;
let budget = 4000;
let height = 900;
const asserts = [];
let reduced = false;
let frame = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--width') width = Number(args[++i]);
  else if (args[i] === '--budget') budget = Number(args[++i]);
  else if (args[i] === '--height') height = Number(args[++i]);
  else if (args[i] === '--reduced-motion') reduced = true;
  else if (args[i] === '--frame') frame = args[++i];
  else if (args[i] === '--assert') asserts.push(args[++i]);
  else target = args[i];
}
if (!target) {
  console.error('usage: smoke.mjs <path-or-url> [--width W] [--height H] [--frame WxH] [--budget MS] [--reduced-motion] [--assert "<string>"]...');
  process.exit(2);
}
let url = /^https?:\/\//.test(target) ? target : pathToFileURL(resolve(target)).href;
if (frame) {
  const m = /^(\d+)x(\d+)$/.exec(frame);
  if (!m || !/^https?:\/\//.test(url)) {
    console.error('FAIL: --frame needs WxH and an http URL (the wrapper must be same-origin)');
    process.exit(2);
  }
  const u = new URL(url);
  url = `${u.origin}/tools/frame.html?w=${m[1]}&h=${m[2]}&src=${encodeURIComponent(u.pathname + u.search)}`;
  width = Math.max(width, Number(m[1]));
  height = Math.max(height, Number(m[2]));
  asserts.push('data-frame="done"');
}

const run = spawnSync(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${width},${height}`,
  `--virtual-time-budget=${budget}`, '--enable-logging=stderr', '--v=0', ...(reduced ? ['--force-prefers-reduced-motion'] : []), '--dump-dom', url,
], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60000, killSignal: 'SIGKILL' });

if (run.error) {
  const timedOut = run.error.code === 'ETIMEDOUT';
  console.error(timedOut ? 'FAIL: Chrome did not finish within 60s' : `FAIL: could not run Chrome: ${run.error.message}`);
  process.exit(1);
}

const failures = [];
for (const line of (run.stderr || '').split('\n')) {
  // Headless Chrome reports every console call (log/warn/error) as INFO:CONSOLE, so any console output counts as an error.
  if (!line.includes('CONSOLE')) continue;
  // The only tolerated line: a 404 for the browser's automatic /favicon.ico request.
  if (/Failed to load resource: the server responded with a status of 404/.test(line) && /\/favicon\.ico\b/.test(line)) continue;
  failures.push(`console error: ${line.trim()}`);
}
if (run.status !== 0 || run.signal) failures.push(`Chrome exited abnormally (status ${run.status}, signal ${run.signal})`);
const dom = run.stdout || '';
if (!/<html[\s>]/i.test(dom)) failures.push('empty DOM: Chrome produced no page markup');
for (const a of asserts) if (!dom.includes(a)) failures.push(`missing assert string: ${JSON.stringify(a)}`);

if (failures.length) {
  failures.forEach((f) => console.error(f));
  process.exit(1);
}
process.stdout.write(dom);
process.exit(0);
