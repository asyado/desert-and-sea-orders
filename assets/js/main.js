import { initCheckout } from './modules/checkout.js';
import { initLandingMotion } from './modules/landing-motion.js';
import { initNotify } from './modules/notify.js';
import { initCart } from './modules/cart.js';
import { initCustomizer } from './modules/customizer.js';
import { initProductCarousel } from './modules/product-carousel.js';
import { initProductGallery } from './modules/product-gallery.js';

import { initVisualEditor } from './modules/visual-editor.js';
document.addEventListener('DOMContentLoaded', () => {
 initVisualEditor();
 initLandingMotion();
 initNotify();
 initCart();
 initCheckout();
 initProductCarousel();
 initProductGallery();
 initCustomizer();
});
