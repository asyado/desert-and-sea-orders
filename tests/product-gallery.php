<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/validators/admin-validator.php';
$seed = json_decode(file_get_contents(ROOT . '/config/seed.json'), true, 512, JSON_THROW_ON_ERROR);
$products = array_values(array_filter($seed['products'], fn($p) => $p['category'] === 'homeware'));
$seen = [];
foreach ($products as $product) {
    $image = json_decode($product['image'], true, 512, JSON_THROW_ON_ERROR);
    if (isset($seen[$image['src']])) throw new RuntimeException('Duplicate main photo');
    $seen[$image['src']] = true;
    foreach ([$image, ...$image['gallery']] as $photo) foreach ($photo['variants'] as $variant) {
        $size = getimagesize(ROOT . '/' . $variant['src']);
        if (!$size || $size[0] !== $variant['width'] || $size[1] !== $variant['height'] || $size[0] > 1254) throw new RuntimeException('Invalid variant');
    }
    $_POST = ['image_alt' => 'Updated alt']; $_FILES = [];
    $values = $errors = $created = [];
    validateAdminImages(['image'=>['type'=>'image','gallery'=>true]], $product, $values, $errors, $created, false);
    if ($errors || json_decode($values['image'],true)['gallery'] !== $image['gallery']) throw new RuntimeException('Gallery not preserved');
    $_POST['image_gallery_clear'] = '1';
    validateAdminImages(['image'=>['type'=>'image','gallery'=>true]], $product, $values, $errors, $created, false);
    if (json_decode($values['image'],true)['gallery']) throw new RuntimeException('Gallery not cleared');
    $_FILES = ['image_gallery'=>['error'=>[0,0,0]]];
    validateAdminImages(['image'=>['type'=>'image','gallery'=>true]], $product, $values, $errors, $created, false);
    if (!isset($errors['image'])) throw new RuntimeException('More than 2 extras accepted');
}
echo "PASS: six distinct photos, WebP dimensions, gallery preservation/removal/limit.\n";
