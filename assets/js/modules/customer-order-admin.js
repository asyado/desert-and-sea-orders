import { notify } from './notify.js';
export function initCustomerOrderAdmin() {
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
