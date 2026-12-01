export function initAdminCatalog() {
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
