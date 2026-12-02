import { notify } from './notify.js';
export function initAdminOrder() {
 const root = document.querySelector('[data-admin-order]');
 if (!root) return;
 const body = root.querySelector('tbody');
 const status = root.querySelector('[data-order-status]');
 const undo = root.querySelector('[data-order-undo]');
 const reload = root.querySelector('[data-order-reload]');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let settling = false, busy = false, blocked = false, previousOrder = null, gesture = null, frame = 0;
 const rows = () => Array.from(body.querySelectorAll('[data-order-row]'));
 const ids = () => rows().map(row => Number(row.dataset.orderId));
 const groupRows = row => rows().filter(item => item.dataset.orderGroup === row.dataset.orderGroup);
 const restore = order => {
  const lookup = new Map(rows().map(row => [Number(row.dataset.orderId), row]));
  order.forEach(id => body.append(lookup.get(id)));
 };
 const controls = () => {
  rows().forEach(row => {
   const group = groupRows(row);
   row.querySelector('[data-order-handle]').disabled = busy || settling || blocked || group.length < 2;
  });
  undo.disabled = busy || settling || blocked || !previousOrder;
 };
 const animateLayout = change => {
  const positions = new Map(rows().map(row => [row, row.getBoundingClientRect()]));
  change();
  if (reduced.matches) return;
  rows().forEach(row => {
   if (row.classList.contains('is-lifted')) return;
   const before = positions.get(row), after = row.getBoundingClientRect();
   if (before.top === after.top) return;
   row.getAnimations().forEach(animation => animation.cancel());
   row.animate([{transform: 'translateY(' + (before.top - after.top) + 'px)'}, {transform: 'translateY(0)'}],
    {duration: 200, easing: 'cubic-bezier(.2,.8,.2,1)'});
  });
 };
 const save = async (before, isUndo = false) => {
  if (JSON.stringify(before) === JSON.stringify(ids())) { controls(); return; }
  const focused = document.activeElement;
  busy = true; root.setAttribute('aria-busy', 'true'); controls();
  status.classList.remove('is-error');
  status.textContent = 'Сохраняем порядок…';
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 15000);
  try {
   const payload = new URLSearchParams({csrf: root.dataset.orderCsrf, snapshot: root.dataset.orderSnapshot, order: JSON.stringify(ids())});
   const response = await fetch(root.dataset.orderUrl, {method: 'POST', body: payload, signal: abort.signal, headers: {Accept: 'application/json'}});
   if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Не удалось сохранить порядок. Обновите список.');
   const result = await response.json();
   if (!response.ok || !result.success) throw new Error(result.errors?.order || 'Не удалось сохранить порядок. Обновите список.');
   root.dataset.orderSnapshot = result.data.snapshot;
   previousOrder = isUndo ? null : before;
   status.textContent = isUndo ? 'Предыдущее расположение восстановлено' : 'Порядок сохранён';
   notify(status.textContent);
  } catch (error) {
   animateLayout(() => restore(before));
   blocked = true; reload.hidden = false;
   status.classList.add('is-error');
   status.textContent = error.name === 'AbortError' ? 'Ответ сервера не получен. Обновите список, чтобы проверить сохранённый порядок.' :
    error instanceof TypeError ? 'Нет связи с сервером. Порядок возвращён; обновите список перед следующей правкой.' : error.message;
   notify(status.textContent);
  } finally {
   clearTimeout(timeout); busy = false; root.removeAttribute('aria-busy'); controls();
   if (focused instanceof HTMLButtonElement && !focused.disabled) focused.focus({preventScroll: true});
  }
 };
 const announce = row => {
  const group = groupRows(row);
  status.textContent = row.dataset.orderName + ': место ' + (group.indexOf(row) + 1) + ' из ' + group.length;
 };
 root.addEventListener('keydown', event => {
  const handle = event.target.closest('[data-order-handle]');
  if (!handle || !['ArrowUp', 'ArrowDown'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (handle.disabled || busy || settling || blocked || gesture) return;
  const row = handle.closest('[data-order-row]'), group = groupRows(row), index = group.indexOf(row);
  const direction = event.key === 'ArrowUp' ? -1 : 1;
  if (!group[index + direction]) { announce(row); return; }
  const before = ids();
  animateLayout(() => {
   if (direction < 0) body.insertBefore(row, group[index - 1]);
   else body.insertBefore(group[index + 1], row);
  });
  save(before);
 });
 undo.addEventListener('click', () => {
  if (!previousOrder || busy || settling || blocked) return;
  const before = ids();
  animateLayout(() => restore(previousOrder));
  save(before, true);
 });
 const createGhost = drag => {
  const bounds = drag.row.getBoundingClientRect();
  drag.offset = drag.y - bounds.top;
  drag.left = bounds.left; drag.width = bounds.width;
  const ghost = document.createElement('table');
  ghost.className = 'admin-table admin-order__ghost';
  ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
  const section = document.createElement('tbody');
  const clone = drag.row.cloneNode(true);
  clone.removeAttribute('data-order-row'); clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach(item => item.removeAttribute('id'));
  clone.querySelectorAll('button,a,input').forEach(item => { item.tabIndex = -1; });
  section.append(clone); ghost.append(section); document.body.append(ghost);
  const actualCells = Array.from(drag.row.children);
  Array.from(clone.children).forEach((cell, index) => {
   const width = actualCells[index].getBoundingClientRect().width + 'px';
   cell.animate([{width}, {width}], {duration: 1, fill: 'both'});
  });
  drag.ghost = ghost;
  drag.motion = ghost.animate([{width: bounds.width + 'px', transform: 'translate(' + bounds.left + 'px,' + bounds.top + 'px)'},
   {width: bounds.width + 'px', transform: 'translate(' + bounds.left + 'px,' + bounds.top + 'px)'}], {duration: 1, fill: 'both'});
  drag.row.classList.add('is-lifted'); root.classList.add('is-dragging');
  root.setPointerCapture(drag.id);
  announce(drag.row);
 };
 const tick = () => {
  frame = 0;
  if (!gesture?.dragging) return;
  const drag = gesture;
  const edge = 70;
  if (drag.y < edge) window.scrollBy(0, -Math.ceil((edge - drag.y) / 7));
  else if (drag.y > innerHeight - edge) window.scrollBy(0, Math.ceil((drag.y - innerHeight + edge) / 7));
  const transform = 'translate(' + (drag.left + drag.x - drag.startX) + 'px,' + (drag.y - drag.offset) + 'px) scale(1.015)';
  drag.motion.effect.setKeyframes([{width: drag.width + 'px', transform}, {width: drag.width + 'px', transform}]);
  const peers = groupRows(drag.row).filter(row => row !== drag.row);
  const target = peers.find(row => drag.y < row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2);
  const reference = target || peers[peers.length - 1]?.nextElementSibling;
  if (reference !== drag.row && drag.row.nextElementSibling !== reference) {
   animateLayout(() => body.insertBefore(drag.row, reference || null));
   announce(drag.row);
  }
  frame = requestAnimationFrame(tick);
 };
 const finish = async cancel => {
  const drag = gesture;
  if (!drag) return;
  gesture = null; settling = drag.dragging; controls(); cancelAnimationFrame(frame); frame = 0;
  if (root.hasPointerCapture(drag.id)) root.releasePointerCapture(drag.id);
  if (!drag.dragging) return;
  if (cancel) animateLayout(() => restore(drag.before));
  if (!cancel && !reduced.matches) {
   const bounds = drag.row.getBoundingClientRect();
   await drag.ghost.animate([{transform: 'translate(' + (drag.left + drag.x - drag.startX) + 'px,' + (drag.y - drag.offset) + 'px) scale(1.015)'},
    {transform: 'translate(' + bounds.left + 'px,' + bounds.top + 'px) scale(1)'}],
    {duration: 170, easing: 'cubic-bezier(.2,.8,.2,1)', composite: 'replace'}).finished;
  }
  drag.motion.cancel(); drag.ghost.remove();
  drag.row.classList.remove('is-lifted'); root.classList.remove('is-dragging');
  drag.handle.focus({preventScroll: true});
  settling = false;
  if (cancel) { status.textContent = 'Перемещение отменено'; controls(); }
  else await save(drag.before);
 };
 root.addEventListener('pointerdown', event => {
  const handle = event.target.closest('[data-order-handle]');
  if (!handle || handle.disabled || busy || settling || blocked || gesture || !event.isPrimary || event.button !== 0) return;
  const row = handle.closest('[data-order-row]');
  gesture = {id: event.pointerId, row, handle, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, before: ids(), dragging: false};
 });
 window.addEventListener('pointermove', event => {
  if (!gesture || event.pointerId !== gesture.id) return;
  gesture.x = event.clientX; gesture.y = event.clientY;
  if (!gesture.dragging && Math.hypot(gesture.x - gesture.startX, gesture.y - gesture.startY) < 5) return;
  if (!gesture.dragging) { gesture.dragging = true; createGhost(gesture); frame = requestAnimationFrame(tick); }
  event.preventDefault();
 }, {passive: false});
 window.addEventListener('pointerup', event => { if (gesture?.id === event.pointerId) finish(false); });
 window.addEventListener('pointercancel', event => { if (gesture?.id === event.pointerId) finish(true); });
 root.addEventListener('lostpointercapture', event => { if (event.target === root && gesture?.id === event.pointerId) finish(true); });
 window.addEventListener('keydown', event => { if (gesture && event.key === 'Escape') { event.preventDefault(); finish(true); } });
 window.addEventListener('blur', () => { if (gesture) finish(true); });
 window.addEventListener('beforeunload', event => { if (busy) { event.preventDefault(); event.returnValue = ''; } });
 controls();
}
