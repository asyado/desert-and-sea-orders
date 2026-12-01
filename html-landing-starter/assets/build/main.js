const __module0 = (() => {
function initSite() {
    const year = document.querySelector('[data-year]');
    if (!year) return;
    year.textContent = String(new Date().getFullYear());
}

return {initSite};
})();

const __module1 = (() => {
const { initSite } = __module0;

document.addEventListener('DOMContentLoaded', () => {
    initSite();
});

return {};
})();
