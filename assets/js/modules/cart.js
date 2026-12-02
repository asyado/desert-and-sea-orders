import { notify } from './notify.js';
export function initCart() {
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
