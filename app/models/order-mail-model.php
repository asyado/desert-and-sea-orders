<?php
declare(strict_types=1);
function saveOrderMailSettings(array $values,int $revision,string $password,bool $remove): void
{
    $database=getDatabase();$database->beginTransaction();
    try {
        $query=$database->prepare('SELECT revision FROM settings WHERE name=?');$query->execute(['order_smtp']);$current=$query->fetchColumn();
        if((int)$current!==$revision)throw new DomainException('Почтовые настройки изменены в другой вкладке.');
        saveOrderSmtpPassword($password,$remove);
        $database->prepare('INSERT INTO settings(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value,revision=revision+1')->execute(['order_smtp',json_encode($values,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
        $database->prepare('INSERT INTO settings(name,value) VALUES(?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value,revision=revision+1')->execute(['order_manager_email_enabled',json_encode($values['enabled']&&$values['manager_enabled'])]);
        $database->commit();
    }catch(Throwable $error){$database->rollBack();throw $error;}
}
function claimCustomerOrderMail(): ?array
{
    $database=getDatabase();$database->exec('BEGIN IMMEDIATE');
    try {
        $now=gmdate('Y-m-d H:i:s');
        $database->prepare("UPDATE customer_order_mail SET state='pending' WHERE state='sending' AND next_attempt_at<?")->execute([$now]);
        $query=$database->prepare("SELECT m.* FROM customer_order_mail m JOIN customer_orders o ON o.id=m.order_id WHERE m.state='pending' AND m.next_attempt_at<=? AND o.anonymized_at IS NULL ORDER BY m.id LIMIT 1");$query->execute([$now]);$mail=$query->fetch();
        if($mail)$database->prepare("UPDATE customer_order_mail SET state='sending',attempts=attempts+1,next_attempt_at=? WHERE id=?")->execute([gmdate('Y-m-d H:i:s',time()+300),$mail['id']]);
        $database->exec('COMMIT');return $mail?:null;
    }catch(Throwable $error){$database->exec('ROLLBACK');throw $error;}
}
function finishCustomerOrderMail(int $id,string $state,int $attempts,?string $error): void
{
    getDatabase()->prepare('UPDATE customer_order_mail SET state=?,sent_at=?,error_code=?,next_attempt_at=? WHERE id=? AND state=\'sending\'')->execute([$state,$state==='sent'?gmdate('Y-m-d H:i:s'):null,$error,gmdate('Y-m-d H:i:s',time()+min(86400,60*(2**$attempts))),$id]);
}
function getCustomerOrderRetentionDeadline(string $completed): DateTimeImmutable
{
    $local=(new DateTimeImmutable($completed,new DateTimeZone('UTC')))->setTimezone(new DateTimeZone('Asia/Jerusalem'));
    $target=$local->modify('first day of this month')->modify('+2 months');
    return $target->setDate((int)$target->format('Y'),(int)$target->format('m'),min((int)$local->format('d'),(int)$target->format('t')));
}
function anonymizeCustomerOrders(?DateTimeImmutable $now=null): int
{
    $now??=new DateTimeImmutable('now',new DateTimeZone('UTC'));$count=0;$database=getDatabase();$database->exec('BEGIN IMMEDIATE');
    try {
        $rows=$database->query('SELECT id,completed_at FROM customer_orders WHERE completed_at IS NOT NULL AND anonymized_at IS NULL')->fetchAll();
        foreach($rows as $row) {
            if(getCustomerOrderRetentionDeadline($row['completed_at'])>$now)continue;
            $database->prepare("UPDATE customer_orders SET first_name='',last_name='',phone='',email='',city='',street='',house='',apartment='',entrance='',floor='',customer_note='',cancel_reason=NULL,next_contact_at=NULL,request_key=NULL,request_hash=NULL,anonymized_at=?,revision=revision+1 WHERE id=?")->execute([$now->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s'),$row['id']]);
            $database->prepare("UPDATE customer_order_events SET note=NULL,actor_id=NULL WHERE order_id=?")->execute([$row['id']]);
            $database->prepare("UPDATE customer_order_mail SET state='suppressed',error_code=NULL WHERE order_id=?")->execute([$row['id']]);
            $count++;
        }
        $database->exec('COMMIT');return $count;
    }catch(Throwable $error){$database->exec('ROLLBACK');throw $error;}
}
function pruneCustomerOrderBackups(?int $now=null): int
{
    $now??=time();$base=realpath(getStoragePath().'/backups');if(!$base)return 0;$count=0;
    foreach(glob($base.'/*',GLOB_ONLYDIR)?:[] as $directory) {
        if(is_link($directory)||!preg_match('/^\d{8}-\d{6}-[a-f0-9]{8}$/D',basename($directory)))continue;
        if(filemtime($directory)>=$now-30*86400)continue;
        $resolved=realpath($directory);if(!$resolved||dirname($resolved)!==$base)throw new RuntimeException('Unsafe backup path');
        $iterator=new RecursiveIteratorIterator(new RecursiveDirectoryIterator($resolved,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST);
        foreach($iterator as $file)if($file->isLink())throw new RuntimeException('Symlink in backup');
        foreach($iterator as $file) {if($file->isDir())rmdir($file->getPathname());else unlink($file->getPathname());}
        rmdir($resolved);$count++;
    }
    return $count;
}

function getCustomerOrderMailCounts(): array
{
    return array_map('intval',array_column(getDatabase()->query('SELECT state,count(*) AS count FROM customer_order_mail GROUP BY state')->fetchAll(),'count','state'));
}
