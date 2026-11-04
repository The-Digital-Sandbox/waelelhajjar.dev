/* Layout and media diagnostics for the smoke tests. Plain script (not a module) so it runs even if a module fails. */
addEventListener('load', function () {
  var d = document.documentElement;
  d.dataset.innerWidth = innerWidth;
  d.dataset.overflow = d.scrollWidth - innerWidth > 1 ? '1' : '0';
  var h = document.querySelector('.hero-head');
  if (h) d.dataset.herolines = Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight));
  setTimeout(function () {
    d.dataset.videosPlaying = Array.prototype.filter.call(document.querySelectorAll('video'), function (v) { return !v.paused; }).length;
  }, 600);
});
