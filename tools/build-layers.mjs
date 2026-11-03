#!/usr/bin/env node
// Writes each project page's layers rows into its markup from the figure's own data-layers JSON, so the
// panel reads without JavaScript; js/layers.js only positions and animates the rows that are there.
// Usage: node tools/build-layers.mjs [--check]   (--check exits 1 if any page is out of date, writes nothing)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const check = process.argv.includes('--check');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const FIG = /(<div id="layers" class="layers" data-layers='([^']*)'>)([\s\S]*?)(<\/div>\n\n<a class="next")/;

let stale = 0;
for (const f of readdirSync('projects').filter((n) => n.endsWith('.html'))) {
  const path = `projects/${f}`;
  const html = readFileSync(path, 'utf8');
  const m = FIG.exec(html);
  if (!m) continue;
  const rows = JSON.parse(m[2]).map(({ label, line }) =>
    `\n  <div class="layers-row"><div class="layers-rule"></div><p class="layers-label">${esc(label)}</p><p class="layers-line">${esc(line)}</p></div>`).join('') + '\n';
  const next = html.replace(FIG, `$1${rows}$4`);
  if (next === html) continue;
  stale++;
  if (check) console.error(`${path}: layers rows are out of date, run node tools/build-layers.mjs`);
  else writeFileSync(path, next);
}
process.exit(check && stale ? 1 : 0);
