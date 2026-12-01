export function initSite() {
    const year = document.querySelector('[data-year]');
    if (!year) return;
    year.textContent = String(new Date().getFullYear());
}
