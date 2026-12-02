<?php
declare(strict_types=1);
require_once ROOT.'/app/services/order-email.php';
require_once ROOT.'/app/services/order-email-view.php';
require_once ROOT.'/app/models/order-mail-model.php';
function showAdminOrderMail(bool $post): void
{
    $values=getOrderMailSettings();$errors=[];
    $revisions=getSettingRevisions(['order_smtp'=>true]);$revision=(int)($revisions['order_smtp']??0);
    if($post) {
        try {
            if(($_GET['action']??'')==='test') {
                if(time()-(int)($_SESSION['smtp_test_at']??0)<30)throw new InvalidArgumentException('Подождите 30 секунд между тестами.');
                $_SESSION['smtp_test_at']=time();
                sendOrderSmtpMessage($values,postText('test_email'),'Проверка SMTP DESERT & SEA','Тестовое письмо. Данных покупателей нет.','test-'.bin2hex(random_bytes(12)),renderCustomerOrderEmail());
                $_SESSION['flash']='SMTP принял тестовое письмо. Проверьте почтовый ящик.';
            } else {
                $input=validateOrderSmtpSettings($_POST);
                saveOrderMailSettings($input,(int)($_POST['revision']??0),postPassword('smtp_password'),!empty($_POST['remove_password']));
                $_SESSION['flash']='Настройки SMTP сохранены.';
            }
            redirectTo('admin/?section=order-mail');
        }catch(DomainException $error){http_response_code(409);$errors['_global']=$error->getMessage();}
        catch(InvalidArgumentException $error){http_response_code(422);$errors['_global']=$error->getMessage();}
        catch(Throwable $error){http_response_code(422);$errors['_global']='SMTP не принял письмо или секрет недоступен. Проверьте настройки. Заказы сохранены.';}
    }
    $testError=$post && ($_GET['action']??'')==='test'?($errors['_global']??''):'';
    $testRecipient=$post && ($_GET['action']??'')==='test'?postText('test_email'):($values['manager_email']?:$values['from']);
    $fields=[];
    foreach(['host'=>'SMTP host','port'=>'Порт','username'=>'Логин SMTP','from'=>'Email отправителя','from_name'=>'Имя отправителя','reply_to'=>'Reply-To (необязательно)','manager_email'=>'Email менеджера','timeout'=>'Таймаут, секунд','base_url'=>'URL сайта для ссылки менеджеру'] as $key=>$label)$fields[$key]=['label'=>$label,'type'=>in_array($key,['port','timeout'],true)?'number':'text'];
    $settings=getSettings();$mailCounts=getCustomerOrderMailCounts();
    $isLocalMailpit=getenv('DS_ENV')==='local' && $values['host']==='mailpit' && $values['preset']==='mailpit';
    $overview=['contact_email'=>$settings['email']??'','sender'=>$values['from'],'mode'=>!$values['enabled']?'Отправка выключена':($isLocalMailpit?'Локальный Mailpit':'SMTP: '.$values['host'].':'.$values['port']),'client_enabled'=>$values['enabled']&&$values['client_enabled'],'manager_enabled'=>$values['enabled']&&$values['manager_enabled'],'manager_email'=>$values['manager_email'],'pending'=>($mailCounts['pending']??0)+($mailCounts['sending']??0),'failed'=>$mailCounts['failed']??0,'sent'=>$mailCounts['sent']??0];
    $preparedFields=prepareAdminFields($fields,$values,[]);
    $connectionFields=array_values(array_filter($preparedFields,fn($field)=>in_array($field['key'],['host','port','username','from','from_name'],true)));
    $advancedFields=array_values(array_filter($preparedFields,fn($field)=>in_array($field['key'],['reply_to','timeout','base_url'],true)));
    renderAdminPage('order-mail',['testError'=>$testError,'testRecipient'=>$testRecipient,'overview'=>$overview,'isLocalMailpit'=>$isLocalMailpit,'title'=>'Почта SMTP','section'=>'order-mail','values'=>$values,'connectionFields'=>$connectionFields,'advancedFields'=>$advancedFields,'revision'=>$revision,'hasSecret'=>getenv('DS_SMTP_PASSWORD')!==false||is_file(getStoragePath().'/order-smtp.secret'),'errors'=>$testError?[]:$errors]);
}
