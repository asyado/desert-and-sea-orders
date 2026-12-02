<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/services/catalog-images.php';
require ROOT . '/app/models/product-photo-model.php';
$sources = require ROOT . '/config/homeware-photo-sources.php';
$photos = [];
foreach ($sources as $name => $source) {
    $image = prepareCatalogImage($source['main'], $name . ' — основной вид');
    $image['gallery'] = [];
    foreach ($source['gallery'] as $index => $filename) $image['gallery'][] = prepareCatalogImage($filename, $name . ' — дополнительный вид ' . ($index + 1));
    $photos[$name] = $image;
}
$seed = json_decode(file_get_contents(ROOT . '/config/seed.json'), true, 512, JSON_THROW_ON_ERROR);
foreach ($seed['products'] as &$product) if (isset($photos[$product['name']])) $product['image'] = json_encode($photos[$product['name']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
unset($product);
file_put_contents(ROOT . '/config/seed.json', json_encode($seed, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR));
if (in_array('--apply', $argv, true)) echo updateProductPhotos($photos) . " product photos updated.\n";
echo "Catalogue WebP variants and initial seed prepared.\n";
