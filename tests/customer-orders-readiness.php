<?php
if(PHP_SAPI!=='cli')exit;
require dirname(__DIR__).'/app/core/bootstrap.php';
$rows=getDatabase()->query('SELECT category,demo_price,available,visible,archived,count(*) AS count FROM products GROUP BY category,demo_price,available,visible,archived')->fetchAll();
echo json_encode($rows,JSON_PRETTY_PRINT)."\n";
echo 'Storage outside webroot: '.(!str_starts_with(realpath(getStoragePath()).DIRECTORY_SEPARATOR,realpath(ROOT).DIRECTORY_SEPARATOR)?'yes':'NO')."\n";
echo 'Checkout enabled: '.(!empty(getSettings()['orders_enabled'])?'yes':'no')."\n";
echo 'Integrity: '.getDatabase()->query('PRAGMA integrity_check')->fetchColumn()."\n";
echo 'Live orders: '.getDatabase()->query('SELECT count(*) FROM customer_orders')->fetchColumn()."\n";
