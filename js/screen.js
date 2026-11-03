/* Maps live screen content onto the screen quad of a rendered device image.
   Until a render exists the interim CSS device stays and the scene gets is-fallback. */

// Four-point homography: returns the 16-number column-major matrix3d array mapping src to dst.
export function homography(src, dst) {
  const A = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  // Gaussian elimination with partial pivoting on the 8x9 augmented matrix.
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  const [a, b, c, d, e, f, g, h] = A.map((row, i) => row[8] / row[i]);
  return [a, d, 0, g, b, e, 0, h, 0, 0, 1, 0, c, f, 0, 1];
}

export function matrix3dString(m) {
  return `matrix3d(${m.join(',')})`;
}

// box: the screen element's own size in CSS px. size: the drawn image size in CSS px.
// offset: where the drawn image's top-left sits in the scene (non-zero when the image is cropped by cover).
// A null or malformed quad means "not measured yet" and yields null.
export function screenTransform(quad, box, size, offset = { x: 0, y: 0 }) {
  if (!Array.isArray(quad) || quad.length !== 4) return null;
  if (!quad.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) return null;
  if (!(box.w > 0) || !(box.h > 0)) return null;
  const src = [[0, 0], [box.w, 0], [box.w, box.h], [0, box.h]];
  const dst = quad.map(([x, y]) => [offset.x + x * size.w, offset.y + y * size.h]);
  return matrixOrNull(src, dst);
}

// The same placement as object-fit: cover with object-position: 50% 100% for an image of w x h
// in a scene of W x H: scaled to cover, centred horizontally, anchored to the bottom edge.
export function coverPlacement(W, H, w, h) {
  const scale = Math.max(W / w, H / h);
  return { size: { w: w * scale, h: h * scale }, offset: { x: (W - w * scale) / 2, y: H - h * scale } };
}

function matrixOrNull(src, dst) {
  const m = homography(src, dst);
  return m.every(Number.isFinite) ? matrix3dString(m) : null;
}

function loadImage(url) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('image'));
    img.src = url;
  });
}

// Never throws and never logs. Success marks the scene is-rendered; any failure puts every moved screen
// back into its device, removes the render and marks the scene is-fallback. A scene is composited once:
// data-composited guards a second call while the first is pending or after it succeeded; a failed
// attempt clears it so a later retry can still succeed.
export async function composite(scene) {
  if (scene.dataset.composited) return;
  scene.dataset.composited = 'pending';
  const moved = [];
  let img = null;
  let observer = null;
  try {
    const name = scene.dataset.scene;
    const dir = scene.dataset.renders || 'renders/';
    const res = await fetch(`${dir}${name}.json`);
    if (!res.ok) throw new Error('sidecar');
    const side = await res.json();
    if (side.image === null) throw new Error('no render planned');
    const shots = (side.screens || []).map((s) => {
      const el = scene.querySelector(`.screen[data-screen="${s.id}"]`);
      return { s, el, box: el ? { w: el.offsetWidth, h: el.offsetHeight } : null };
    });
    const usable = shots.filter((x) => x.el && screenTransform(x.s.quad, x.box, { w: 1, h: 1 }));
    if (!usable.length) throw new Error('unmeasured');
    img = await loadImage(`${dir}${side.image || `${name}.webp`}`);
    img.className = 'render';
    img.alt = '';
    const iw = side.width || img.naturalWidth;
    const ih = side.height || img.naturalHeight;
    // Device-sized scenes (data-fit="device") keep the width of the CSS device they replace.
    if (scene.dataset.fit === 'device') {
      const dev = scene.querySelector(':scope > .phone, :scope > .laptop');
      if (dev && dev.offsetWidth) scene.style.width = `${dev.offsetWidth}px`;
    }
    scene.style.setProperty('--render-ratio', `${iw} / ${ih}`);
    const place = () => {
      const { size, offset } = coverPlacement(scene.clientWidth, scene.clientHeight, iw, ih);
      usable.forEach(({ s, el, box }) => {
        el.style.width = `${box.w}px`;
        el.style.height = `${box.h}px`;
        el.style.transform = screenTransform(s.quad, box, size, offset) || '';
        // radius is a fraction of the screen width; px keeps the corners circular on tall screens.
        el.style.clipPath = `inset(0 round ${(s.radius || 0) * box.w}px)`;
      });
    };
    scene.prepend(img);
    usable.forEach(({ el }) => {
      moved.push({ el, parent: el.parentNode, next: el.nextSibling, style: el.getAttribute('style') });
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.transformOrigin = '0 0';
      scene.append(el);
    });
    scene.classList.remove('is-fallback');
    scene.classList.add('is-rendered');
    place();
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(place);
      observer.observe(scene);
    }
    scene.dataset.composited = 'done';
  } catch {
    if (observer) observer.disconnect();
    for (const { el, parent, next, style } of moved.reverse()) {
      parent.insertBefore(el, next);
      el.style.cssText = style || '';
      if (!style) el.removeAttribute('style');
    }
    if (img && img.parentNode) img.remove();
    if (scene.style) {
      scene.style.removeProperty('--render-ratio');
      if (scene.dataset.fit === 'device') scene.style.removeProperty('width');
    }
    scene.classList.remove('is-rendered');
    scene.classList.add('is-fallback');
    delete scene.dataset.composited;
  }
}
