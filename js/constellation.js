/* Thursday's constellation: a vault of notes as a graph. On view a walk lights a path through it,
   then the exchange it produced arrives on the phone. Pure graph functions first, renderer after. */

const LABELS = ['PM hub', 'Weekly email', 'Contractor brief', 'Brand rules', 'Session log', 'Decision', 'Open question', 'Person'];
const MOD = 2147483647;

function lcg(seed) {
  let s = Math.abs(Math.floor(seed)) % MOD || 1;
  return () => {
    s = s * 16807 % MOD;
    return s / MOD;
  };
}

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Notes gather loosely around a few topics. Each links to its nearest note and to one more of its close
// neighbours, so the graph reads as a constellation rather than a scribble.
export function buildGraph(seed, n) {
  const rand = lcg(seed);
  const centres = Array.from({ length: 7 }, () => ({ x: .08 + rand() * .84, y: .1 + rand() * .8 }));
  const nodes = Array.from({ length: n }, (_, i) => {
    const c = centres[Math.floor(rand() * centres.length)];
    const spread = .16 + rand() * .1;
    const x = clamp01(c.x + (rand() + rand() - 1) * spread);
    const y = clamp01(c.y + (rand() + rand() - 1) * spread);
    const hub = i % LABELS.length === 0;
    return { x, y, r: hub ? 2.6 + rand() : 1 + rand() * 1.3, label: LABELS[i % LABELS.length] };
  });
  const links = [];
  // A lone note has nothing to link to; with two, both links go to the only other note.
  if (n < 2) return { nodes, links };
  nodes.forEach((a, i) => {
    const near = nodes.map((b, j) => [j, dist2(a, b)]).filter(([j]) => j !== i).sort((p, q) => p[1] - q[1]);
    const pick = Math.min(near.length - 1, 1 + Math.floor(rand() * Math.min(5, near.length - 1)));
    links.push([i, near[0][0]], [i, near[pick][0]]);
  });
  return { nodes, links };
}

// Follows links (either direction) to the first unvisited neighbour; at a dead end jumps to the nearest unvisited note.
export function walkPath(graph, start, len) {
  const { nodes, links } = graph;
  const want = Math.min(len, nodes.length);
  const seen = new Set([start]);
  const path = [start];
  while (path.length < want) {
    const cur = path[path.length - 1];
    let next = links.find(([a, b]) => a === cur && !seen.has(b))?.[1];
    if (next === undefined) next = links.find(([a, b]) => b === cur && !seen.has(a))?.[0];
    if (next === undefined) {
      let best = Infinity;
      nodes.forEach((node, j) => {
        const d = dist2(nodes[cur], node);
        if (!seen.has(j) && d < best) { best = d; next = j; }
      });
    }
    seen.add(next);
    path.push(next);
  }
  return path;
}

// Reads the exchange from bubbles already in the markup, so the page has one source and works without JS.
export function exchangeFrom(el) {
  return [...el.querySelectorAll('.bubble')].map((b) => ({ side: b.classList.contains('out') ? 'out' : 'in', text: b.textContent }));
}

const NODE = 'rgba(170,230,190,.75)';
const LINK = 'rgba(120,200,150,.18)';
const LIT = '#9FFFB8';
const STEP = 140;
const BUBBLE = 700;
const PAD = 28;

function nearestTo(nodes, x, y) {
  let best = 0;
  nodes.forEach((n, i) => { if (dist2(n, { x, y }) < dist2(nodes[best], { x, y })) best = i; });
  return best;
}

export default function initConstellation(canvas, phoneEl, opts = {}) {
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const graph = buildGraph(opts.seed ?? 7, opts.nodes ?? 200);
  const [sx, sy] = opts.from ?? [.2, .3];
  const path = walkPath(graph, nearestTo(graph.nodes, sx, sy), opts.pathLength ?? 7);
  const exchange = opts.exchange ?? [];

  let w = 0;
  let h = 0;
  let lit = 1; // nodes of the path lit so far
  let frac = 0; // progress of the segment growing towards the next node
  let hover = -1;

  const px = (n) => [PAD + n.x * (w - 2 * PAD), PAD + n.y * (h - 2 * PAD)];

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const dot = (n, extra) => {
    const [x, y] = px(n);
    ctx.beginPath();
    ctx.arc(x, y, n.r + extra, 0, Math.PI * 2);
    ctx.fill();
  };

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1;
    ctx.strokeStyle = LINK;
    ctx.beginPath();
    graph.links.forEach(([a, b]) => {
      ctx.moveTo(...px(graph.nodes[a]));
      ctx.lineTo(...px(graph.nodes[b]));
    });
    ctx.stroke();
    ctx.fillStyle = NODE;
    graph.nodes.forEach((n) => dot(n, 0));

    ctx.shadowBlur = 12;
    ctx.shadowColor = LIT;
    ctx.strokeStyle = LIT;
    ctx.fillStyle = LIT;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 1; i < lit; i++) {
      ctx.moveTo(...px(graph.nodes[path[i - 1]]));
      ctx.lineTo(...px(graph.nodes[path[i]]));
    }
    if (frac > 0 && lit < path.length) {
      const [ax, ay] = px(graph.nodes[path[lit - 1]]);
      const [bx, by] = px(graph.nodes[path[lit]]);
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + (bx - ax) * frac, ay + (by - ay) * frac);
    }
    ctx.stroke();
    for (let i = 0; i < lit; i++) dot(graph.nodes[path[i]], 1.4);

    // A ring on the head of the walk, and on the note under the pointer.
    const ring = (n) => {
      const [x, y] = px(n);
      ctx.beginPath();
      ctx.arc(x, y, n.r + 7, 0, Math.PI * 2);
      ctx.stroke();
    };
    ctx.lineWidth = 1;
    ring(graph.nodes[path[lit - 1]]);
    if (hover >= 0) {
      dot(graph.nodes[hover], 1.4);
      ring(graph.nodes[hover]);
    }
    ctx.shadowBlur = 0;
  };

  const say = (line, animate) => {
    const b = document.createElement('div');
    b.className = `bubble ${line.side === 'out' ? 'out' : 'in'}${animate ? ' is-new' : ''}`;
    b.textContent = line.text;
    phoneEl.append(b);
  };

  const finish = () => { canvas.dataset.state = 'done'; };

  if (phoneEl) phoneEl.querySelectorAll('.bubble').forEach((b) => b.remove());
  size();

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    lit = path.length;
    if (phoneEl) exchange.forEach((line) => say(line, false));
    finish();
  }
  draw();

  if (typeof ResizeObserver === 'function') new ResizeObserver(() => { size(); draw(); }).observe(canvas);

  if (opts.hover) {
    const tip = document.createElement('span');
    tip.className = 'constellation-tip';
    tip.hidden = true;
    canvas.after(tip);
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      const k = w / rect.width; // undo any CSS scale on an ancestor
      const mx = (e.clientX - rect.left) * k;
      const my = (e.clientY - rect.top) * k;
      let best = -1;
      let bestD = 44 ** 2;
      graph.nodes.forEach((n, i) => {
        const [x, y] = px(n);
        const d = (x - mx) ** 2 + (y - my) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best === hover) return;
      hover = best;
      draw();
      tip.hidden = best < 0;
      if (best < 0) return;
      const [x, y] = px(graph.nodes[best]);
      tip.textContent = graph.nodes[best].label;
      tip.style.left = `${canvas.offsetLeft + x}px`;
      tip.style.top = `${canvas.offsetTop + y}px`;
    });
    canvas.addEventListener('mouseleave', () => {
      hover = -1;
      tip.hidden = true;
      draw();
    });
  }

  if (reduced) return;

  const run = () => {
    let begun = performance.now();
    const grow = (now) => {
      if (lit >= path.length) return;
      frac = Math.min(1, (now - begun) / STEP);
      draw();
      requestAnimationFrame(grow);
    };
    requestAnimationFrame(grow);
    const step = setInterval(() => {
      lit += 1;
      frac = 0;
      begun = performance.now();
      draw();
      if (lit < path.length) return;
      clearInterval(step);
      if (!phoneEl) { finish(); return; }
      exchange.forEach((line, i) => setTimeout(() => {
        say(line, true);
        if (i === exchange.length - 1) finish();
      }, BUBBLE * (i + 1)));
      if (!exchange.length) finish();
    }, STEP);
  };

  if (typeof IntersectionObserver !== 'function') { run(); return; }
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    run();
  }, { threshold: .5 });
  io.observe(canvas);
}
