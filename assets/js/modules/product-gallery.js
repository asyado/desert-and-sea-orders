export function initProductGallery() {
 const dialog = document.querySelector('[data-gallery-dialog]');
 if (!dialog) return;
 const viewport = dialog.querySelector('[data-gallery-viewport]');
 const thumbnails = dialog.querySelector('[data-gallery-thumbnails]');
 const previous = dialog.querySelector('[data-gallery-previous]');
 const next = dialog.querySelector('[data-gallery-next]');
 const navigation = dialog.querySelector('[data-gallery-navigation]');
 const title = dialog.querySelector('#gallery-title');
 const count = dialog.querySelector('[data-gallery-count]');
 let frames = [], buttons = [], index = 0, opener = null, touch = null;
 const show = value => {
  index = Math.max(0, Math.min(value, frames.length - 1));
  frames.forEach((frame, i) => { frame.hidden = i !== index; });
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  previous.disabled = index === 0;
  next.disabled = index === frames.length - 1;
  count.textContent = (index + 1) + ' / ' + frames.length;
 };
 document.querySelectorAll('[data-product-gallery]').forEach(trigger => {
  trigger.addEventListener('click', () => {
   const source = document.querySelector('[data-gallery-source="' + trigger.dataset.productGallery + '"]');
   if (!source || dialog.open) return;
   opener = trigger;
   title.textContent = source.dataset.galleryTitle;
   viewport.replaceChildren(source.content.cloneNode(true));
   frames = Array.from(viewport.children);
   thumbnails.replaceChildren();
   buttons = frames.map((frame, i) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'product-gallery__thumbnail';
    button.setAttribute('aria-label', 'Фото ' + (i + 1) + ': ' + title.textContent);
    const image = frame.querySelector('img').cloneNode(true);
    image.sizes = '72px'; image.alt = '';
    button.append(image);
    button.addEventListener('click', () => show(i));
    thumbnails.append(button); return button;
   });
   navigation.hidden = thumbnails.hidden = frames.length < 2;
   show(0); dialog.showModal();
  });
 });
 dialog.querySelector('[data-gallery-close]').addEventListener('click', () => dialog.close());
 previous.addEventListener('click', () => show(index - 1));
 next.addEventListener('click', () => show(index + 1));
 dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  show(event.key === 'Home' ? 0 : event.key === 'End' ? frames.length - 1 : index + (event.key === 'ArrowLeft' ? -1 : 1));
 });
 dialog.addEventListener('click', event => {
  const bounds = dialog.getBoundingClientRect();
  if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
 });
 viewport.addEventListener('pointerdown', event => { if (event.pointerType === 'touch') touch = {x: event.clientX, y: event.clientY}; });
 viewport.addEventListener('pointerup', event => {
  if (!touch) return;
  const dx = event.clientX - touch.x, dy = event.clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) show(index + (dx < 0 ? 1 : -1));
 });
 viewport.addEventListener('pointercancel', () => { touch = null; });
 dialog.addEventListener('close', () => {
  touch = null; viewport.replaceChildren(); thumbnails.replaceChildren(); frames = []; buttons = [];
  opener?.focus({preventScroll: true});
 });
}
