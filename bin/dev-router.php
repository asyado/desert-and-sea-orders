<?php
declare(strict_types=1);
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
if (preg_match('~(?:^|/)(?:\.|app/|config/|templates/|storage/|docs/|tests/|bin/|html-landing-starter/)~i', $path) ||
    preg_match('~\.(?:zip|sqlite|db|sql|log|md|bak)$~i', $path) || str_contains($path, 'info.php')) {
    http_response_code(403); exit('Forbidden');
}
$file = realpath(dirname(__DIR__) . $path);
if ($file && str_starts_with($file, dirname(__DIR__) . DIRECTORY_SEPARATOR) && is_file($file) && !str_ends_with($file, '.php') && !str_ends_with($file, 'index.html')) return false;
$_SERVER['SCRIPT_NAME'] = '/index.php';
require dirname(__DIR__) . '/index.php';
