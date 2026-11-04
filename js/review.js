/* Review helpers: ?goto=<id> scrolls that element to the top on load; ?spread sets data-spread="1". */
export default function initReview() {
  const q = new URLSearchParams(location.search);
  const goto = q.get('goto');
  if (goto) {
    window.addEventListener('load', () => {
      const el = document.getElementById(goto);
      if (el) {
        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
        document.documentElement.dataset.goto = goto;
      }
    });
  }
  if (q.has('spread')) document.documentElement.dataset.spread = '1';
}
