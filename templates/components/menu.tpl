<div class="cafe__menus">
<?php foreach ([0, 1] as $column): ?><div class="cafe__menu-column">
<?php foreach ($categories as $index => $category): ?><?php if (($index === 0 ? 0 : 1) !== $column || !$category['items']) continue; ?>
<section class="drink-menu" aria-label="<?= e($category['name']) ?>"><h3 class="drink-menu__title"><?= e($category['name']) ?></h3><dl class="drink-menu__list">
<?php foreach ($category['items'] as $item): ?><div class="drink-menu__item"><dt><?= e($item['name']) ?><?php if ($item['description'] !== ''): ?><span class="drink-menu__description"><?= e($item['description']) ?></span><?php endif ?></dt><dd><?= e($item['price']) ?></dd></div><?php endforeach ?>
</dl></section><?php endforeach ?>
<?php if ($column === 0): ?><figure class="cafe__formats"><?php renderImage($settings['cafe_image'], 'cafe__formats-image', '(max-width: 46rem) calc(100vw - 2rem), 384px'); ?></figure><?php endif ?>
</div><?php endforeach ?></div>