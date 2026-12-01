import { initNotify } from './modules/notify.js';
import { initAdminForms } from './modules/admin-forms.js';
import { initAdminCatalog } from './modules/admin-catalog.js';
document.addEventListener('DOMContentLoaded', () => {
 initNotify();
 initAdminForms();
 initAdminCatalog();
});
