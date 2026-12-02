<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require dirname(__DIR__).'/app/core/bootstrap.php';
require ROOT.'/app/services/order-mail-queue.php';
// Local development worker. Use a supervisor or cron in production.
$lastDay='';
while(true){
    $lock=fopen(getStoragePath().'/orders-worker.lock','c');
    if(flock($lock,LOCK_EX|LOCK_NB)){
        try {
            $day=date('Y-m-d');
            if($lastDay!==$day){$count=anonymizeCustomerOrders();echo 'Anonymized: '.$count."\n";pruneCustomerOrderBackups();rotateApplicationLogs();$lastDay=$day;}
            echo 'Processed: '.runCustomerOrderMailQueue()."\n";
        }catch(Throwable $error){fwrite(STDERR,"Order worker failed. Check configuration.\n");}
        flock($lock,LOCK_UN);
    }
    fclose($lock);sleep(60);
}
