<article class="bean-card product-card" data-product-card="<?= (int)$product['id'] ?>">
<div class="bean-card__visual"><?php renderImage($product['image'], 'bean-card__image', '(max-width: 46rem) calc(100vw - 2rem), 420px'); ?></div>
<div class="bean-card__content"><p class="eyebrow"><?= e($product['subtitle']) ?></p><h3><?= e($product['name']) ?></h3><p><?= e($product['description']) ?></p>
<p class="product-card__price"><span data-product-price><?= e(formatMoney((int)$product['price'])) ?></span> <span class="product-card__unit" data-product-unit><?= e($product['unit']) ?></span></p>
<?php if ($product['demo_price']): ?><p class="product-card__note">Демонстрационная цена</p><?php endif ?>
<?php if ($product['illustrative']): ?><p class="product-card__note">Изображение иллюстративное</p><?php endif ?>
<?php if ($product['category'] === 'beans'): ?>
<label class="product-card__label" for="package-<?= (int)$product['id'] ?>">Размер пакета</label>
<select class="shop-input" id="package-<?= (int)$product['id'] ?>" data-package>
<?php foreach ($product['offers'] as $offer): ?><option value="<?= (int)$offer['weight'] ?>" data-price="<?= (int)$offer['price'] ?>"><?= e($offer['label']) ?> — <?= e(formatMoney($offer['price'])) ?></option><?php endforeach ?>
</select>
<label class="product-card__label" for="grind-<?= (int)$product['id'] ?>">Зёрна или помол</label><select class="shop-input" id="grind-<?= (int)$product['id'] ?>" data-grind>
<option value="beans">В зёрнах</option><option value="espresso">Для эспрессо</option><option value="filter">Для фильтра</option><option value="moka">Для гейзерной кофеварки</option></select><?php endif ?>
<button class="shop-button" type="button" data-add-product="<?= (int)$product['id'] ?>" <?= $product['available'] ? '' : 'disabled' ?>><?= $product['available'] ? 'В корзину' : 'Нет в наличии' ?></button>
</div></article>