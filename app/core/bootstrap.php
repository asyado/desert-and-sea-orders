<?php
declare(strict_types=1);

define('ROOT', dirname(__DIR__, 2));
date_default_timezone_set('Asia/Jerusalem');
require ROOT . '/app/core/helpers.php';
require ROOT . '/app/helpers/catalog.php';
require ROOT . '/app/core/database.php';
require ROOT . '/app/core/logging.php';
require ROOT . '/app/models/content-model.php';

ini_set('zend.exception_ignore_args', '1');
if (getenv('DS_ENV') !== 'local') ini_set('display_errors', '0');

set_exception_handler(function (Throwable $error): void {
    $id = logApplicationException($error);
    if (PHP_SAPI === 'cli') { fwrite(STDERR, "Operation failed; diagnostic ID: $id" . PHP_EOL); exit(1); }
    http_response_code(503);
    header('Content-Type: text/html; charset=UTF-8');
    header('Cache-Control: no-store');
    echo '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Сайт временно недоступен</title><h1>Сайт временно недоступен</h1><p>Пожалуйста, попробуйте позже. Код ошибки: ' . e($id) . '</p></html>';
});
