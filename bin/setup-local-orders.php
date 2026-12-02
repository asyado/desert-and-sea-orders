<?php
if(PHP_SAPI!=='cli')exit;
require dirname(__DIR__).'/app/core/bootstrap.php';
require ROOT.'/app/services/order-email.php';require ROOT.'/app/models/order-mail-model.php';
if(getenv('DS_ENV')==='production')throw new RuntimeException('Local setup only');
$db=getDatabase();$query=$db->prepare('SELECT 1 FROM settings WHERE name=?');$query->execute(['order_smtp']);
if(!$query->fetchColumn()){$mail=getOrderMailSettings();$mail['enabled']=true;saveOrderMailSettings(validateOrderSmtpSettings($mail),0,'',false);}
$db->prepare('UPDATE settings SET value=?,revision=revision+1 WHERE name=?')->execute(['true','orders_enabled']);
echo "Local checkout enabled; demo products require explicit DS_ENV=local.\n";
