export function initProductCarousel() {
 const carousels = document.querySelectorAll('[data-product-carousel]');
 if (!carousels.length) return;
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 carousels.forEach(carousel => {
  const track = carousel.querySelector('[data-carousel-track]');
  if (!track) return;
  const previous = carousel.querySelector('[data-carousel-prev]');
  const next = carousel.querySelector('[data-carousel-next]');
  const controls = carousel.querySelector('[data-carousel-controls]');
  const updateControls = () => {
   if (!previous || !next || !controls) return;
   const maximum = track.scrollWidth - track.clientWidth;
   controls.hidden = maximum <= 2;
   previous.disabled = track.scrollLeft <= 2;
   next.disabled = track.scrollLeft >= maximum - 2;
  };
  let frame = 0;
  const scheduleControls = () => {
   if (frame) return;
   frame = requestAnimationFrame(() => { frame = 0; updateControls(); });
  };
  track.addEventListener('scroll', scheduleControls, {passive: true});
  if ('ResizeObserver' in window) new ResizeObserver(scheduleControls).observe(track);
  else window.addEventListener('resize', scheduleControls);
  let pointer = null;
  let suppressClick = false;
  const scroll = direction => {
   const card = track.firstElementChild;
   if (!card) return;
   const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap);
   track.scrollBy({left: direction * step, behavior: reduced.matches ? 'auto' : 'smooth'});
  };
  previous?.addEventListener('click', () => scroll(-1));
  next?.addEventListener('click', () => scroll(1));
  updateControls();
  track.addEventListener('keydown', event => {
   if (event.target !== track || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
   event.preventDefault();
   if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') scroll(event.key === 'ArrowLeft' ? -1 : 1);
   else track.scrollTo({left: event.key === 'Home' ? 0 : track.scrollWidth, behavior: reduced.matches ? 'auto' : 'smooth'});
  });
  track.addEventListener('pointerdown', event => {
   if (event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary ||
    (event.target.closest('button, a, input, select, textarea, label') && !event.target.closest('[data-product-gallery]'))) return;
   pointer = {id: event.pointerId, x: event.clientX, scroll: track.scrollLeft, dragging: false};
   track.classList.add('is-drag-ready');
  });
  track.addEventListener('pointermove', event => {
   if (!pointer || event.pointerId !== pointer.id) return;
   const distance = event.clientX - pointer.x;
   if (!pointer.dragging && Math.abs(distance) < 6) return;
   if (!pointer.dragging) track.setPointerCapture(event.pointerId);
   pointer.dragging = true;
   track.classList.add('is-dragging');
   event.preventDefault();
   track.scrollLeft = pointer.scroll - distance;
  });
  const finish = event => {
   if (!pointer || event.pointerId !== pointer.id) return;
   suppressClick = pointer.dragging && event.type === 'pointerup';
   pointer = null;
   track.classList.remove('is-dragging', 'is-drag-ready');
   if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
   setTimeout(() => { suppressClick = false; }, 0);
  };
  window.addEventListener('pointerup', finish);
  track.addEventListener('pointerleave', event => { if (pointer && !pointer.dragging) finish(event); });
  track.addEventListener('pointercancel', finish);
  track.addEventListener('lostpointercapture', finish);
  track.addEventListener('dragstart', event => { event.preventDefault(); });
  track.addEventListener('click', event => {
   if (!suppressClick) return;
   event.preventDefault(); event.stopPropagation(); suppressClick = false;
  }, true);
 });
}
