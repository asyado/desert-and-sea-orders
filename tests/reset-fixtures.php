<?php
if (PHP_SAPI !== 'cli') exit;
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/services/images.php';
$query = getDatabase()->prepare('SELECT image FROM products WHERE name = ?');
$query->execute(['QA temporary product']);
foreach ($query->fetchAll() as $row) removeNewImages([json_decode($row['image'], true)]);
foreach (['menu_items' => 'QA temporary drink', 'products' => 'QA temporary product', 'hour_exceptions' => 'QA special date'] as $table => $name)
    getDatabase()->prepare("DELETE FROM $table WHERE name = ?")->execute([$name]);
echo "QA records removed.\n";
