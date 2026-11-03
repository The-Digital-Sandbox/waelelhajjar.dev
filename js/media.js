/* Videos play only while on screen. Under reduced motion they never play. */
export default function initMedia(root = document) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) e.target.play().catch(() => {});
      else e.target.pause();
    }
  }, { threshold: 0.3 });
  root.querySelectorAll('video').forEach((v) => io.observe(v));
}
