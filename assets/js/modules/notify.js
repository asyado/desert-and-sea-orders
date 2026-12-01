let region;
let timeout;
export function initNotify() {
 region = document.querySelector('[data-notify]');
 if (!region) return;
}
export function notify(message) {
 if (!region) return;
 clearTimeout(timeout);
 region.textContent = message;
 timeout = setTimeout(() => { region.textContent = ''; }, 6500);
}
