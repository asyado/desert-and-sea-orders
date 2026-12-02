export function initOrderSmtp() {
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
