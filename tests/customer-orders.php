<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$directory=__DIR__.'/.runtime/customer-orders-'.bin2hex(random_bytes(4));
mkdir($directory,0700,true); putenv('DS_STORAGE_DIR='.$directory);
exec(escapeshellarg(PHP_BINARY).' '.escapeshellarg(dirname(__DIR__).'/bin/setup.php'),$output,$code);
if ($code) throw new RuntimeException('setup');
require dirname(__DIR__).'/app/core/bootstrap.php';
require ROOT.'/app/models/customer-orders-migration.php';
require ROOT.'/app/models/customer-orders-model.php';
require ROOT.'/app/validators/customer-orders-validator.php';
$checks=0;
function checkOrder(bool $ok,string $message): void {global $checks;if(!$ok)throw new RuntimeException($message);$checks++;}
function rejectOrder(callable $callback,string $message): void {try{$callback();}catch(DomainException|InvalidArgumentException $error){checkOrder(true,$message);return;}throw new RuntimeException($message);}
checkOrder(!migrateCustomerOrders(),'migration repeat');
$db=getDatabase(); $db->exec('UPDATE products SET demo_price=0');
$product=$db->query("SELECT * FROM products WHERE category='homeware' LIMIT 1")->fetch();
$id=(int)$product['id']; $price=(int)$product['price'];
$input=['request_key'=>bin2hex(random_bytes(24)),'first_name'=>'Test','last_name'=>'Buyer','phone'=>'0501234567','email'=>'','fulfillment'=>'delivery','street'=>'Test','house'=>'1','items'=>[['id'=>$id,'weight'=>0,'grind'=>'beans','quantity'=>1,'expected_price'=>$price]],'expected_delivery'=>$price<30000?1500:0,'expected_total'=>$price+($price<30000?1500:0)];
$result=createCustomerOrder($input); checkOrder(createCustomerOrder($input)===$result,'idempotency');
$changed=$input;$changed['house']='2';rejectOrder(fn()=>createCustomerOrder($changed),'key conflict');
checkOrder((int)$db->query('SELECT count(*) FROM customer_orders')->fetchColumn()===1,'single order');
foreach([29999=>1500,30000=>0,30001=>0] as $sum=>$fee)checkOrder(calculateCustomerDelivery($sum,'delivery',30000,1500)===$fee,'threshold');
checkOrder(calculateCustomerDelivery(100,'pickup',30000,1500)===0,'pickup');
[$values,$errors]=validateCustomerOrderContacts(array_replace($input,['fulfillment'=>'pickup','street'=>'private']));checkOrder(!$errors&&$values['street']===''&&$values['city']==='','pickup removes address');
foreach(['first_name'=>'','phone'=>'invalid','email'=>'bad','city'=>'Tel Aviv'] as $key=>$value){[, $errors]=validateCustomerOrderContacts(array_replace($input,[$key=>$value]));checkOrder(isset($errors[$key]),'validate '.$key);}
$bad=$input;$bad['request_key']=bin2hex(random_bytes(24));$bad['items'][0]['expected_price']++;rejectOrder(fn()=>createCustomerOrder($bad),'price changed');
$originalEnvironment=getenv('DS_ENV');putenv('DS_ENV=production');
$db->prepare('UPDATE products SET demo_price=1 WHERE id=?')->execute([$id]);rejectOrder(fn()=>getCustomerOrderSnapshot($input['items']),'demo rejected in production');
putenv($originalEnvironment===false?'DS_ENV':'DS_ENV='.$originalEnvironment);
$db->prepare('UPDATE products SET demo_price=0,archived=1 WHERE id=?')->execute([$id]);rejectOrder(fn()=>getCustomerOrderSnapshot($input['items']),'archive rejected');
checkOrder((int)getCustomerOrder(1)['items'][0]['unit_price']===$price,'snapshot preserved');
checkOrder(isCustomerReceivingTimeValid('2026-12-06T08:00'),'opening inclusive');
checkOrder(!isCustomerReceivingTimeValid('2026-12-06T20:00'),'closing exclusive');
checkOrder(!isCustomerReceivingTimeValid('2026-12-05T10:00'),'saturday');
$db->prepare('INSERT INTO hour_exceptions(date,end_date,name,closed) VALUES(?,?,?,1)')->execute(['2026-12-06','2026-12-07','Closed']);
checkOrder(!isCustomerReceivingTimeValid('2026-12-07T10:00'),'exception range');
checkOrder(!isCustomerReceivingTimeValid('2026-02-30T10:00'),'invalid date');
for($n=0;$n<10;$n++)checkOrder(consumeCustomerOrderLimit('test'),'limit allowance');checkOrder(!consumeCustomerOrderLimit('test'),'limit blocks');
echo "Stage 1: $checks checks passed\n";
$db->prepare('UPDATE products SET archived=0 WHERE id=?')->execute([$id]);
function changeOrder(string $action,array $input=[]): void {$order=getCustomerOrder(1);updateCustomerOrder(1,(int)$order['revision'],$action,$input);}
changeOrder('status',['status'=>'contacted']);
rejectOrder(fn()=>updateCustomerOrder(1,1,'status',['status'=>'confirmed']),'stale revision');
changeOrder('status',['status'=>'confirmed']);checkOrder(getCustomerOrder(1)['scheduled_at']===null,'confirmation without time');changeOrder('status',['status'=>'contacted','note'=>'Continue edit test']);
$edit=$input;$edit['note']='Agreed';$edit['scheduled_at']='2026-12-08T10:00';$edit['items']=$input['items'];$edit['expected_total']=$input['expected_total'];
changeOrder('edit',$edit);changeOrder('status',['status'=>'confirmed']);
checkOrder(getCustomerOrder(1)['confirmed_at']!==null,'confirmation timestamp');
changeOrder('status',['status'=>'preparing']);changeOrder('status',['status'=>'ready']);
changeOrder('edit',$edit);checkOrder(getCustomerOrder(1)['status']==='contacted','edit needs agreement');
changeOrder('status',['status'=>'confirmed']);changeOrder('status',['status'=>'preparing']);
rejectOrder(fn()=>changeOrder('status',['status'=>'confirmed']),'back reason required');
changeOrder('status',['status'=>'confirmed','note'=>'Correction']);
changeOrder('status',['status'=>'preparing']);changeOrder('status',['status'=>'ready']);changeOrder('status',['status'=>'shipped']);
rejectOrder(fn()=>changeOrder('edit',$edit),'shipped immutable');
changeOrder('paid',['paid'=>'1']);changeOrder('status',['status'=>'delivered']);
checkOrder(getCustomerOrder(1)['completed_at']!==null&&getCustomerOrder(1)['paid']===1,'completed and paid');
rejectOrder(fn()=>changeOrder('status',['status'=>'contacted']),'terminal locked');
changeOrder('reopen',['status'=>'contacted','confirm_reopen'=>'1','note'=>'Correction']);
checkOrder(getCustomerOrder(1)['completed_at']===null,'reopened completion reset');
changeOrder('status',['status'=>'cancelled','cancel_reason'=>'Client']);
checkOrder(getCustomerOrder(1)['cancel_reason']==='Client','cancel reason');
checkOrder(listCustomerOrders(['status'=>'cancelled','q'=>$result['number']])['count']===1,'search filters');
$pickup=$input;$pickup['request_key']=bin2hex(random_bytes(24));$pickup['fulfillment']='pickup';$pickup['expected_delivery']=0;$pickup['expected_total']=$price;
createCustomerOrder($pickup);$db->prepare('UPDATE customer_orders SET status=?,scheduled_at=? WHERE id=2')->execute(['ready','2026-12-08 08:00:00']);
rejectOrder(fn()=>updateCustomerOrder(2,1,'status',['status'=>'shipped']),'pickup cannot ship');
updateCustomerOrder(2,1,'status',['status'=>'delivered']);checkOrder(getCustomerOrder(2)['status']==='delivered','pickup delivered');
echo "Stages 1+2: $checks checks passed\n";
require ROOT.'/app/services/order-mail-queue.php';
$mailSettings=getOrderMailSettings();$mailSettings['enabled']=true;
saveOrderMailSettings(validateOrderSmtpSettings($mailSettings),0,'test-secret',false);
checkOrder(getOrderSmtpPassword()==='test-secret','secret decrypted');
checkOrder(!str_contains(file_get_contents(getStoragePath().'/order-smtp.secret'),'test-secret'),'encrypted password');
checkOrder(!str_contains($db->query("SELECT value FROM settings WHERE name='order_smtp'")->fetchColumn(),'test-secret'),'no database secret');
saveOrderSmtpPassword('',false);checkOrder(getOrderSmtpPassword()==='test-secret','blank preserves secret');saveOrderSmtpPassword('',true);checkOrder(getOrderSmtpPassword()==='','remove secret');
$emailInput=$pickup;$emailInput['request_key']=bin2hex(random_bytes(24));$emailInput['email']='orders-test@example.test';createCustomerOrder($emailInput);
checkOrder((int)$db->query('SELECT count(*) FROM customer_order_mail WHERE order_id=3')->fetchColumn()===1,'client queue');
checkOrder((int)$db->query('SELECT count(*) FROM customer_order_mail WHERE order_id=2')->fetchColumn()===0,'no email no queue');
checkOrder(runCustomerOrderMailQueue()===1,'mail processed');
checkOrder($db->query('SELECT state FROM customer_order_mail WHERE order_id=3')->fetchColumn()==='sent','Mailpit accepted');
checkOrder(runCustomerOrderMailQueue()===0,'mail no duplicate');
$badSettings=$mailSettings;$badSettings['tls']='none';$badSettings['host']='outside.example.test';rejectOrder(fn()=>validateOrderSmtpSettings($badSettings),'plaintext denied');
checkOrder(getCustomerOrderRetentionDeadline('2026-12-31 10:00:00')->format('Y-m-d H:i')==='2027-02-28 12:00','calendar clamp');
checkOrder(getCustomerOrderRetentionDeadline('2027-01-31 10:00:00')->format('Y-m-d')==='2027-03-31','calendar normal');
$db->prepare('UPDATE customer_orders SET completed_at=? WHERE id=1')->execute(['2026-12-31 10:00:00']);
checkOrder(anonymizeCustomerOrders(new DateTimeImmutable('2027-02-28 09:59:59 UTC'))===1,'before boundary only other completed order');
checkOrder(getCustomerOrder(1)['phone']!=='','before exact deadline');
checkOrder(anonymizeCustomerOrders(new DateTimeImmutable('2027-02-28 10:00:00 UTC'))===1,'exact deadline');
checkOrder(getCustomerOrder(1)['phone']===''&&getCustomerOrder(1)['request_key']===null,'pii and attempt erased');
checkOrder(getCustomerOrder(1)['items']!==[],'statistics retained');
checkOrder(anonymizeCustomerOrders(new DateTimeImmutable('2027-02-28 10:00:01 UTC'))===0,'repeat anonymize');
rejectOrder(fn()=>updateCustomerOrder(1,(int)getCustomerOrder(1)['revision'],'reopen',['status'=>'contacted','confirm_reopen'=>'1','note'=>'test']),'anonymous cannot reopen');
checkOrder(getCustomerOrder(3)['phone']!=='','active retained');
echo "Stages 1+2+2a: $checks checks passed\n";

$legacy=new PDO('sqlite::memory:',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);$schema=file_get_contents(ROOT.'/config/schema.sql');$legacy->exec(substr($schema,0,strpos($schema,'CREATE TABLE IF NOT EXISTS customer_orders')));$legacy->prepare('INSERT INTO settings(name,value) VALUES(?,?)')->execute(['existing','"keep"']);
checkOrder(migrateCustomerOrders($legacy),'legacy migration');checkOrder(!migrateCustomerOrders($legacy),'legacy repeat');checkOrder($legacy->query("SELECT value FROM settings WHERE name='existing'")->fetchColumn()==='"keep"','legacy settings preserved');
$db->exec('UPDATE products SET archived=0,demo_price=0');
$threshold=$input;$threshold['request_key']=bin2hex(random_bytes(24));$threshold['items'][0]['quantity']=1;
$db->prepare('UPDATE products SET price=? WHERE id=?')->execute([32000,$id]);$threshold['items'][0]['expected_price']=32000;$threshold['expected_total']=32000;$threshold['expected_delivery']=0;createCustomerOrder($threshold);$lastId=(int)$db->query('SELECT max(id) FROM customer_orders')->fetchColumn();
$thresholdEdit=$threshold;$thresholdEdit['note']='Agreed change';$thresholdEdit['scheduled_at']='2026-12-08T10:00';
$db->prepare('UPDATE products SET price=? WHERE id=?')->execute([28000,$id]);
updateCustomerOrder($lastId,1,'edit',$thresholdEdit);checkOrder((int)getCustomerOrder($lastId)['subtotal']===32000,'existing frozen price');
// Change the variant to a different real item with a lower price.
$query=$db->prepare("SELECT * FROM products WHERE category='homeware' AND id<>? LIMIT 1");$query->execute([$id]);$other=$query->fetch();$query->closeCursor();$otherId=(int)$other['id'];$db->prepare('UPDATE products SET price=? WHERE id=?')->execute([28000,$otherId]);
$thresholdEdit['items']=[['id'=>$otherId,'weight'=>0,'grind'=>'beans','quantity'=>1,'expected_price'=>28000]];$thresholdEdit['expected_total']=29500;updateCustomerOrder($lastId,2,'edit',$thresholdEdit);checkOrder((int)getCustomerOrder($lastId)['delivery_fee']===1500,'cross down');
$thresholdEdit['items'][0]['quantity']=2;$thresholdEdit['expected_total']=56000;updateCustomerOrder($lastId,3,'edit',$thresholdEdit);checkOrder((int)getCustomerOrder($lastId)['delivery_fee']===0,'cross up');
$thresholdEdit['fulfillment']='pickup';updateCustomerOrder($lastId,4,'edit',$thresholdEdit);checkOrder(getCustomerOrder($lastId)['street']==='','edit pickup drops address');
checkOrder(getCustomerReceivingNotice(new DateTimeImmutable('2026-12-05 10:00 Asia/Jerusalem'))!=='' ,'closed notice');
checkOrder(convertCustomerOrderLocalTime('2026-12-08T10:00')==='2026-12-08 08:00:00','UTC storage');
rejectOrder(fn()=>convertCustomerOrderLocalTime('2026-02-30T10:00'),'invalid next contact');
$queueInput=$emailInput;$queueInput['request_key']=bin2hex(random_bytes(24));$queueInput['items'][0]['expected_price']=28000;$queueInput['expected_total']=28000;createCustomerOrder($queueInput);
// SMTP outage is retryable and does not remove the order.
$settings=getOrderMailSettings();$settings['port']=1;$db->prepare('UPDATE settings SET value=? WHERE name=?')->execute([json_encode($settings),'order_smtp']);
checkOrder(runCustomerOrderMailQueue()===1,'outage processed');$pending=$db->query('SELECT * FROM customer_order_mail ORDER BY id DESC LIMIT 1')->fetch();checkOrder($pending['state']==='pending'&&(int)$pending['attempts']===1,'outage retry queued');
$settings['port']=1025;$db->prepare('UPDATE settings SET value=? WHERE name=?')->execute([json_encode($settings),'order_smtp']);$db->prepare('UPDATE customer_order_mail SET next_attempt_at=? WHERE id=?')->execute(['2000-01-01 00:00:00',$pending['id']]);checkOrder(runCustomerOrderMailQueue()===1,'retry processed');checkOrder($db->query('SELECT state FROM customer_order_mail ORDER BY id DESC LIMIT 1')->fetchColumn()==='sent','retry sent');
$backupRoot=getStoragePath().'/backups';mkdir($backupRoot,0700);$expired=$backupRoot.'/20260101-010101-abcdef12';mkdir($expired,0700);file_put_contents($expired.'/site.sqlite','fixture');touch($expired,time()-31*86400);checkOrder(pruneCustomerOrderBackups()===1&&!is_dir($expired),'backup retention');
// Backup/restore must be followed by the same idempotent anonymization before serving traffic.
$backup=getStoragePath().'/restore.sqlite';$db->exec('VACUUM INTO '.$db->quote($backup));$restored=new PDO('sqlite:'.$backup,null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);checkOrder($restored->query('PRAGMA integrity_check')->fetchColumn()==='ok','backup restored intact');
echo "All server stages: $checks checks passed\n";


$allItems=[];
foreach(getPublicCatalog() as $product)foreach(getProductOffers($product) as $offer)foreach($product['category']==='beans'?['beans','espresso','filter','moka']:['beans'] as $grind)$allItems[]=['id'=>(int)$product['id'],'weight'=>$offer['weight'],'grind'=>$grind,'quantity'=>1,'expected_price'=>$offer['price']];
$allSnapshot=getCustomerOrderSnapshot($allItems);$sum=array_sum(array_column($allSnapshot,'unit_price'));
$mixed=$input;$mixed['request_key']=bin2hex(random_bytes(24));$mixed['items']=$allItems;$mixed['expected_delivery']=$sum<30000?1500:0;$mixed['expected_total']=$sum+$mixed['expected_delivery'];createCustomerOrder($mixed);
$mixedId=(int)$db->query('SELECT max(id) FROM customer_orders')->fetchColumn();checkOrder(count(getCustomerOrder($mixedId)['items'])===count($allItems),'all categories packages grinds mixed order');
checkOrder(count(array_unique(array_column(getCustomerOrder($mixedId)['items'],'product_id')))===9,'all nine catalogue products');
rejectOrder(fn()=>getCustomerOrderSnapshot([]),'empty basket');
$invalid=$allItems;$invalid[0]['quantity']=100;rejectOrder(fn()=>getCustomerOrderSnapshot($invalid),'quantity cap');
$invalid=$allItems;$invalid[0]['weight']=42;rejectOrder(fn()=>getCustomerOrderSnapshot($invalid),'unknown package');
$invalid=$allItems;$invalid[0]['grind']='unknown';rejectOrder(fn()=>getCustomerOrderSnapshot($invalid),'unknown grind');
$testId=$allItems[0]['id'];$db->prepare('UPDATE products SET available=0 WHERE id=?')->execute([$testId]);rejectOrder(fn()=>getCustomerOrderSnapshot($allItems),'unavailable product');$db->prepare('UPDATE products SET available=1,visible=0 WHERE id=?')->execute([$testId]);rejectOrder(fn()=>getCustomerOrderSnapshot($allItems),'hidden product');$db->prepare('UPDATE products SET visible=1 WHERE id=?')->execute([$testId]);
updateCustomerOrder(3,(int)getCustomerOrder(3)['revision'],'note',['note'=>'Private buyer details']);$db->prepare('UPDATE customer_orders SET status=?,completed_at=? WHERE id=?')->execute(['delivered','2026-12-31 10:00:00',3]);
checkOrder(anonymizeCustomerOrders(new DateTimeImmutable('2027-02-28 10:00:00 UTC'))===1,'email order anonymized');
checkOrder(getCustomerOrder(3)['mail'][0]['state']==='suppressed','mail suppressed after retention');
checkOrder(getCustomerOrder(3)['events'][1]['note']===null,'free history note erased');
echo "Complete customer-order coverage: $checks checks passed\n";
$originalEnvironment=getenv('DS_ENV');
try {
    $demoItem=$allItems[0];$demoSubtotal=$demoItem['expected_price'];
    $db->prepare('UPDATE products SET demo_price=1 WHERE id=?')->execute([$demoItem['id']]);
    $demoInput=$input;$demoInput['items']=[$demoItem];$demoInput['expected_delivery']=$demoSubtotal<30000?1500:0;$demoInput['expected_total']=$demoSubtotal+$demoInput['expected_delivery'];
    foreach(['production','staging','Local',''] as $environment) {
        putenv('DS_ENV='.$environment);checkOrder(!canOrderDemoProducts(),'no demo permission in '.$environment);
        $demoInput['request_key']=bin2hex(random_bytes(24));$demoInput['allow_demo_products']=true;
        rejectOrder(fn()=>createCustomerOrder($demoInput),'demo checkout rejected in '.$environment);
    }
    putenv('DS_ENV');checkOrder(!canOrderDemoProducts(),'missing environment denies demo');
    rejectOrder(fn()=>getCustomerOrderSnapshot([$demoItem]),'missing environment rejects snapshot');
    putenv('DS_ENV=local');checkOrder(canOrderDemoProducts(),'explicit local permits demo');
    $demoInput['request_key']=bin2hex(random_bytes(24));$demoResult=createCustomerOrder($demoInput);
    checkOrder(str_starts_with($demoResult['number'],'DS-'),'local demo order created');
    checkOrder(createCustomerOrder($demoInput)===$demoResult,'local demo retry returns same order');
    $demoId=(int)$db->query('SELECT max(id) FROM customer_orders')->fetchColumn();
    $demoInput['note']='Local demo edit';$demoInput['scheduled_at']='2026-12-08T10:00';updateCustomerOrder($demoId,1,'edit',$demoInput);
    checkOrder((int)getCustomerOrder($demoId)['revision']===2,'local demo order can be edited');
    putenv('DS_ENV=production');rejectOrder(fn()=>updateCustomerOrder($demoId,2,'edit',$demoInput),'production edit cannot add demo');
    checkOrder((int)getCustomerOrder($demoId)['revision']===2,'production rejection leaves order intact');
    $query=$db->prepare('SELECT demo_price FROM products WHERE id=?');$query->execute([$demoItem['id']]);
    checkOrder((int)$query->fetchColumn()===1,'demo flag preserved');
} finally { putenv($originalEnvironment===false?'DS_ENV':'DS_ENV='.$originalEnvironment); }
echo "Local/production demo coverage: $checks checks passed\n";
foreach(['beans'=>'В зёрнах','espresso'=>'Для эспрессо','filter'=>'Для фильтра','moka'=>'Для гейзерной кофеварки'] as $grind=>$label)checkOrder(getProductVariantLabel('beans','500 г',$grind)==='500 г · '.$label,'readable grind '.$grind);
checkOrder(getProductVariantLabel('homeware','1 шт.','beans')==='1 шт.','no grind on homeware');
echo "Order variant presentation: $checks checks passed\n";
[$minimal,$errors]=validateCustomerOrderContacts(['first_name'=>'Минимум','phone'=>'0501234567','fulfillment'=>'delivery']);
checkOrder(isset($errors['street'],$errors['house']),'delivery requires street and house');
[$minimalPickup,$errors]=validateCustomerOrderContacts(['first_name'=>'Минимум','phone'=>'0501234567','fulfillment'=>'pickup']);checkOrder(!$errors&&$minimalPickup['city']==='','only name and phone required for pickup');
$minimalOrder=$input;$minimalOrder['request_key']=bin2hex(random_bytes(24));$minimalOrder['items']=[$allItems[0]];$minimalOrder['first_name']='Минимум';foreach(['last_name','email'] as $key)unset($minimalOrder[$key]);
$minimalOrder['expected_delivery']=$allItems[0]['expected_price']<30000?1500:0;$minimalOrder['expected_total']=$allItems[0]['expected_price']+$minimalOrder['expected_delivery'];createCustomerOrder($minimalOrder);$minimalId=(int)$db->query('SELECT max(id) FROM customer_orders')->fetchColumn();
updateCustomerOrder($minimalId,1,'status',['status'=>'contacted']);
rejectOrder(fn()=>updateCustomerOrder($minimalId,2,'status',['status'=>'confirmed','scheduled_at'=>'2026-12-05T10:00']),'closed receiving time rejected inline');
updateCustomerOrder($minimalId,2,'status',['status'=>'confirmed','scheduled_at'=>'']);checkOrder(getCustomerOrder($minimalId)['scheduled_at']===null,'blank inline time accepted');
$revision=3;foreach(['preparing','ready','shipped','delivered'] as $status)updateCustomerOrder($minimalId,$revision++,'status',['status'=>$status]);checkOrder(getCustomerOrder($minimalId)['status']==='delivered','full path without forced time');
checkOrder(!isset(getCustomerOrderTransitionOptions(['status'=>'ready','fulfillment'=>'pickup'])['shipped']),'pickup UI excludes courier');checkOrder(getCustomerOrderTransitionOptions(['status'=>'delivered','fulfillment'=>'delivery'])===[],'closed UI has no ordinary transitions');
echo "Simplified order UX: $checks checks passed\n";

foreach (['cash','card','manager'] as $method) {
    $paymentInput=$input; $paymentInput['request_key']=bin2hex(random_bytes(24)); $paymentInput['items']=[$allItems[0]]; $paymentInput['expected_delivery']=$minimalOrder['expected_delivery']; $paymentInput['expected_total']=$minimalOrder['expected_total']; $paymentInput['payment_method']=$method;
    createCustomerOrder($paymentInput); $paymentId=(int)$db->query('SELECT max(id) FROM customer_orders')->fetchColumn();
    checkOrder(getCustomerOrder($paymentId)['payment_method']===$method,'payment preference persisted '.$method);
    $paymentInput['payment_method']='cash'; $paymentInput['note']='Agreed payment'; updateCustomerOrder($paymentId,1,'edit',$paymentInput);
    checkOrder(getCustomerOrder($paymentId)['payment_method']==='cash' && (int)getCustomerOrder($paymentId)['paid']===0,'payment edit independent of paid');
}
foreach (['invalid',[],null] as $method) { $badPayment=$input; $badPayment['payment_method']=$method; [, $errors]=validateCustomerOrderContacts($badPayment); if ($method===null) checkOrder(!$errors,'null preference defaults to manager'); else checkOrder(isset($errors['payment_method']),'invalid payment rejected'); }
$legacy->prepare('INSERT INTO customer_orders(number,first_name,last_name,phone,fulfillment,status,subtotal,delivery_fee,delivery_threshold,delivery_rate,paid,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute(['legacy-payment','Старый заказ','','0501234567','pickup','confirmed',1000,0,30000,1500,1,'2026-12-01 08:00:00','2026-12-01 08:00:00']);
$legacy->exec("DELETE FROM schema_migrations WHERE name='20261201-order-payment-method'");
$legacy->exec('ALTER TABLE customer_orders DROP COLUMN payment_method');
checkOrder(migrateCustomerOrders($legacy),'upgrade existing order database');checkOrder(!migrateCustomerOrders($legacy),'payment migration repeat safe');
checkOrder(in_array('payment_method',$legacy->query('PRAGMA table_info(customer_orders)')->fetchAll(PDO::FETCH_COLUMN,1),true),'payment column migrated');
$migratedOrder=$legacy->query("SELECT * FROM customer_orders WHERE number='legacy-payment'")->fetch(PDO::FETCH_ASSOC);
checkOrder($migratedOrder['payment_method']==='manager' && $migratedOrder['status']==='confirmed' && (int)$migratedOrder['paid']===1 && (int)$migratedOrder['subtotal']===1000 && $migratedOrder['phone']==='0501234567','migration preserves existing orders');
echo "Payment and delivery coverage: $checks checks passed\n";

$moveInput=$paymentInput;$moveInput['request_key']=bin2hex(random_bytes(24));createCustomerOrder($moveInput);$moveId=(int)$db->query('SELECT max(id) FROM customer_orders')->fetchColumn();$moveRevision=1;
foreach (['ready','new','confirmed','delivered','preparing','cancelled','contacted','shipped','new'] as $status) {
 updateCustomerOrder($moveId,$moveRevision++,'move',['status'=>$status]);$moved=getCustomerOrder($moveId);
 checkOrder($moved['status']===$status && (int)$moved['revision']===$moveRevision,'direct board move '.$status);
 checkOrder(in_array($status,['delivered','cancelled'],true)?$moved['completed_at']!==null:$moved['completed_at']===null,'board move completion timestamp '.$status);
}
rejectOrder(fn()=>updateCustomerOrder($moveId,1,'move',['status'=>'ready']),'stale board revision rejected');
rejectOrder(fn()=>updateCustomerOrder($moveId,$moveRevision,'move',['status'=>'unknown']),'unknown board status rejected');
rejectOrder(fn()=>updateCustomerOrder(1,(int)getCustomerOrder(1)['revision'],'move',['status'=>'new']),'anonymized board move rejected');
$pickupInput=$moveInput;$pickupInput['request_key']=bin2hex(random_bytes(24));$pickupInput['fulfillment']='pickup';$pickupInput['expected_delivery']=0;$pickupInput['expected_total']=$allItems[0]['expected_price'];createCustomerOrder($pickupInput);$pickupMoveId=(int)$db->query('SELECT max(id) FROM customer_orders')->fetchColumn();rejectOrder(fn()=>updateCustomerOrder($pickupMoveId,1,'move',['status'=>'shipped']),'pickup courier board move rejected');
checkOrder(count(array_filter(getCustomerOrder($moveId)['events'],fn($event)=>$event['event_type']==='move' && $event['note']==='Перемещение на доске'))===9,'all board moves audited');
echo "Direct kanban moves: $checks checks passed\n";

$mailCounts=getCustomerOrderMailCounts();checkOrder(array_sum($mailCounts)===(int)$db->query('SELECT count(*) FROM customer_order_mail')->fetchColumn(),'mail overview counts match queue');checkOrder(count(array_filter($mailCounts,'is_int'))===count($mailCounts),'mail counts are integers');echo "Mail overview coverage: $checks checks passed\n";

$viewOrder=getCustomerOrder($moveId);$html=renderCustomerOrderEmail($viewOrder);checkOrder(str_contains($html,'Спасибо за заказ')&&str_contains($html,'Ваш заказ'),'branded receipt rendered');checkOrder(str_contains($html,formatMoney((int)$viewOrder['subtotal']+(int)$viewOrder['delivery_fee'])),'HTML receipt total');checkOrder(!str_contains($html,'var(')&&str_contains($html,'#155d62'),'email tokens compiled to light theme');checkOrder(!str_contains($html,$viewOrder['phone'])&&!str_contains($html,'<script'),'no customer phone or scripts in email');
$unsafeOrder=$viewOrder;$unsafeOrder['items'][0]['name']='<img src=x onerror=alert(1)>';checkOrder(str_contains(renderCustomerOrderEmail($unsafeOrder),'&lt;img')&&!str_contains(renderCustomerOrderEmail($unsafeOrder),'<img'),'email names escaped');
$managerHtml=renderCustomerOrderEmail($viewOrder,'manager',array_replace($mailSettings,['base_url'=>'http://localhost:8080']));checkOrder(str_contains($managerHtml,'Открыть заказ в админке')&&!str_contains($managerHtml,'Ваш заказ')&&!str_contains($managerHtml,$viewOrder['phone']),'manager privacy and link');checkOrder(str_contains(renderCustomerOrderEmail(),'Почта на связи'),'branded SMTP test');
$plain="Тест UTF-8 ₪\nВторая строка";$payload=buildOrderSmtpPayload($mailSettings,'mime@example.test','Тест MIME',$plain,'mime-test',$html);checkOrder(str_contains($payload,'multipart/alternative')&&substr_count($payload,'Content-Transfer-Encoding: base64')===2,'multipart alternatives');preg_match('/boundary="([^"]+)"/',$payload,$boundary);$parts=explode('--'.$boundary[1],$payload);$decoded=[];foreach(array_slice($parts,1,2) as $part){$split=explode("\r\n\r\n",trim($part),2);$decoded[]=base64_decode(preg_replace('/\s+/','',$split[1]),true);}checkOrder($decoded===[$plain,$html],'both UTF-8 alternatives decode exactly');checkOrder(str_ends_with($payload,'--'.$boundary[1]."--\r\n"),'multipart closes correctly');checkOrder(!str_contains(buildOrderSmtpPayload($mailSettings,'mime@example.test','Plain',$plain,'plain-test'),'multipart/alternative'),'legacy plain SMTP preserved');rejectOrder(fn()=>buildOrderSmtpPayload($mailSettings,'mime@example.test',"Bad\r\nHeader",$plain,'id',$html),'MIME header injection blocked');
echo "Branded email coverage: $checks checks passed\n";
