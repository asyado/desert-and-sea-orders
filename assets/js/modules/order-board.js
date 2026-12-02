import { notify } from './notify.js';
export function initOrderBoard() {
 const board = document.querySelector('[data-order-board]');
 if (!board) return;
 const feedback = document.querySelector('[data-board-feedback]');
 const dialog = document.querySelector('[data-order-dialog]');
 const frame = dialog.querySelector('[data-order-frame]');
 const loading = dialog.querySelector('[data-order-loading]');
 const discard = dialog.querySelector('[data-order-discard]');
 let dragged; let blockedColumn; let moving = false; let opener; let originalId; let dirty = false; let submitting = false; let changed = false; let scroll;
 function report(message, failed = false) {
  feedback.hidden = false; feedback.textContent = message; feedback.classList.toggle('is-error', failed);
  if (failed) {
   const button = document.createElement('button'); button.type = 'button'; button.className = 'order-board__action'; button.textContent = 'Обновить доску';
   button.addEventListener('click', async () => { try { await refreshBoard(); feedback.hidden = true; } catch (error) { notify(error.message); } });
   feedback.append(' ', button);
  }
 }
 function recount() {
  board.querySelectorAll('[data-board-column]').forEach(column => {
   const count = column.querySelectorAll('[data-board-card]').length;
   column.querySelector('[data-column-count]').textContent = String(count);
   column.querySelector('[data-column-empty]').hidden = count > 0;
  });
 }
 function restoreScroll() {
  if (!scroll) return;
  window.scrollTo(scroll.x, scroll.y); board.scrollLeft = scroll.boardX; board.scrollTop = scroll.boardY;
 }
 async function refreshBoard() {
  const response = await fetch(location.href, {cache: 'no-store'});
  if (!response.ok) throw new Error('Не удалось обновить доску. Проверьте соединение.');
  const html = new DOMParser().parseFromString(await response.text(), 'text/html');
  const next = html.querySelector('[data-order-board]');
  if (!next) throw new Error('Сессия завершена. Обновите страницу и войдите снова.');
  const x = board.scrollLeft; const y = window.scrollY;
  board.innerHTML = next.innerHTML; board.dataset.csrf = next.dataset.csrf;
  for (const hook of ['[data-order-summary]','[data-order-count]']) {
   const source = html.querySelector(hook); const target = document.querySelector(hook);
   if (source && target) target.textContent = source.textContent;
  }
  board.scrollLeft = x; window.scrollTo(window.scrollX, y);
 }
 function showOrder(card, trigger) {
  if (moving || dialog.open) return;
  originalId = card.dataset.boardCard; opener = trigger || card.querySelector('[data-order-open]');
  scroll = {x: window.scrollX, y: window.scrollY, boardX: board.scrollLeft, boardY: board.scrollTop};
  dirty = false; submitting = false; changed = false; discard.hidden = true; loading.hidden = false; frame.hidden = true;
  const url = new URL(card.querySelector('[data-order-open]').href); url.searchParams.set('embedded', '1');
  frame.src = url.href; document.body.classList.add('is-order-open'); dialog.showModal(); dialog.querySelector('[data-order-close]').focus();
 }
 function closeOrder(force = false) {
  if (submitting) { notify('Дождитесь сохранения заказа.'); return; }
  if (dirty && !force) { discard.hidden = false; dialog.querySelector('[data-order-keep]').focus(); return; }
  dialog.close();
 }
 frame.addEventListener('load', () => {
  if (!dialog.open || !frame.contentDocument || !frame.getAttribute('src')) return;
  loading.hidden = true; frame.hidden = false; submitting = false; dirty = false;
  const doc = frame.contentDocument;
  dirty = Boolean(doc.querySelector('[data-form-error]'));
  if (!doc.querySelector('.admin--order-embedded')) { loading.textContent = 'Не удалось открыть заказ. Обновите страницу и проверьте вход в админку.'; loading.hidden = false; frame.hidden = true; return; }
  doc.querySelectorAll('form').forEach(form => {
   const url = new URL(form.action); url.searchParams.set('embedded','1'); form.action = url.href;
   form.addEventListener('input', () => { dirty = true; });
   form.addEventListener('change', () => { dirty = true; });
   form.addEventListener('submit', () => { if (form.checkValidity()) { submitting = true; changed = true; dirty = false; } });
  });
  doc.addEventListener('click', event => { if (event.target.closest('[data-order-back]')) { event.preventDefault(); closeOrder(); } });
  doc.addEventListener('keydown', event => { if (event.key === 'Escape' && !doc.querySelector('dialog[open]')) { event.preventDefault(); closeOrder(); } });
 });
 dialog.querySelector('[data-order-close]').addEventListener('click', () => closeOrder());
 dialog.querySelector('[data-order-keep]').addEventListener('click', () => { discard.hidden = true; frame.focus(); });
 dialog.querySelector('[data-order-leave]').addEventListener('click', () => closeOrder(true));
 dialog.addEventListener('cancel', event => { event.preventDefault(); closeOrder(); });
 dialog.addEventListener('close', async () => {
  document.body.classList.remove('is-order-open'); frame.removeAttribute('src'); frame.hidden = true;
  restoreScroll(); opener?.focus({preventScroll: true});
  requestAnimationFrame(() => { restoreScroll(); opener?.focus({preventScroll: true}); });
  if (changed) {
   try {
    await refreshBoard(); restoreScroll();
    board.querySelector('[data-board-card="' + originalId + '"] [data-order-open]')?.focus({preventScroll: true});
   } catch (error) { report(error.message, true); }
  }
 });
 board.addEventListener('click', event => {
  const link = event.target.closest('[data-order-open]');
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || window.getSelection()?.toString()) return;
  const card = event.target.closest('[data-board-card]');
  if (!card || (!link && event.target.closest('a,button,input,select,label,textarea'))) return;
  event.preventDefault(); showOrder(card, link);
 });
 async function moveCard(card, status) {
  if (moving || !card || status === card.dataset.status || !card.dataset.allowed.split(',').includes(status)) return;
  const target = board.querySelector('[data-board-column="' + status + '"] [data-board-items]');
  const previous = card.parentElement; const sibling = card.nextSibling; const previousStatus = card.dataset.status;
  const revision = Number(card.dataset.revision);
  moving = true; feedback.hidden = true; board.querySelectorAll('[data-order-move]').forEach(select => { select.disabled = true; }); card.classList.add('is-saving'); card.setAttribute('aria-busy','true'); card.draggable = false;
  target.append(card); recount();
  const data = new FormData(); data.set('csrf',board.dataset.csrf); data.set('revision',String(revision)); data.set('status',status);
  const url = new URL(board.dataset.action,location.href); url.searchParams.set('id',card.dataset.boardCard);
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(),20000);
  try {
   const response = await fetch(url,{method:'POST',body:data,headers:{Accept:'application/json'},signal:controller.signal});
   const result = await response.json();
   if (!response.ok || !result.success) throw new Error(Object.values(result.errors || {}).join(' ') || 'Не удалось сохранить статус.');
   card.dataset.status = status; card.dataset.revision = String(result.data.revision); card.classList.remove('is-sync-error'); card.draggable = true;
   const select = card.querySelector('[data-order-move]'); select.replaceChildren(new Option('Статус…',''));
   const allowed = [];
   board.querySelectorAll('[data-board-column]').forEach(column => {
    const key = column.dataset.boardColumn;
    if (key === status || (key === 'shipped' && card.dataset.fulfillment === 'pickup')) return;
    allowed.push(key); select.add(new Option(column.querySelector('.order-board__heading').textContent.replace(/\d+/g,'').trim(),key));
   });
   card.dataset.allowed = allowed.join(',');
   document.querySelector('[data-order-count]').textContent = String(result.data.counts.new || 0);
   document.querySelector('[data-order-summary]').textContent = 'Новых ' + (result.data.counts.new || 0) + ' · ожидают связи ' + (result.data.counts.contacted || 0);
   notify('Статус сохранён');
  } catch (error) {
   previous.insertBefore(card,sibling?.parentElement === previous ? sibling : null); card.dataset.status = previousStatus; card.classList.add('is-sync-error');
   report(error.message + ' Не удалось подтвердить сохранение. Обновите доску перед повтором.',true);
  } finally {
   clearTimeout(timeout); moving = false; card.classList.remove('is-saving'); card.removeAttribute('aria-busy'); card.querySelector('[data-order-move]').value = ''; board.querySelectorAll('[data-order-move]').forEach(select => { select.disabled = select.closest('[data-board-card]').classList.contains('is-sync-error'); }); recount();
  }
 }
 board.addEventListener('change', event => { if (event.target.matches('[data-order-move]')) moveCard(event.target.closest('[data-board-card]'),event.target.value); });
 board.addEventListener('dragstart', event => {
  const card = event.target.closest('[data-board-card]');
  if (moving || !card || card.draggable === false || event.target.closest('a,button,select')) { event.preventDefault(); return; }
  dragged = card; event.dataTransfer.setData('text/plain',card.dataset.boardCard); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setDragImage(card,24,24);
  requestAnimationFrame(() => card.classList.add('is-dragging'));
 });
 board.addEventListener('dragover', event => {
  const column = event.target.closest('[data-board-column]');
  if (!column || !dragged || moving) return;
  board.querySelectorAll('.is-drop-blocked').forEach(node => node.classList.remove('is-drop-blocked'));
  if (column.dataset.boardColumn === 'shipped' && dragged.dataset.fulfillment === 'pickup') {
   event.preventDefault(); event.dataTransfer.dropEffect = 'none'; column.classList.add('is-drop-blocked');
   if (blockedColumn !== column) report('Это самовывоз: после готовности заказ выдаётся покупателю. Для курьера сначала измените способ получения на доставку в карточке заказа.');
   blockedColumn = column; return;
  }
  blockedColumn = null;
  if (!dragged.dataset.allowed.split(',').includes(column.dataset.boardColumn)) return;
  event.preventDefault(); event.dataTransfer.dropEffect = 'move';
  board.querySelectorAll('.is-drop-target').forEach(node => node.classList.remove('is-drop-target')); column.classList.add('is-drop-target');
 });
 board.addEventListener('drop', event => {
  const column = event.target.closest('[data-board-column]'); event.preventDefault();
  board.querySelectorAll('.is-drop-target').forEach(node => node.classList.remove('is-drop-target'));
  if (column && dragged && event.dataTransfer.getData('text/plain') === dragged.dataset.boardCard) moveCard(dragged,column.dataset.boardColumn);
 });
 board.addEventListener('dragend', () => {
  dragged?.classList.remove('is-dragging'); dragged = null; blockedColumn = null; board.querySelectorAll('.is-drop-blocked').forEach(node => node.classList.remove('is-drop-blocked')); board.querySelectorAll('.is-drop-target').forEach(node => node.classList.remove('is-drop-target'));
 });
}
