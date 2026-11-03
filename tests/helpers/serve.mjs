import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4',
};
const ROOT = process.cwd();

// ES modules are blocked on file://, so pages are served over http for the smoke run.
function serve() {
  const server = createServer(async (req, res) => {
    try {
      // Decode, normalise, then confine to ROOT so ".." cannot escape.
      const raw = new URL(req.url, 'http://x').pathname;
      const path = normalize(decodeURIComponent(raw));
      const file = join(ROOT, path === '/' ? 'index.html' : path);
      if (!file.startsWith(ROOT + '/')) throw new Error('outside root');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

export async function withServer(fn) {
  const server = await serve();
  try {
    return await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

export async function smoke(url, { width, height, frame, budget, reducedMotion = false, asserts = [] } = {}) {
  const args = ['tools/smoke.mjs', url];
  if (width) args.push('--width', String(width));
  if (budget) args.push('--budget', String(budget));
  if (height) args.push('--height', String(height));
  if (frame) args.push('--frame', frame);
  if (reducedMotion) args.push('--reduced-motion');
  for (const a of asserts) args.push('--assert', a);
  const child = spawn('node', args);
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => { stdout += d; });
  child.stderr.on('data', (d) => { stderr += d; });
  const status = await new Promise((ok) => child.on('close', ok));
  return { status, stdout, stderr };
}
