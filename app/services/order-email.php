<?php
declare(strict_types=1);
function getOrderMailSettings(): array
{
    return (getSettings()['order_smtp']??[])+['enabled'=>false,'client_enabled'=>true,'manager_enabled'=>false,'manager_email'=>'','preset'=>'mailpit','host'=>'mailpit','port'=>1025,'tls'=>'none','username'=>'','from'=>'orders@example.test','from_name'=>'DESERT & SEA','reply_to'=>'','timeout'=>10,'base_url'=>'','revision'=>1];
}
function getOrderSecretKey(): string
{
    $configured=getenv('DS_SMTP_KEY');
    if($configured) { $key=base64_decode($configured,true);if($key===false||strlen($key)!==32)throw new RuntimeException('Invalid SMTP key configuration');return $key; }
    if(getenv('DS_ENV')==='production')throw new RuntimeException('DS_SMTP_KEY is required in production');
    $path=getStoragePath().'/order-secret.key';
    if(!is_file($path)) {
        $handle=@fopen($path,'x');
        if($handle) { chmod($path,0600);fwrite($handle,random_bytes(32));fclose($handle); }
    }
    $key=file_get_contents($path);
    if(strlen($key)!==32)throw new RuntimeException('Cannot load SMTP key');
    return $key;
}
function getOrderSmtpPassword(): string
{
    if(getenv('DS_SMTP_PASSWORD')!==false)return getenv('DS_SMTP_PASSWORD');
    $path=getStoragePath().'/order-smtp.secret';
    if(!is_file($path))return '';
    $raw=file_get_contents($path);$nonce=substr($raw,0,SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    $value=sodium_crypto_secretbox_open(substr($raw,SODIUM_CRYPTO_SECRETBOX_NONCEBYTES),$nonce,getOrderSecretKey());
    if($value===false)throw new RuntimeException('Cannot decrypt SMTP password');
    return $value;
}
function saveOrderSmtpPassword(string $password,bool $remove): void
{
    $path=getStoragePath().'/order-smtp.secret';
    if($remove) { if(is_file($path)&&!unlink($path))throw new RuntimeException('Cannot remove SMTP secret');return; }
    if($password==='')return;
    if(strlen($password)>1000 || preg_match('/[\r\n\x00]/',$password))throw new InvalidArgumentException('Проверьте пароль SMTP.');
    $nonce=random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    $temp=$path.'.'.bin2hex(random_bytes(4));
    file_put_contents($temp,$nonce.sodium_crypto_secretbox($password,$nonce,getOrderSecretKey()),LOCK_EX);chmod($temp,0600);
    if(!rename($temp,$path))throw new RuntimeException('Cannot save SMTP secret');
}
function validateOrderSmtpSettings(array $input): array
{
    $values=[];
    foreach(['preset','host','tls','username','from','from_name','reply_to','manager_email','base_url'] as $key) {
        $values[$key]=is_string($input[$key]??null)?trim($input[$key]):'';
        if(strlen($values[$key])>254 || preg_match('/[\x00-\x1f]/',$values[$key]))throw new InvalidArgumentException('Проверьте поля SMTP.');
    }
    if(!in_array($values['preset'],['mailpit','gmail','custom'],true))throw new InvalidArgumentException('Выберите пресет.');
    $values['port']=filter_var($input['port']??0,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>65535]]);
    $values['timeout']=filter_var($input['timeout']??10,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>30]]);
    if(!$values['port']||!$values['timeout']||!in_array($values['tls'],['none','starttls','tls'],true))throw new InvalidArgumentException('Проверьте порт, TLS и таймаут.');
    if(!preg_match('/^[a-zA-Z0-9.-]+$/D',$values['host']))throw new InvalidArgumentException('Проверьте SMTP host.');
    foreach(['from','reply_to','manager_email'] as $key)if(($key==='from'||$values[$key]!=='')&&!filter_var($values[$key],FILTER_VALIDATE_EMAIL))throw new InvalidArgumentException('Проверьте email SMTP.');
    foreach(['enabled','client_enabled','manager_enabled'] as $key)$values[$key]=!empty($input[$key]);
    if($values['manager_enabled']&&($values['manager_email']===''||!filter_var($values['base_url'],FILTER_VALIDATE_URL)))throw new InvalidArgumentException('Для письма менеджеру нужны email и URL сайта.');
    if($values['base_url']!==''&&!preg_match('~^https?://[^\s]+$~D',$values['base_url']))throw new InvalidArgumentException('Проверьте URL сайта.');
    if($values['tls']==='none'&&($values['host']!=='mailpit'||getenv('DS_ENV')==='production'||$values['username']!==''))throw new InvalidArgumentException('Без TLS допустим только локальный Mailpit без пароля.');
    if(getenv('DS_ENV')==='production') {
        if($values['preset']==='mailpit')throw new InvalidArgumentException('Mailpit запрещён в production.');
        $allowed=array_filter(explode(',',getenv('DS_SMTP_ALLOWED_HOSTS')?:''));
        if(!in_array($values['host'],$allowed,true))throw new InvalidArgumentException('Оператор должен разрешить SMTP host через DS_SMTP_ALLOWED_HOSTS.');
    }
    return $values;
}
function buildOrderSmtpPayload(array $settings,string $recipient,string $subject,string $body,string $messageId,?string $html = null): string
{
    if(!filter_var($recipient,FILTER_VALIDATE_EMAIL)||preg_match('/[\r\n]/',$subject.$messageId))throw new InvalidArgumentException('Проверьте адрес письма.');
    $fromName='=?UTF-8?B?'.base64_encode($settings['from_name']).'?=';
    $headers=['Date: '.gmdate('r'),'From: '.$fromName.' <'.$settings['from'].'>','To: <'.$recipient.'>','Subject: =?UTF-8?B?'.base64_encode($subject).'?=','Message-ID: <'.$messageId.'@'.substr(strrchr($settings['from'],'@'),1).'>','MIME-Version: 1.0'];
    if($settings['reply_to']!=='')$headers[]='Reply-To: <'.$settings['reply_to'].'>';
    if($html===null) {
        $headers[]='Content-Type: text/plain; charset=UTF-8';$headers[]='Content-Transfer-Encoding: base64';
        return implode("\r\n",$headers)."\r\n\r\n".chunk_split(base64_encode($body),76,"\r\n");
    }
    $boundary='desert-sea-'.bin2hex(random_bytes(16));
    $headers[]='Content-Type: multipart/alternative; boundary="'.$boundary.'"';
    $payload=implode("\r\n",$headers)."\r\n\r\n";
    foreach(['plain'=>$body,'html'=>$html] as $type=>$content) {
        $payload.='--'.$boundary."\r\nContent-Type: text/".$type."; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n".chunk_split(base64_encode($content),76,"\r\n");
    }
    return $payload.'--'.$boundary."--\r\n";
}

function sendOrderSmtpMessage(array $settings,string $recipient,string $subject,string $body,string $messageId,?string $html = null): void
{
    $settings=validateOrderSmtpSettings($settings);
    if(!filter_var($recipient,FILTER_VALIDATE_EMAIL)||preg_match('/[\r\n]/',$subject.$messageId))throw new InvalidArgumentException('Проверьте адрес письма.');
    if(!$settings['enabled'])throw new RuntimeException('SMTP_DISABLED');
    $payload=buildOrderSmtpPayload($settings,$recipient,$subject,$body,$messageId,$html);
    $stream=fopen('php://temp','r+');fwrite($stream,$payload);rewind($stream);
    $curl=curl_init(($settings['tls']==='tls'?'smtps':'smtp').'://'.$settings['host'].':'.$settings['port']);
    try {
        curl_setopt_array($curl,[CURLOPT_PROTOCOLS=>CURLPROTO_SMTP|CURLPROTO_SMTPS,CURLOPT_UPLOAD=>true,CURLOPT_INFILE=>$stream,CURLOPT_INFILESIZE=>strlen($payload),CURLOPT_MAIL_FROM=>'<'.$settings['from'].'>',CURLOPT_MAIL_RCPT=>['<'.$recipient.'>'],CURLOPT_CONNECTTIMEOUT=>$settings['timeout'],CURLOPT_TIMEOUT=>$settings['timeout'],CURLOPT_RETURNTRANSFER=>true,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2]);
        if($settings['tls']==='starttls')curl_setopt($curl,CURLOPT_USE_SSL,CURLUSESSL_ALL);
        if($settings['username']!=='') {curl_setopt($curl,CURLOPT_USERNAME,$settings['username']);curl_setopt($curl,CURLOPT_PASSWORD,getOrderSmtpPassword());}
        if(curl_exec($curl)===false)throw new RuntimeException('SMTP_TRANSPORT_'.curl_errno($curl));
        if(curl_getinfo($curl,CURLINFO_RESPONSE_CODE)>=400)throw new RuntimeException('SMTP_REJECTED');
    }finally{curl_close($curl);fclose($stream);}
}
