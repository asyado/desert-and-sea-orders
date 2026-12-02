<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require dirname(__DIR__).'/app/core/bootstrap.php';
require ROOT.'/app/models/order-mail-model.php';
$lock=fopen(getStoragePath().'/orders-worker.lock','c');
if(!flock($lock,LOCK_EX|LOCK_NB))exit;
echo 'Anonymized: '.anonymizeCustomerOrders()."\n";
echo 'Rotated backups: '.pruneCustomerOrderBackups()."\n";
rotateApplicationLogs();
