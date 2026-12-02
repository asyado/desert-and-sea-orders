<!doctype html>
<html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title><?= e($receipt['title']) ?> · DESERT &amp; SEA</title><style><?= $emailCss ?></style></head>
<body class="order-email"><main class="order-email__page"><article class="order-email__card">
<header class="order-email__header"><p class="order-email__brand">DESERT &amp; SEA</p><p class="order-email__caption">Кофейня в Эйлате</p></header>
<div class="order-email__content"><h1 class="order-email__title"><?= e($receipt['title']) ?></h1><p class="order-email__intro"><?= e($receipt['intro']) ?></p>
<?php if($receipt['number']): ?><p class="order-email__number">Заявка <?= e($receipt['number']) ?></p><?php endif ?>
<?php if($receipt['items']): ?><table class="order-email__items"><caption>Ваш заказ</caption><thead><tr><th class="order-email__name" scope="col">Товар</th><th class="order-email__quantity" scope="col">Кол.</th><th class="order-email__amount" scope="col">Сумма</th></tr></thead><tbody><?php foreach($receipt['items'] as $item): ?><tr><td><strong><?= e($item['name']) ?></strong><span class="order-email__variant"><?= e($item['variant']) ?></span></td><td>× <?= e($item['quantity']) ?></td><td class="order-email__amount"><?= e($item['total']) ?></td></tr><?php endforeach ?></tbody></table>
<div class="order-email__sums"><p>Товары: <?= e($receipt['subtotal']) ?></p><p>Доставка: <?= e($receipt['delivery']) ?></p></div><p class="order-email__total">Итого: <?= e($receipt['total']) ?></p>
<div class="order-email__receiving"><p><strong>Получение:</strong> <?= e($receipt['fulfillment']) ?></p><p><strong>Оплата при получении:</strong> <?= e($receipt['payment']) ?></p></div><?php endif ?>
<?php if($receipt['link']): ?><p><a class="order-email__button" href="<?= e($receipt['link']) ?>" target="_blank" rel="noopener noreferrer">Открыть заказ в админке</a></p><?php endif ?>
<p class="order-email__note"><?= e($receipt['note']) ?></p></div></article><footer class="order-email__footer">DESERT &amp; SEA · Эйлат</footer></main></body></html>
