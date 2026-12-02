<?php
declare(strict_types=1);
function dispatchRequest(): void
{
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    if (getenv('DS_ENV') === 'production' && !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        header('Strict-Transport-Security: max-age=31536000');
    }
    $requestPath = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
    $base = getBasePath();
    $path = '/' . ltrim(substr($requestPath, strlen($base)), '/');
    if ($path === '/admin' || $path === '/admin/') {
        require ROOT . '/app/controllers/admin-controller.php';
        showAdmin();
        return;
    }
    if ($path === '/orders') { require ROOT . '/app/controllers/customer-orders-controller.php'; showCustomerOrders(); return; }
    header("Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
    header('X-Frame-Options: DENY');
    if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) { http_response_code(405); header('Allow: GET, HEAD'); exit; }
    if ($path === '/index.html') { header('Location: ' . siteUrl(), true, 301); return; }
    require ROOT . '/app/controllers/landing-controller.php';
    if ($path === '/order-terms') { showOrderTerms(); return; }
    if ($path === '/catalog.json') { showCatalog(); return; }
    if (in_array($path, ['/', '/index.php'], true)) { showLanding(); return; }
    http_response_code(404);
    render('not-found');
}
