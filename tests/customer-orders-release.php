<?php
if(PHP_SAPI!=='cli')exit;
$root=dirname(__DIR__);$dist=$root.'/dist';$count=0;
foreach(['index.php','.htaccess','llms.txt','config/customer-orders.sql','bin/migrate-customer-orders.php','bin/send-order-mail.php','bin/anonymize-customer-orders.php','bin/run-order-worker.php','templates/components/checkout.tpl','templates/admin/customer-orders.tpl','assets/build/order-email.css','templates/email/order-receipt.tpl','app/services/order-email-view.php'] as $name)if(!is_file($dist.'/'.$name))throw new RuntimeException('Missing release input: '.$name);
foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dist,FilesystemIterator::SKIP_DOTS)) as $file){
 $name=substr($file->getPathname(),strlen($dist)+1);
 if($file->isLink()||preg_match('~(?:^|/)(?:tests|\.backups|qa-customer-orders-preview)(?:/|$)|\.(?:sqlite|db|secret|key|log|bak|zip|gz|env)$|config/local\.php$~',$name))throw new RuntimeException('Private release file');
 if(preg_match('~^(?:storage|uploads)/~',$name)&&!str_ends_with($name,'/.htaccess'))throw new RuntimeException('Runtime release data');
 $count++;
}
if(!str_contains(file_get_contents($dist.'/llms.txt'),'./order-terms'))throw new RuntimeException('Stale llms');
if(!str_contains(file_get_contents($dist.'/.htaccess'),'storage'))throw new RuntimeException('Missing private-path protection');
foreach(['main.css','main.js','admin.css','admin.js','order-email.css'] as $name)if(hash_file('sha256',$root.'/assets/build/'.$name)!==hash_file('sha256',$dist.'/assets/build/'.$name))throw new RuntimeException('Build mismatch');
echo 'Release verified: '.$count." files, no runtime data or secrets\n";
