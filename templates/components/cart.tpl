<dialog class="cart" data-cart aria-labelledby="cart-title" data-catalog-url="<?= e(siteUrl('catalog.json')) ?>">
<div class="cart__header"><h2 class="cart__title" id="cart-title">Ваша корзина</h2><button class="shop-button shop-button--quiet" type="button" data-cart-close>Закрыть</button></div>
<p class="cart__note">Корзина сохраняется в этом браузере. Оформление самовывоза пока недоступно, товары не резервируются.</p>
<p class="cart__status" data-cart-status role="status"></p><button class="shop-button shop-button--quiet" type="button" data-cart-refresh>Обновить цены</button>
<div class="cart__items" data-cart-items></div><p class="cart__total" data-cart-total></p>
</dialog>