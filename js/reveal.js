/* Adds is-in to each .reveal once it scrolls into view; under reduced motion adds it to all at once.
   data-reveal-ready tells the inline failsafe in each page's head that the module graph loaded. */
export default function initReveal(root = document) {
  document.documentElement.dataset.revealReady = '1';
  const items = root.querySelectorAll('.reveal');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }, { threshold: 0.2 });
  items.forEach((el) => io.observe(el));
}
