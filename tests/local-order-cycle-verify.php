<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require dirname(__DIR__).'/app/core/bootstrap.php';
if(!canOrderDemoProducts())throw new RuntimeException('Local verification only');
require ROOT.'/app/models/customer-orders-model.php';
$report=json_decode(file_get_contents(ROOT.'/docs/modules/local-order-cycle-audit.json'),true,512,JSON_THROW_ON_ERROR);
$verified=[];
foreach($report['orders'] as $expected) {
    $order=getCustomerOrder((int)$expected['id']);
    if(!$order||$order['number']!==$expected['number']||$order['status']!=='delivered'||!(int)$order['paid']||!$order['completed_at'])throw new RuntimeException('Completion not persisted');
    if((int)$order['subtotal']!==$expected['subtotal']||(int)$order['delivery_fee']!==$expected['deliveryFee']||$order['fulfillment']!==$expected['fulfillment'])throw new RuntimeException('Amounts or fulfillment not persisted');
    if($order['payment_method']!==$expected['paymentMethod'])throw new RuntimeException('Payment preference not persisted');
    if(count($order['items'])!==2||array_sum(array_map(fn($item)=>(int)$item['unit_price']*(int)$item['quantity'],$order['items']))!==$expected['subtotal'])throw new RuntimeException('Wrong item snapshots');
    $path=['new'];foreach($order['events'] as $event)if($event['event_type']==='status')$path[]=$event['to_status'];
    if($path!==$expected['path'])throw new RuntimeException('Status history mismatch');
    if(!isCustomerReceivingTimeValid(convertCustomerOrderUtcTime($order['scheduled_at'])))throw new RuntimeException('Scheduled outside opening hours');
    if($order['fulfillment']==='pickup')foreach(['city','street','house','apartment','entrance','floor'] as $field)if($order[$field]!=='')throw new RuntimeException('Pickup retains address');
    $clientMail=array_values(array_filter($order['mail'],fn($mail)=>$mail['kind']==='client'));
    if(count($clientMail)!==1||$clientMail[0]['state']!=='sent'||(int)$clientMail[0]['attempts']!==1)throw new RuntimeException('Mail queue not sent exactly once');
    $query=getDatabase()->prepare('SELECT count(*) FROM customer_order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=? AND p.demo_price=1');$query->execute([$order['id']]);
    if((int)$query->fetchColumn()!==2)throw new RuntimeException('Demo flags were changed');
    $verified[]=['number'=>$order['number'],'fulfillment'=>$order['fulfillment'],'status'=>$order['status'],'revision'=>(int)$order['revision'],'historyVerified'=>true,'snapshotVerified'=>true,'mailState'=>'sent','attempts'=>1];
}
if(is_file(ROOT.'/tests/.runtime/local-order-cycle-session.json'))throw new RuntimeException('Temporary session not cleaned');
echo json_encode(['integrity'=>getDatabase()->query('PRAGMA integrity_check')->fetchColumn(),'verified'=>$verified,'temporarySessionRemoved'=>true],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)."\n";
