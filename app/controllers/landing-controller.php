<?php
declare(strict_types=1);
require_once ROOT . '/app/helpers/hours.php';
function showLanding(bool $visualEditor = false): void
{
    header('Cache-Control: no-cache, must-revalidate');
    $settings = getSettings();
    $products = getPublicCatalog();
    foreach ($products as &$product) {
        $product['image'] = json_decode($product['image'], true, 512, JSON_THROW_ON_ERROR);
        $product['offers'] = getProductOffers($product);
        $product['gallery_images'] = [$product['image'], ...($product['image']['gallery'] ?? [])];
    }
    unset($product);
    $beans = array_values(array_filter($products, fn($p) => $p['category'] === 'beans'));
    $homeware = array_values(array_filter($products, fn($p) => $p['category'] === 'homeware'));
    $phoneUrl = 'tel:+' . preg_replace('/\D/', '', str_starts_with($settings['phone'], '0') ? '972' . substr($settings['phone'], 1) : $settings['phone']);
    $ratingDate = date('d.m.Y', strtotime($settings['rating_date']));
    $visualState = $visualEditor ? ['revisions' => getSettingRevisions(array_fill_keys(require ROOT . '/config/visual-fields.php', true)), 'csrf' => $_SESSION['csrf'], 'url' => siteUrl('admin/?section=visual')] : [];
    render('landing', ['settings' => $settings, 'categories' => getPublicMenu(), 'hours' => groupOpeningHours(getOpeningHours()),
        'exceptions' => prepareExceptionNotices(getUpcomingExceptions()), 'beans' => $beans, 'homeware' => $homeware,
        'visualEditor' => $visualEditor, 'visualState' => $visualState, 'phoneUrl' => $phoneUrl, 'ratingDate' => $ratingDate]);
}
function showCatalog(): void
{
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store');
    $products = array_map(fn($row) => ['id' => (int)$row['id'], 'name' => $row['name'], 'price' => (int)$row['price'],
        'unit' => $row['unit'], 'category' => $row['category'], 'available' => (bool)$row['available'], 'demo' => (bool)$row['demo_price'], 'offers' => getProductOffers($row)], getPublicCatalog());
    echo json_encode(['success' => true, 'data' => $products], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
}
function showOrderTerms(): void
{
    $settings=getSettings();
    render('order-terms',['rate'=>(int)($settings['order_delivery_rate']??1500),'threshold'=>(int)($settings['order_delivery_threshold']??30000),'address'=>$settings['address']??'','phone'=>$settings['phone']??'','phoneUrl'=>'tel:'.preg_replace('/[^+\d]/','',$settings['phone']??'')]);
}
