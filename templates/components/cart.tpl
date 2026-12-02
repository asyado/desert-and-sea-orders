<dialog class="cart" data-cart aria-labelledby="cart-title" data-catalog-url="<?= e(siteUrl('catalog.json')) ?>">
<header class="cart__header"><div><p class="cart__eyebrow">DESERT &amp; SEA</p><h2 class="cart__title" id="cart-title">Ваша корзина</h2></div><button class="shop-button shop-button--quiet cart__close" type="button" data-cart-close>Закрыть</button></header>
<div class="cart__step" data-cart-step>
<p class="cart__note">Проверьте состав. Наличие и время получения согласуем по телефону.</p>
<div class="cart__toolbar"><p class="cart__status" data-cart-status role="status"></p><div class="cart__tools"><button class="shop-button shop-button--quiet cart__tool" type="button" data-cart-refresh>Обновить цены</button><button class="shop-button shop-button--quiet cart__tool" type="button" data-cart-clear disabled>Очистить</button></div></div>
<div class="cart__items" data-cart-items></div>
<footer class="cart__footer"><p class="cart__total" data-cart-total></p><p class="cart__terms" data-checkout-terms>Доставка по Эйлату и бесплатный самовывоз. Оплата при получении.</p><button class="shop-button cart__checkout" type="button" data-checkout-open disabled><span>Оформить заказ</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button></footer></div>
<?php require ROOT.'/templates/components/checkout.tpl'; ?>
</dialog>
