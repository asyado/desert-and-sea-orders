<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
$root=dirname(__DIR__);$target=$root.'/qa-customer-orders-preview';
if(file_exists($target))throw new RuntimeException('Preview exists; refuse overwrite');
mkdir($target,0755);file_put_contents($target.'/.qa-order-marker','owned-by-order-tests');
foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root.'/dist',FilesystemIterator::SKIP_DOTS)) as $file){
 if($file->isLink())throw new RuntimeException('Symlink');
 $relative=substr($file->getPathname(),strlen($root.'/dist/'));$destination=$target.'/'.$relative;
 if(!is_dir(dirname($destination)))mkdir(dirname($destination),0755,true);copy($file->getPathname(),$destination);
}
$storage=$root.'/tests/.runtime/orders-preview';if(!is_dir($storage))mkdir($storage,0700,true);
if(is_file($storage.'/site.sqlite'))throw new RuntimeException('Preview DB exists; refuse overwrite');
file_put_contents($target.'/.htaccess',"\nSetEnv DS_STORAGE_DIR ".$storage."\n",FILE_APPEND);
putenv('DS_STORAGE_DIR='.$storage);
exec(escapeshellarg(PHP_BINARY).' '.escapeshellarg($target.'/bin/setup.php'),$output,$code);if($code)throw new RuntimeException('setup');
require $target.'/app/core/bootstrap.php';require ROOT.'/app/models/customer-orders-model.php';require ROOT.'/app/validators/customer-orders-validator.php';require ROOT.'/app/services/order-email.php';require ROOT.'/app/models/order-mail-model.php';
$db=getDatabase();$credentials=['username'=>'ordersqa','password'=>bin2hex(random_bytes(16))];
$db->prepare('INSERT INTO administrators(id,username,password_hash) VALUES(1,?,?)')->execute([$credentials['username'],password_hash($credentials['password'],PASSWORD_ARGON2ID)]);

$catalog=getPublicCatalog();$beans=array_values(array_filter($catalog,fn($product)=>$product['category']==='beans'))[0];$home=array_values(array_filter($catalog,fn($product)=>$product['category']==='homeware'))[0];
$beanOffer=getProductOffers($beans)[0];$homeOffer=getProductOffers($home)[0];
$previewRecipient='design-preview-'.bin2hex(random_bytes(4)).'@example.test';
for($index=1;$index<=4;$index++) {
 $items=[['id'=>(int)$beans['id'],'weight'=>$beanOffer['weight'],'grind'=>'filter','quantity'=>1,'expected_price'=>$beanOffer['price']],['id'=>(int)$home['id'],'weight'=>0,'grind'=>'beans','quantity'=>1,'expected_price'=>$homeOffer['price']]];
 createCustomerOrder(['request_key'=>bin2hex(random_bytes(24)),'email'=>$index===1?$previewRecipient:'','first_name'=>'Тест доски','last_name'=>(string)$index,'phone'=>'0500000000','fulfillment'=>'pickup','payment_method'=>$index%2?'cash':'card','items'=>$items,'expected_delivery'=>0,'expected_total'=>$beanOffer['price']+$homeOffer['price']]);
}
$db->prepare('UPDATE settings SET value=? WHERE name=?')->execute(['true','orders_enabled']);
$mail=getOrderMailSettings();$mail['enabled']=true;saveOrderMailSettings(validateOrderSmtpSettings($mail),0,'',false);
require ROOT.'/app/services/order-mail-queue.php';
if(runCustomerOrderMailQueue()!==1)throw new RuntimeException('Receipt preview SMTP failed');
$previewOrder=getCustomerOrder(1);
file_put_contents($root.'/tests/.runtime/email-design-proof.json',json_encode(['number'=>$previewOrder['number'],'recipient'=>$previewRecipient,'itemCount'=>count($previewOrder['items']),'total'=>formatMoney((int)$previewOrder['subtotal']+(int)$previewOrder['delivery_fee'])],JSON_UNESCAPED_UNICODE));
file_put_contents($root.'/tests/.runtime/orders-credentials.json',json_encode($credentials));
echo "Isolated order preview ready.\n";
