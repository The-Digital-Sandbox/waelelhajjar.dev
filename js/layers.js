/* Layers figure: rows start nearly stacked and pull apart as the figure scrolls up the viewport. */
const eased = (p) => 1 - (1 - p) ** 3;

export function layerOffsets(progress, count, gapRest, gapOpen) {
  const gap = gapRest + (gapOpen - gapRest) * eased(progress);
  return Array.from({ length: count }, (_, i) => i * gap);
}

const GAP_REST = 12;
const GAP_OPEN = 150;

// The rows are static markup (written by tools/build-layers.mjs from data-layers); rows are only built
// here from the JSON when a page has none, so the panel never depends on this script to have content.
export default function initLayers(el) {
  if (!el) return;
  let rows = [...el.querySelectorAll(':scope > .layers-row')];
  if (!rows.length) rows = buildRows(el);
  el.classList.add('is-live');

  const place = (progress) => {
    const offsets = layerOffsets(progress, rows.length, GAP_REST, GAP_OPEN);
    rows.forEach((row, i) => { row.style.top = `${offsets[i]}px`; });
    // Fully open: on narrow screens the CSS lets the rows flow so the last one is never clipped.
    el.classList.toggle('is-open', progress >= 1);
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || document.documentElement.dataset.spread === '1') {
    rows.forEach((row) => { row.style.transition = 'none'; });
    place(1);
    return;
  }

  // 0 when the figure's top enters the viewport, 1 when it reaches 20% of the viewport height.
  const update = () => {
    const vh = window.innerHeight;
    const p = (vh - el.getBoundingClientRect().top) / (vh * 0.8);
    place(Math.min(1, Math.max(0, p)));
  };
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}

function buildRows(el) {
  let layers = [];
  try { layers = JSON.parse(el.dataset.layers || '[]'); } catch { layers = []; }
  if (!Array.isArray(layers)) layers = [];
  return layers.map(({ label, line }) => {
    const row = document.createElement('div');
    row.className = 'layers-row';
    row.innerHTML = '<div class="layers-rule"></div><p class="layers-label"></p><p class="layers-line"></p>';
    row.querySelector('.layers-label').textContent = label;
    row.querySelector('.layers-line').textContent = line;
    el.appendChild(row);
    return row;
  });
}
