export function initLandingMotion() {
 const ribbon = document.querySelector('[data-coffee-ribbon]');
 if (!ribbon) return;
 const track = ribbon.querySelector('[data-ribbon-track]');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let visible = true;
 function updatePlayback() {
  track.classList.add('is-running');
  track.classList.toggle('is-paused', !visible || document.hidden || reduced.matches);
 }
 reduced.addEventListener('change', () => {
  updatePlayback();
  if (reduced.matches) {
   for (const element of document.querySelectorAll('[data-reveal]')) element.classList.remove('is-revealing');
  }
 });
 document.addEventListener('visibilitychange', updatePlayback);
 updatePlayback();
 if (!('IntersectionObserver' in window)) return;
 const ribbonObserver = new IntersectionObserver(entries => {
  visible = entries[0].isIntersecting;
  updatePlayback();
 });
 ribbonObserver.observe(ribbon);
 const revealObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
   if (!entry.isIntersecting) continue;
   if (!reduced.matches) entry.target.classList.add('is-revealing');
   revealObserver.unobserve(entry.target);
  }
 }, { threshold: 0.1 });
 for (const element of document.querySelectorAll('[data-reveal]')) {
  revealObserver.observe(element);
  element.addEventListener('focusin', () => element.classList.remove('is-revealing'));
  element.addEventListener('animationend', event => {
   if (event.target === element) element.classList.remove('is-revealing');
  });
 }
}
