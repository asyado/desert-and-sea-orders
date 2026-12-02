import { initOrderBoard } from './modules/order-board.js';
import { initOrderSmtp } from './modules/order-smtp.js';
import { initCustomerOrderAdmin } from './modules/customer-order-admin.js';
import { initNotify } from './modules/notify.js';
import { initAdminForms } from './modules/admin-forms.js';
import { initAdminCatalog } from './modules/admin-catalog.js';
import { initAdminOrder } from './modules/admin-order.js';
document.addEventListener('DOMContentLoaded', () => {
 initNotify();
 initAdminForms();
 initAdminCatalog();
 initAdminOrder();
 initCustomerOrderAdmin();
 initOrderSmtp();
 initOrderBoard();
});
