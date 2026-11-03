import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// The banned list is private: tests/banned.local.txt is git-ignored and must exist locally.
// One term per line, # starts a comment line, and \uXXXX escapes are decoded (an em dash is written \u2014).
const LIST = join('tests', 'banned.local.txt');
function loadBanned() {
  if (!existsSync(LIST)) throw new Error(`${LIST} is missing: create it locally (one banned term per line, see README.md)`);
  const terms = readFileSync(LIST, 'utf8').split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
  if (!terms.length) throw new Error(`${LIST} has no terms: add one banned term per line`);
  return terms;
}

const files = [];
const skip = ['node_modules', '.git', '.superpowers', '.claude', 'docs', 'media', 'img'];
const walk = (d) => readdirSync(d).forEach((f) => {
  const p = join(d, f);
  if (skip.includes(f)) return;
  statSync(p).isDirectory() ? walk(p) : /\.(html|css|js|mjs|md|json)$/.test(f) && files.push(p);
});
walk('.');

test('the private banned list exists and is not empty', () => assert.ok(loadBanned().length > 0));

test('no em dashes or banned strings in shipped files', () => {
  const banned = loadBanned();
  for (const f of files) { const s = readFileSync(f, 'utf8'); for (const b of banned) assert.ok(!s.includes(b), `${f} contains a banned term (#${banned.indexOf(b) + 1} in ${LIST})`); }
});

test('at least one HTML file is scanned', () => assert.ok(files.some((f) => f.endsWith('.html'))));
