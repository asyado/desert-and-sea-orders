<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require dirname(__DIR__).'/app/core/bootstrap.php';
if(!canOrderDemoProducts())throw new RuntimeException('Live test requires explicit local environment');
require ROOT.'/app/services/auth.php';
require ROOT.'/app/services/order-email.php';
require ROOT.'/app/models/customer-orders-model.php';
$stateFile=ROOT.'/tests/.runtime/local-order-cycle-session.json';
$_SERVER['SCRIPT_NAME']='/index.php';
if(in_array('--cleanup',$argv,true)) {
    if(!is_file($stateFile)){echo "No temporary test session.\n";exit;}
    $state=json_decode(file_get_contents($stateFile),true,512,JSON_THROW_ON_ERROR);
    if(($state['owner']??'')!=='local-order-cycle-test')throw new RuntimeException('Unknown session owner');
    session_id($state['cookie']['value']);startAdminSession();$_SESSION=[];session_destroy();unlink($stateFile);
    echo "Temporary local test session revoked.\n";exit;
}
if(is_file($stateFile))throw new RuntimeException('Previous test session exists; clean up first');
$settings=getOrderMailSettings();
if(!$settings['enabled']||!$settings['client_enabled']||$settings['host']!=='mailpit'||(int)$settings['port']!==1025||$settings['tls']!=='none')throw new RuntimeException('Test requires enabled local Mailpit SMTP and client notifications');
$admin=getAdministrator();if(!$admin)throw new RuntimeException('No existing administrator');
$scheduled=null;
foreach(range(1,30) as $offset) {
    $date=(new DateTimeImmutable('today'))->modify('+'.$offset.' days');$hours=null;
    foreach(getOpeningHours() as $row)if((int)$row['weekday']===(int)$date->format('w'))$hours=$row;
    foreach(getUpcomingExceptions() as $row)if($row['date']<=$date->format('Y-m-d')&&($row['end_date']?:$row['date'])>=$date->format('Y-m-d'))$hours=$row;
    if(!$hours||$hours['closed'])continue;
    $candidate=$date->format('Y-m-d').'T'.$hours['opens'];
    if(isCustomerReceivingTimeValid($candidate)){$scheduled=$candidate;break;}
}
if(!$scheduled)throw new RuntimeException('No opening found in the next 30 days');
startAdminSession();
$_SESSION=['csrf'=>bin2hex(random_bytes(32)),'admin_id'=>(int)$admin['id'],'version'=>(int)$admin['version'],'last_seen'=>time(),'signed_in'=>time()];
$state=['owner'=>'local-order-cycle-test','marker'=>bin2hex(random_bytes(4)),'scheduled'=>$scheduled,'cookie'=>['name'=>session_name(),'value'=>session_id(),'domain'=>'localhost','path'=>'/admin','httpOnly'=>true,'secure'=>false,'sameSite'=>'Strict']];
session_write_close();file_put_contents($stateFile,json_encode($state,JSON_THROW_ON_ERROR),LOCK_EX);chmod($stateFile,0600);
echo "Local Mailpit verified; temporary test session prepared.\n";
