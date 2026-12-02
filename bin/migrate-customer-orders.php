<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/models/customer-orders-migration.php';
echo migrateCustomerOrders() ? "Customer orders migrated.\n" : "Already migrated.\n";
