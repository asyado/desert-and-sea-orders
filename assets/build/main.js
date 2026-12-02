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

function initCheckout() {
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

return {initCheckout};
})();

const __module2 = (() => {
function initLandingMotion() {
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

return {initLandingMotion};
})();

const __module3 = (() => {
const { notify } = __module0;

function initCart() {
 const dialog = document.querySelector('[data-cart]');
 if (!dialog) return;
 const launcher = document.querySelector('[data-cart-launcher] [data-cart-open]');
 const header = document.querySelector('[data-cart-header]');
 let headerVisible = true;
 function updateFloatingCart() { if (launcher) launcher.classList.toggle('is-floating', !headerVisible && items.length > 0); }
 if (header && launcher) new IntersectionObserver(entries => { headerVisible = entries[0].isIntersecting; updateFloatingCart(); }).observe(header);
 const itemsElement = dialog.querySelector('[data-cart-items]');
 const totalElement = dialog.querySelector('[data-cart-total]');
 const status = dialog.querySelector('[data-cart-status]');
 const refreshButton = dialog.querySelector('[data-cart-refresh]');
 const key = 'desert-sea-cart-v1:' + new URL(dialog.dataset.catalogUrl, location.href).pathname;
 const grinds = {beans: 'В зёрнах', espresso: 'Для эспрессо', filter: 'Для фильтра', moka: 'Для гейзерной кофеварки'};
 const getOffer = (product, weight) => product?.offers?.find(offer => offer.weight === weight);
 const money = value => new Intl.NumberFormat('ru-RU', {style: 'currency', currency: 'ILS', minimumFractionDigits: value % 100 ? 2 : 0, maximumFractionDigits: 2}).format(value / 100);
 let items = [];
 let catalog = new Map();
 let loaded = false;
 let loading = false;
 let storageIssue = false;
 let refreshPromise;
 function read(raw) {
  if (!raw) return [];
  const value = JSON.parse(raw);
  if (!Array.isArray(value) || value.length > 100 || value.some(item => !Number.isSafeInteger(item.id) || item.id < 1 ||
   !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99 || !Object.hasOwn(grinds, item.grind) || (item.weight !== undefined && ![0,250,500,1000].includes(item.weight)))) throw new Error('Invalid cart');
  const unique = new Map();
  for (const item of value) {
   const id = item.id + ':' + (item.weight ?? 250) + ':' + item.grind;
   const previous = unique.get(id);
   unique.set(id, {id: item.id, weight: item.weight ?? 250, grind: item.grind, quantity: Math.min(99, item.quantity + (previous?.quantity || 0))});
  }
  return [...unique.values()];
 }
 try { items = read(localStorage.getItem(key)); }
 catch (error) { storageIssue = true; notify('Не удалось загрузить сохранённую корзину. Новая корзина доступна до закрытия страницы.'); }
 function save() {
  try { localStorage.setItem(key, JSON.stringify(items)); }
  catch (error) { storageIssue = true; notify('Не удалось сохранить корзину. Она доступна до закрытия страницы.'); }
 }
 function updateStatus(message = '') {
  status.textContent = message + (storageIssue ? ' Корзину не удалось сохранить в браузере. Она доступна до закрытия страницы.' : '');
 }
 function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
 }
 function action(text, title, callback, disabled, focusKey) {
  const button = element('button', 'shop-button shop-button--quiet', text);
  button.type = 'button'; button.setAttribute('aria-label', title); button.disabled = disabled;
  button.dataset.cartAction = focusKey;
  button.addEventListener('click', () => {
   callback(); save(); render();
   const next = dialog.querySelector('[data-cart-action="' + focusKey + '"]');
   if (next && !next.disabled) next.focus(); else dialog.querySelector('[data-cart-close]').focus();
  });
  return button;
 }
 function render() {
  updateFloatingCart();
  dialog.querySelector('[data-cart-clear]').disabled = items.length === 0;
  itemsElement.replaceChildren();
  let total = 0;
  let hasDemo = false;
  for (const item of items) {
   const product = catalog.get(item.id);
   const offer = getOffer(product, item.weight);
   const row = element('article', 'cart__row');
   const info = element('div', 'cart__info');
   info.append(element('h3', 'cart__name', product?.name || 'Товар #' + item.id));
   if (product) {
    info.append(element('p', 'cart__detail', [offer?.label || product.unit, product.category === 'beans' ? grinds[item.grind] : ''].filter(Boolean).join(' · ')));
    if (product.demo) { info.append(element('p', 'cart__detail', 'Демонстрационная цена')); hasDemo = true; }
   }
   const controls = element('div', 'cart__controls');
   const identity = item.id + '-' + item.weight + '-' + item.grind;
   controls.append(action('−', 'Уменьшить количество: ' + (product?.name || item.id), () => { item.quantity--; }, item.quantity <= 1, identity + '-minus'));
   controls.append(element('span', '', String(item.quantity)));
   controls.append(action('+', 'Увеличить количество: ' + (product?.name || item.id), () => { item.quantity++; }, item.quantity >= 99, identity + '-plus'));
   controls.append(action('Убрать', 'Убрать: ' + (product?.name || item.id), () => { items = items.filter(other => other !== item); }, false, identity + '-remove'));
   info.append(controls); row.append(info);
   row.append(element('p', 'cart__sum', offer ? money(offer.price * item.quantity) : 'Цена не проверена'));
   itemsElement.append(row);
   if (offer) total += offer.price * item.quantity;
  }
  if (!items.length) itemsElement.append(element('p', 'cart__note', 'Корзина пока пуста. Добавьте зёрна или товары для дома.'));
  dialog.dispatchEvent(new CustomEvent('cart:updated', {detail: {items: items.map(item => ({...item, expected_price: getOffer(catalog.get(item.id), item.weight)?.price || 0})), subtotal: total, demo: hasDemo, ready: loaded && !loading}}));

  totalElement.textContent = loaded ? (hasDemo ? 'Предварительный итог: ' : 'Итого: ') + money(total) : 'Проверяем цены…';
 document.querySelectorAll('[data-cart-open]').forEach(button => button.setAttribute('aria-label', 'Открыть корзину, товаров: ' + items.reduce((sum, item) => sum + item.quantity, 0)));
  document.querySelectorAll('[data-cart-count]').forEach(count => { count.textContent = String(items.reduce((sum, item) => sum + item.quantity, 0)); });
 }
 async function refresh() {
  if (loading) return refreshPromise;
  loading = true; render(); refreshButton.disabled = true; dialog.setAttribute('aria-busy', 'true'); updateStatus('Проверяем актуальные цены…');
  refreshPromise = (async () => {
   try {
    const response = await fetch(dialog.dataset.catalogUrl, {cache: 'no-store', headers: {Accept: 'application/json'}});
    if (!response.ok) throw new Error('Catalog unavailable');
    const result = await response.json();
    if (!result.success || !Array.isArray(result.data)) throw new Error('Invalid catalog');
    catalog = new Map(result.data.map(product => [product.id, product]));
    loaded = true;
    const oldLength = items.length;
    items = items.map(item => ({...item, weight: catalog.get(item.id)?.category === 'homeware' ? 0 : item.weight})).filter(item => {
     const product = catalog.get(item.id);
     return product?.available && getOffer(product, item.weight) && (product.category === 'beans' || item.grind === 'beans');
    });
    items = read(JSON.stringify(items));
    save();
    if (oldLength !== items.length) { notify('Недоступные товары убраны из корзины.'); }
    document.querySelectorAll('[data-add-product]').forEach(button => {
     const product = catalog.get(Number(button.dataset.addProduct));
     button.disabled = !product?.available; button.textContent = product?.available ? 'В корзину' : 'Нет в наличии';
     const card = button.closest('[data-product-card]');
     const select = card.querySelector('[data-package]');
     if (select && product) {
      const previous = select.value;
      select.replaceChildren(...product.offers.map(offer => {
       const option = new Option(offer.label + ' — ' + money(offer.price), String(offer.weight));
       option.dataset.price = String(offer.price); return option;
      }));
      if ([...select.options].some(option => option.value === previous)) select.value = previous;
     }
    });
    updateStatus(oldLength !== items.length ? 'Цены обновлены. Недоступные товары убраны.' : 'Цены актуальны на момент проверки.');
   } catch (error) {
    loaded = false;
    updateStatus('Не удалось обновить цены. Проверьте соединение и нажмите «Обновить цены».');
    notify('Не удалось проверить каталог. Корзина сохранена.');
   } finally {
    loading = false; refreshButton.disabled = false; dialog.removeAttribute('aria-busy'); render();
   }
  })();
  return refreshPromise;
 }
 dialog.addEventListener('cart:read', render);
 dialog.addEventListener('cart:refresh', refresh);
 dialog.addEventListener('cart:ordered', event => {
  for (const ordered of event.detail) {
   const existing = items.find(item => item.id === ordered.id && item.weight === ordered.weight && item.grind === ordered.grind);
   if (existing) existing.quantity -= ordered.quantity;
  }
  items = items.filter(item => item.quantity > 0); save(); render();
 });
 document.querySelectorAll('[data-cart-open]').forEach(button => button.addEventListener('click', () => { dialog.showModal(); refresh(); }));
 dialog.querySelector('[data-cart-close]').addEventListener('click', () => dialog.close());
 dialog.querySelector('[data-cart-clear]').addEventListener('click', () => {
  items = []; save(); render();
  dialog.querySelector('[data-cart-close]').focus();
  notify('Корзина очищена.');
 });
 refreshButton.addEventListener('click', refresh);
 document.querySelectorAll('[data-add-product]').forEach(button => button.addEventListener('click', async () => {
  if (!loaded) await refresh();
  const product = catalog.get(Number(button.dataset.addProduct));
  if (!loaded || !product?.available) { notify('Товар пока недоступен. Попробуйте обновить страницу.'); return; }
  const grind = button.closest('[data-product-card]').querySelector('[data-grind]')?.value || 'beans';
  const weight = Number(button.closest('[data-product-card]').querySelector('[data-package]')?.value || 0);
  if (!getOffer(product, weight)) { notify('Эта фасовка больше недоступна. Обновите цены в корзине.'); return; }
  const existing = items.find(item => item.id === product.id && item.weight === weight && item.grind === grind);
  if (existing && existing.quantity >= 99) { notify('Максимум 99 единиц одной позиции.'); return; }
  if (existing) existing.quantity++; else items.push({id: product.id, quantity: 1, grind, weight});
  save(); render(); notify(product.name + ' — добавлено в корзину.');
 }));
 window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return;
  try { items = read(event.newValue); render(); refresh(); }
  catch (error) { updateStatus('Не удалось прочитать корзину из другой вкладки. Текущая корзина сохранена.'); }
 });
 document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
 render(); refresh();
}

return {initCart};
})();

const __module4 = (() => {
function initProductCarousel() {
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

return {initProductCarousel};
})();

const __module5 = (() => {
function initProductGallery() {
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

return {initProductGallery};
})();

const __module6 = (() => {
function initVisualEditor() {
 const root=document.querySelector('[data-visual-editor]');
 if(!root)return;
 const state=JSON.parse(root.querySelector('[data-visual-state]').value);
 const fields=Array.from(document.querySelectorAll('[data-visual-key]'));
 const original=new Map(fields.map(el=>[el.dataset.visualKey,el.innerText]));
 const save=root.querySelector('[data-visual-save]'), reset=root.querySelector('[data-visual-reset]'), status=root.querySelector('[data-visual-status]'), preview=root.querySelector('[data-visual-preview]'), dialog=root.querySelector('dialog');
 let busy=false, leaving=false, exit=false;
 const values=()=>Object.fromEntries(fields.filter(el=>el.innerText!==original.get(el.dataset.visualKey)).map(el=>[el.dataset.visualKey,el.innerText]));
 const dirty=()=>Object.keys(values()).length>0;
 const update=()=>{save.disabled=reset.disabled=busy||!dirty();status.textContent=dirty()?'Есть несохранённые изменения':'Изменений нет';};
 document.body.classList.add('is-visual-editing');
 fields.forEach(el=>{
  el.contentEditable='true';
  el.setAttribute('aria-label','Редактировать текст: '+el.innerText.slice(0,60));
  el.addEventListener('input',update);
  el.addEventListener('paste',event=>{
   event.preventDefault();const text=event.clipboardData.getData('text/plain');
   const selection=getSelection();if(!selection.rangeCount)return;
   const range=selection.getRangeAt(0);range.deleteContents();const node=document.createTextNode(text);range.insertNode(node);range.setStartAfter(node);range.collapse(true);selection.removeAllRanges();selection.addRange(range);update();
  });
  el.addEventListener('drop',event=>event.preventDefault());
 });
 document.addEventListener('click',event=>{
  if(root.contains(event.target))return;
  if(event.target.closest('[data-visual-key]')&&!preview.classList.contains('is-active')){event.preventDefault();event.stopImmediatePropagation();return;}
  if(event.target.closest('a,button,input,select')){event.preventDefault();event.stopImmediatePropagation();}
 },true);
 preview.addEventListener('click',()=>{
  const active=preview.classList.toggle('is-active');preview.setAttribute('aria-pressed',String(active));
  document.body.classList.toggle('is-visual-editing',!active);
  fields.forEach(el=>{el.contentEditable=String(!active&&!busy);el.tabIndex=active?-1:0;});
 });
 const restore=()=>{fields.forEach(el=>el.textContent=original.get(el.dataset.visualKey));update();};
 reset.addEventListener('click',()=>{exit=false;dialog.showModal();});
 root.querySelector('[data-visual-exit]').addEventListener('click',event=>{if(dirty()){event.preventDefault();exit=true;dialog.showModal();}});
 root.querySelector('[data-visual-stay]').addEventListener('click',()=>dialog.close());
 root.querySelector('[data-visual-discard]').addEventListener('click',()=>{restore();dialog.close();if(exit){leaving=true;location.assign(root.querySelector('[data-visual-exit]').href);}});
 window.addEventListener('beforeunload',event=>{if(!leaving&&(dirty()||busy)){event.preventDefault();event.returnValue='';}});
 save.addEventListener('click',async()=>{
  if(busy||!dirty())return;
  const changes=values();busy=true;update();status.textContent='Сохраняем…';root.setAttribute('aria-busy','true');
  fields.forEach(el=>el.contentEditable='false');preview.disabled=true;
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetch(state.url,{method:'POST',signal:controller.signal,body:new URLSearchParams({csrf:state.csrf,changes:JSON.stringify(changes),revisions:JSON.stringify(state.revisions)})});
   if(!response.headers.get('content-type')?.includes('application/json'))throw new Error('Сервер недоступен. Текст сохранён на экране; повторите попытку.');
   const result=await response.json();if(!response.ok||!result.success)throw new Error(result.errors?.editor||result.errors?.order||'Сохранение не выполнено.');
   state.revisions=result.data.revisions;fields.forEach(el=>original.set(el.dataset.visualKey,el.innerText));status.textContent='Изменения сохранены';
  }catch(error){status.textContent=error.name==='AbortError'?'Ответ не получен. Правки остались на экране; проверьте сайт перед повторным сохранением.':error.message;}
  finally{clearTimeout(timer);busy=false;root.removeAttribute('aria-busy');save.disabled=reset.disabled=!dirty();preview.disabled=false;fields.forEach(el=>el.contentEditable=String(!preview.classList.contains('is-active')));}
 });
}

return {initVisualEditor};
})();

const __module7 = (() => {
const { initCheckout } = __module1;

const { initLandingMotion } = __module2;

const { initNotify } = __module0;

const { initCart } = __module3;

const { initProductCarousel } = __module4;

const { initProductGallery } = __module5;

const { initVisualEditor } = __module6;

document.addEventListener('DOMContentLoaded', () => {
 initVisualEditor();
 initLandingMotion();
 initNotify();
 initCart();
 initCheckout();
 initProductCarousel();
 initProductGallery();
});

return {};
})();
