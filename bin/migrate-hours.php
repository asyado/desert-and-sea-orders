<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/models/hours-migration.php';
echo migrateExceptionRanges() ? "Exception date ranges migrated.\n" : "Exception date ranges already current.\n";
