<?php if (!$hasAdmin): ?><p class="admin__status">Администратор ещё не создан. Выполните <code>php bin/admin-user.php</code> в окружении сайта. Инструкция: ADMIN-README.md в проекте.</p><?php endif ?>
<form class="admin-form" method="post" action="<?= e(siteUrl('admin/?section=login')) ?>" novalidate data-admin-form>
<input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">
<?php foreach ($fields as $field) require ROOT . '/templates/admin/field.tpl'; ?>
<button class="admin-button" type="submit">Войти</button></form>