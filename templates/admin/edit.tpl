<?php if (in_array($section, ['beans', 'homeware'], true)): ?><p><a class="admin-button" href="<?= e(siteUrl('admin/?section=' . ($section === 'beans' ? 'bean_products' : 'homeware_products'))) ?>"><?= $section === 'beans' ? 'Управлять видами зёрен, фото и фасовками' : 'Управлять посудой и одеждой' ?></a></p><?php endif ?>
<?php if ($section === 'contacts'): ?><p class="admin__hint">Адрес не изменяет надписи внутри карты. При переезде замените изображение схемы и его описание.</p><?php endif ?>
<?php if ($section === 'exceptions'): ?><p class="admin__hint">Период включает обе даты. Сообщение будет видно заранее над заголовком сайта и исчезнет после последнего дня. Для одного дня конец можно оставить пустым.</p><?php endif ?>
<form class="admin-form" method="post" enctype="multipart/form-data" novalidate data-admin-form data-track-dirty>
<input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>"><input type="hidden" name="revision" value="<?= (int)$revision ?>">
<?php if ($settingsForm): ?><?php foreach ($revisions as $key => $value): ?><input type="hidden" name="revisions[<?= e($key) ?>]" value="<?= (int)$value ?>"><?php endforeach ?><?php endif ?>
<?php foreach ($fields as $field) require ROOT . '/templates/admin/field.tpl'; ?>
<div class="admin__actions"><button class="admin-button" type="submit">Сохранить</button><a class="admin-button admin-button--quiet" href="<?= e(siteUrl('admin/?section=' . $section)) ?>">Отмена</a></div>
</form>