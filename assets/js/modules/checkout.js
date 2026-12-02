import { notify } from './notify.js';
export function initCheckout() {
 const root = document.querySelector('[data-checkout]');
 if (!root) return;
 const dialog = root.closest('dialog');
 const cartStep = dialog.querySelector('[data-cart-step]');
 const form = root.querySelector('[data-checkout-form]');
 const opener = dialog.querySelector('[data-checkout-open]');
 const submit = form.querySelector('[data-checkout-submit]');
 const globalError = form.querySelector('[data-checkout-global]');
 const success = dialog.querySelector('[data-checkout-success]');
 const money = value => (value / 100).toLocaleString('ru-RU', {style: 'currency', currency: 'ILS'});
 const keyName = 'desert-sea-attempt:' + new URL(root.dataset.ordersUrl, location.href).pathname;
 let config; let snapshot; let busy = false; let pendingPayload; let pendingCsrf;
 let attempt;
 try { attempt = sessionStorage.getItem(keyName); } catch (error) { notify('Не закрывайте страницу до отправки заказа: браузер не может сохранить данные для повторной отправки.'); }
 function newAttempt() {
  attempt = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(24))].map(value => value.toString(16).padStart(2, '0')).join('');
  try { sessionStorage.setItem(keyName, attempt); } catch (error) { /* Only the opaque attempt key is optional in storage. */ }
 }
 if (!attempt) newAttempt();
 function showError(message) { globalError.textContent = message; globalError.focus(); }
 function update() {
  const delivery = form.elements.fulfillment.value === 'delivery';
  form.querySelector('[data-checkout-delivery]').hidden = !delivery;
  form.querySelector('[data-checkout-address]').hidden = delivery;
  form.querySelector('[data-checkout-delivery]').disabled = !delivery;
  if (config && snapshot) {
   const fee = delivery && snapshot.subtotal < config.threshold ? config.rate : 0;
   form.querySelector('[data-checkout-total]').textContent = 'Товары ' + money(snapshot.subtotal) + ' + доставка ' + money(fee) + ' = ' + money(snapshot.subtotal + fee);
   form.querySelector('[data-checkout-free]').textContent = delivery ? (snapshot.subtotal < config.threshold ? 'До бесплатной доставки осталось ' + money(config.threshold - snapshot.subtotal) : 'Бесплатная доставка') : 'Самовывоз бесплатно';
   dialog.querySelector('[data-checkout-terms]').textContent = 'Доставка по Эйлату ' + money(config.rate) + ', бесплатно от ' + money(config.threshold) + '. Самовывоз бесплатно. Оплата при получении.' + (snapshot.demo ? (config.allow_demo_products === true ? ' Локальный тест: оформление с демонстрационными ценами разрешено.' : ' Уберите товары с демонстрационной ценой перед оформлением.') : '');
  }
  const unavailable = !config || !snapshot?.ready || !snapshot.items.length || (snapshot.demo && config.allow_demo_products !== true);
  opener.disabled = busy || (!pendingPayload && unavailable);
  submit.disabled = busy || (!pendingPayload && unavailable);
  form.querySelectorAll('input,textarea,select').forEach(field => { field.disabled = busy || Boolean(pendingPayload); });
  form.querySelector('[data-checkout-back]').disabled = busy || Boolean(pendingPayload);
 }
 async function loadConfig() {
  try {
   const response = await fetch(root.dataset.ordersUrl, {cache: 'no-store'});
   if (!response.ok) throw new Error('Оформление пока недоступно. Позвоните в кофейню.');
   const result = await response.json();
   if (!result.success || result.data.enabled === false) throw new Error('Не удалось загрузить условия оформления.');
   config = result.data;
   form.querySelector('[data-checkout-address]').textContent = 'Самовывоз: ' + config.address;
   form.querySelector('[data-checkout-hours]').textContent = config.hours.map(day => day.name + ': ' + (day.closed ? 'закрыто' : day.opens + '–' + day.closes)).join('; ');
   const now = new Date(); const local = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit'}).format(now);
   const exceptions = config.exceptions.filter(day => day.date <= local && (day.end_date || day.date) >= local);
   form.querySelector('[data-checkout-opening]').textContent = config.receiving_message + ' ' + exceptions.map(day => day.name + ': ' + (day.closed ? 'кофейня закрыта' : day.opens + '–' + day.closes)).join('; ');
  } catch (error) { config = null; dialog.querySelector('[data-checkout-terms]').textContent = error.message; }
  update();
 }
 dialog.addEventListener('cart:updated', event => { snapshot = event.detail; update(); });

 opener.addEventListener('click', async () => {
  await loadConfig(); dialog.dispatchEvent(new Event('cart:read'));
  if (opener.disabled) { notify(snapshot?.demo ? 'Удалите товары с демонстрационной ценой перед оформлением.' : 'Проверьте каталог перед оформлением.'); return; }
  cartStep.hidden = true; root.hidden = false; success.hidden = true; root.querySelector('[data-checkout-title]').focus(); update();
 });
 form.querySelector('[data-checkout-back]').addEventListener('click', () => { root.hidden = true; cartStep.hidden = false; opener.focus(); });
 dialog.querySelector('[data-checkout-close]').addEventListener('click', () => { dialog.close(); });
 dialog.addEventListener('close', () => { if (!busy) { root.hidden = true; success.hidden = true; cartStep.hidden = false; } });
 form.addEventListener('input', () => {
  if (pendingPayload) { showError('Пока не удалось подтвердить получение заказа. Повторите отправку кнопкой «Отправить заказ».'); }
  update();
 });
 form.addEventListener('submit', async event => {
  event.preventDefault(); if (busy || (!pendingPayload && (!snapshot?.ready || !config))) return;
  globalError.textContent = ''; form.querySelectorAll('[data-checkout-error]').forEach(node => { node.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach(node => node.removeAttribute('aria-invalid'));
  if (!pendingPayload && !form.checkValidity()) {
   const invalid = form.querySelector('input:invalid,textarea:invalid,select:invalid'); const details = invalid?.closest('details'); if (details) details.open = true;
   form.reportValidity(); return;
  }
  if (!pendingPayload) {
   const values = Object.fromEntries(new FormData(form));
   const fee = values.fulfillment === 'delivery' && snapshot.subtotal < config.threshold ? config.rate : 0;
   pendingCsrf = config.csrf;
   pendingPayload = {...values, request_key: attempt, items: snapshot.items, expected_delivery: fee, expected_total: snapshot.subtotal + fee};
  }
  busy = true; form.setAttribute('aria-busy', 'true'); update();
  try {
   const response = await fetch(root.dataset.ordersUrl, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...pendingPayload, csrf: config?.csrf || pendingCsrf})});
   if (!response.ok) {
    const result = await response.json();
    for (const [key, message] of Object.entries(result.errors || {})) {
     const field = form.elements.namedItem(key); const error = form.querySelector('[data-checkout-error="' + key + '"]');
     if (field && error) { error.textContent = message; field.setAttribute('aria-invalid', 'true'); }
    }
    if ([409, 422].includes(response.status) && !result.errors?._attempt) { pendingPayload = undefined; newAttempt(); }
    if (response.status === 403) await loadConfig();
    if (response.status === 409) { dialog.dispatchEvent(new Event('cart:refresh')); await loadConfig(); }
    showError(Object.values(result.errors || {}).join(' ') || 'Не удалось подтвердить получение заказа. Повторите отправку.');
    const invalid = form.querySelector('[aria-invalid="true"]'); if (invalid) { const details = invalid.closest('details'); if (details) details.open = true; invalid.focus(); }
    return;
   }
   const result = await response.json();
   if (!result.success || !result.data.number) throw new Error('Не удалось подтвердить получение заказа.');
   dialog.dispatchEvent(new CustomEvent('cart:ordered', {detail: pendingPayload.items}));
   root.hidden = true; cartStep.hidden = true; success.hidden = false;
   const title = success.querySelector('[data-checkout-success-title]'); title.textContent = 'Заказ №' + result.data.number + ' получен'; title.focus();
   form.reset(); pendingPayload = undefined; newAttempt();
  } catch (error) { showError('Связь прервалась. Корзина сохранена. Повторите отправку с этой страницы: повтор не создаст новый заказ.'); }
  finally { busy = false; form.removeAttribute('aria-busy'); update(); }
 });
 loadConfig(); dialog.dispatchEvent(new Event('cart:read'));
}
