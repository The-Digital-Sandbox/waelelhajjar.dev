/* How far the next card has slid over this one: 0 while the next card is at or below the
   bottom of the viewport, 1 once it reaches the top. A stuck sticky card stays at top 0, so
   progress is measured from the NEXT card's getBoundingClientRect().top. */
export function stackProgress(nextTop, viewportH) {
  if (!(viewportH > 0)) return 0;
  return Math.min(1, Math.max(0, 1 - nextTop / viewportH));
}

/* Writes --covered on each .card: one frame when the stack comes into view, then one frame per scroll or
   resize while it stays in view. Nothing runs while the page is idle. */
export default function initStack(container) {
  if (!container) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  const cards = [...container.querySelectorAll('.card')];
  let raf = 0;
  let inView = false;
  const frame = () => {
    raf = 0;
    const vh = window.innerHeight;
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      const p = next ? stackProgress(next.getBoundingClientRect().top, vh) : 0;
      card.style.setProperty('--covered', p);
    });
  };
  const request = () => { if (inView && !raf) raf = requestAnimationFrame(frame); };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    if (inView) request();
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(container);
}
