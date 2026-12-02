<article class="bean-card product-card <?= $product['category'] === 'beans' ? 'product-card--beans' : '' ?>" data-product-card="<?= (int)$product['id'] ?>">
<div class="bean-card__visual"><?php if ($product['category'] === 'homeware'): ?><button class="product-gallery__open" type="button" data-product-gallery="<?= (int)$product['id'] ?>" aria-haspopup="dialog" aria-label="<?= e('Посмотреть фото: ' . $product['name']) ?>"><?php renderImage($product['image'], 'bean-card__image', $imageSizes ?? '420px'); ?></button><template data-gallery-source="<?= (int)$product['id'] ?>" data-gallery-title="<?= e($product['name']) ?>"><?php foreach ($product['gallery_images'] as $photo): ?><figure class="product-gallery__frame"><?php renderImage($photo, 'product-gallery__image', '(max-width: 46rem) 100vw, 800px', false); ?></figure><?php endforeach ?></template><?php else: ?><?php renderImage($product['image'], 'bean-card__image', $imageSizes ?? '(max-width: 46rem) calc(100vw - 2rem), 420px'); ?><?php endif ?></div>
<div class="bean-card__content"><?php if ($product['subtitle'] !== '' && $product['subtitle'] !== 'Демонстрационная карточка'): ?><p class="eyebrow"><?= e($product['subtitle']) ?></p><?php endif ?><h3><?= e($product['name']) ?></h3><p><?= e($product['description']) ?></p>
<?php if ($product['category'] === 'beans'): ?>
<div class="product-card__options">
<label class="product-card__label product-card__label--hidden" for="package-<?= (int)$product['id'] ?>">Размер пакета и цена</label>
<select class="shop-input shop-input--compact" id="package-<?= (int)$product['id'] ?>" data-package>
<?php foreach ($product['offers'] as $offer): ?><option value="<?= (int)$offer['weight'] ?>" data-price="<?= (int)$offer['price'] ?>"><?= e($offer['label']) ?> — <?= e(formatMoney($offer['price'])) ?></option><?php endforeach ?>
</select>
<label class="product-card__label product-card__label--hidden" for="grind-<?= (int)$product['id'] ?>">Зёрна или помол</label>
<select class="shop-input shop-input--compact" id="grind-<?= (int)$product['id'] ?>" data-grind>
<option value="beans">В зёрнах</option><option value="espresso">Для эспрессо</option><option value="filter">Для фильтра</option><option value="moka">Для гейзера</option>
</select></div>
<?php else: ?>
<p class="product-card__price"><span data-product-price><?= e(formatMoney((int)$product['price'])) ?></span> <span class="product-card__unit" data-product-unit><?= e($product['unit']) ?></span></p>
<?php endif ?>
<button class="shop-button" type="button" data-add-product="<?= (int)$product['id'] ?>" <?= $product['available'] ? '' : 'disabled' ?>><?= $product['available'] ? 'В корзину' : 'Нет в наличии' ?></button>
</div></article>
