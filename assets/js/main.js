import { initLandingMotion } from './modules/landing-motion.js';
import { initNotify } from './modules/notify.js';
import { initCart } from './modules/cart.js';
import { initCustomizer } from './modules/customizer.js';
document.addEventListener('DOMContentLoaded', () => {
 initLandingMotion();
 initNotify();
 initCart();
 initCustomizer();
});
