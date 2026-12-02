const __module0 = (() => {
let region;
let timeout;
function initNotify() {
 region = document.querySelector('[data-notify]');
 if (!region) return;
}
function notify(message) {
 if (!region) return;
 clearTimeout(timeout);
 region.textContent = message;
 timeout = setTimeout(() => { region.textContent = ''; }, 6500);
}

return {initNotify,notify};
})();

const __module1 = (() => {
const { notify } = __module0;

function initOrderBoard() {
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

return {initOrderBoard};
})();

const __module2 = (() => {
function initOrderSmtp() {
 const form = document.querySelector('[data-order-smtp]');
 if (!form) return;
 form.querySelector('[data-smtp-preset]').addEventListener('change', event => {
  const presets = {mailpit: {host: 'mailpit', port: '1025', tls: 'none', username: ''}, gmail: {host: 'smtp.gmail.com', port: '587', tls: 'starttls'}};
  const preset = presets[event.target.value];
  if (preset) for (const [key, value] of Object.entries(preset)) form.elements[key].value = value;
 });
 const dialog = document.querySelector('[data-smtp-test-dialog]');
 const opener = document.querySelector('[data-smtp-test-open]');
 if (!dialog || !opener) return;
 const testForm = dialog.querySelector('[data-smtp-test-form]');
 const recipient = testForm.elements.test_email;
 const submit = testForm.querySelector('[data-smtp-test-submit]');
 const close = dialog.querySelector('[data-smtp-test-close]');
 let busy = false;
 function open() { if (!dialog.open) dialog.showModal(); recipient.focus(); }
 opener.addEventListener('click', open);
 close.addEventListener('click', () => { if (!busy) dialog.close(); });
 dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
 dialog.addEventListener('close', () => opener.focus({preventScroll: true}));
 testForm.addEventListener('submit', event => {
  if (busy) { event.preventDefault(); return; }
  busy = true; testForm.setAttribute('aria-busy','true'); submit.disabled = true; close.disabled = true; recipient.readOnly = true; submit.textContent = 'Отправляем…';
 });
 window.addEventListener('pageshow', () => {
  busy = false; testForm.removeAttribute('aria-busy'); submit.disabled = false; close.disabled = false; recipient.readOnly = false; submit.textContent = 'Отправить тестовое письмо';
 });
 if (dialog.dataset.show === 'true') open();
}

return {initOrderSmtp};
})();

const __module3 = (() => {
const { notify } = __module0;

function initCustomerOrderAdmin() {
 const count = document.querySelector('[data-order-count]');
 if (!count) return;
 const url = new URL(count.closest('a').href); url.searchParams.set('action', 'counts');
 let lastCount;
 async function refreshCounts() {
  if (document.hidden) return;
  try {
   const response = await fetch(url, {cache: 'no-store', headers: {Accept: 'application/json'}});
   if (!response.ok) throw new Error('Не удалось проверить новые заказы.');
   const result = await response.json();
   if (!result.success) throw new Error('Сессия завершена. Войдите снова.');
   const next = Number(result.data.new || 0);
   count.textContent = String(next);
   if (lastCount !== undefined && next > lastCount) notify('Получен новый заказ. Откройте раздел «Заказы».');
   lastCount = next;
  } catch (error) { count.textContent = '?'; count.title = error.message; }
 }
 refreshCounts(); setInterval(refreshCounts, 20000);
 const statusForm = document.querySelector('[data-order-status-form]');
 if (statusForm) {
  function updateStatusFields() {
   const value = statusForm.elements.status.value;
   const schedule = statusForm.querySelector('[data-order-status-schedule]'); schedule.hidden = value !== 'confirmed'; statusForm.elements.scheduled_at.disabled = schedule.hidden;
   const back = value !== statusForm.elements.status.options[0].value && value !== 'cancelled';
   statusForm.elements.note.required = back;
   if (back || value === 'cancelled') statusForm.querySelector('[data-order-status-extra]').open = true;
  }
  statusForm.elements.status.addEventListener('change', updateStatusFields); updateStatusFields();
 }
 const form = document.querySelector('[data-customer-order-edit]');
 if (!form) return;
 const list = form.querySelector('[data-order-edit-items]');
 const money = value => (value / 100).toLocaleString('ru-RU', {style: 'currency', currency: 'ILS'});
 let counter = list.children.length;
 function update() {
  const rows = [...list.querySelectorAll('[data-edit-row]')];
  const items = rows.map(row => ({id: Number(row.dataset.productId), weight: Number(row.dataset.weight), grind: row.dataset.grind, quantity: Number(row.querySelector('[data-edit-quantity]').value), expected_price: Number(row.dataset.price)}));
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.expected_price, 0);
  const fee = form.elements.fulfillment.value === 'pickup' || subtotal >= Number(form.dataset.threshold) ? 0 : Number(form.dataset.rate);
  form.querySelector('[data-edit-json]').value = JSON.stringify(items);
  form.querySelector('[data-edit-total]').value = String(subtotal + fee);
  form.querySelector('[data-edit-preview]').textContent = 'Новый итог: товары ' + money(subtotal) + ' + доставка ' + money(fee) + ' = ' + money(subtotal + fee);
 }
 list.addEventListener('click', event => { if (event.target.closest('[data-edit-remove]')) { event.target.closest('[data-edit-row]').remove(); update(); } });
 form.addEventListener('input', update);
 form.querySelector('[data-edit-add]').addEventListener('click', () => {
  const offer = form.querySelector('[data-edit-offer]').selectedOptions[0];
  if (!offer) { notify('Нет товаров с подтверждённой ценой.'); return; }
  const grind = offer.dataset.category === 'beans' ? form.querySelector('[data-edit-grind]').value : 'beans';
  const existing = [...list.children].find(row => row.dataset.productId === offer.value && row.dataset.weight === offer.dataset.weight && row.dataset.grind === grind);
  if (existing) { notify('Такая позиция уже есть. Измените её количество.'); return; }
  const row = document.createElement('div'); row.className = 'customer-orders__item'; row.dataset.editRow = '';
  Object.assign(row.dataset, {productId: offer.value, weight: offer.dataset.weight, price: offer.dataset.price, grind});
  const name = document.createElement('span'); name.textContent = offer.textContent + (offer.dataset.category === 'beans' ? ' · ' + ({beans: 'В зёрнах', espresso: 'Для эспрессо', filter: 'Для фильтра', moka: 'Для гейзерной кофеварки'})[grind] : '');
  const label = document.createElement('label'); label.htmlFor = 'added-order-qty-' + counter++; label.textContent = 'Количество';
  const quantity = document.createElement('input'); quantity.id = label.htmlFor; quantity.type = 'number'; quantity.min = '1'; quantity.max = '99'; quantity.value = '1'; quantity.required = true; quantity.className = 'admin-field__input'; quantity.dataset.editQuantity = '';
  const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Убрать'; remove.className = 'admin-button admin-button--quiet'; remove.dataset.editRemove = '';
  row.append(name, label, quantity, remove); list.append(row); update(); quantity.focus();
 });
 update();
}

return {initCustomerOrderAdmin};
})();

const __module4 = (() => {
const { notify } = __module0;

function initAdminForms() {
 const forms = document.querySelectorAll('[data-admin-form]');
 if (!forms.length) return;
 const error = document.querySelector('[aria-invalid="true"], [data-form-error]');
 if (error) error.focus();
 const flash = document.querySelector('[data-flash]');
 if (flash) notify(flash.textContent);
 document.querySelectorAll('[data-toggle-password]').forEach(button => {
  button.addEventListener('click', () => {
   const input = document.getElementById(button.dataset.togglePassword);
   const show = input.type === 'password';
   input.type = show ? 'text' : 'password';
   button.textContent = show ? 'Скрыть пароль' : 'Показать пароль';
   button.setAttribute('aria-pressed', String(show));
  });
 });
 let dirty = false;
 let pendingLink;
 let opener;
 const dialog = document.querySelector('[data-unsaved-dialog]');
 forms.forEach(form => {
  if (form.hasAttribute('data-track-dirty')) form.addEventListener('input', () => { dirty = true; });
  form.addEventListener('submit', event => {
   if (form.getAttribute('aria-busy') === 'true') { event.preventDefault(); return; }
   dirty = false;
   form.setAttribute('aria-busy', 'true');
   form.querySelectorAll('[type="submit"]').forEach(button => { button.disabled = true; });
  });
  form.querySelectorAll('textarea').forEach(area => {
   area.rows = Math.max(5, area.value.split('\n').length + 1);
   area.addEventListener('input', () => { area.rows = Math.min(35, Math.max(5, area.value.split('\n').length + 1)); });
  });
 });
 window.addEventListener('pageshow', () => forms.forEach(form => {
  form.removeAttribute('aria-busy'); form.querySelectorAll('[type="submit"]').forEach(button => { button.disabled = false; });
 }));
 window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
 document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!dirty || !link || link.target === '_blank' || link.hash === '#admin-main' || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  pendingLink = link.href;
  opener = link;
  dialog.showModal();
  dialog.querySelector('[data-stay]').focus();
 });
 dialog.querySelector('[data-stay]').addEventListener('click', () => dialog.close());
 dialog.querySelector('[data-leave]').addEventListener('click', () => { dirty = false; window.location.assign(pendingLink); });
 dialog.addEventListener('close', () => { if (opener) opener.focus(); });
}

return {initAdminForms};
})();

const __module5 = (() => {
function initAdminCatalog() {
 const category = document.querySelector('[data-product-category]');
 if (!category) return;
 const update = () => {
  document.querySelectorAll('[data-category-field]').forEach(field => { field.hidden = field.dataset.categoryField !== category.value; });
  document.querySelectorAll('[data-package-enabled]').forEach(toggle => {
   const price = toggle.closest('[data-package-row]').querySelector('[data-package-price]');
   price.disabled = !toggle.checked || category.value !== 'beans';
  });
 };
 category.addEventListener('change', update);
 document.querySelectorAll('[data-package-enabled]').forEach(toggle => toggle.addEventListener('change', update));
 update();
}

return {initAdminCatalog};
})();

const __module6 = (() => {
const { notify } = __module0;

function initAdminOrder() {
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

return {initAdminOrder};
})();

const __module7 = (() => {
const { initOrderBoard } = __module1;

const { initOrderSmtp } = __module2;

const { initCustomerOrderAdmin } = __module3;

const { initNotify } = __module0;

const { initAdminForms } = __module4;

const { initAdminCatalog } = __module5;

const { initAdminOrder } = __module6;

document.addEventListener('DOMContentLoaded', () => {
 initNotify();
 initAdminForms();
 initAdminCatalog();
 initAdminOrder();
 initCustomerOrderAdmin();
 initOrderSmtp();
 initOrderBoard();
});

return {};
})();
