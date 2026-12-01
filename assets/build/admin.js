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

const __module2 = (() => {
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

const __module3 = (() => {
const { initNotify } = __module0;

const { initAdminForms } = __module1;

const { initAdminCatalog } = __module2;

document.addEventListener('DOMContentLoaded', () => {
 initNotify();
 initAdminForms();
 initAdminCatalog();
});

return {};
})();
