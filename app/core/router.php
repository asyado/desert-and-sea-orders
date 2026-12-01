<?php
declare(strict_types=1);
function dispatchRequest(): void
{
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    $requestPath = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
    $base = getBasePath();
    $path = '/' . ltrim(substr($requestPath, strlen($base)), '/');
    if ($path === '/admin' || $path === '/admin/') {
        require ROOT . '/app/controllers/admin-controller.php';
        showAdmin();
        return;
    }
    if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD'], true)) { http_response_code(405); header('Allow: GET, HEAD'); exit; }
    if ($path === '/index.html') { header('Location: ' . siteUrl(), true, 301); return; }
    require ROOT . '/app/controllers/landing-controller.php';
    if ($path === '/catalog.json') { showCatalog(); return; }
    if (in_array($path, ['/', '/index.php'], true)) { showLanding(); return; }
    http_response_code(404);
    render('not-found');
}
