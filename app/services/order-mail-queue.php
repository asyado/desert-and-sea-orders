<?php
declare(strict_types=1);
require_once ROOT.'/app/services/order-email.php';
require_once ROOT.'/app/services/order-email-view.php';
require_once ROOT.'/app/models/order-mail-model.php';
require_once ROOT.'/app/models/customer-orders-model.php';
function runCustomerOrderMailQueue(): int
{
    anonymizeCustomerOrders();
    $settings=getOrderMailSettings();if(!$settings['enabled'])return 0;$processed=0;
    while($processed<20 && ($mail=claimCustomerOrderMail())) {
        $order=getCustomerOrder((int)$mail['order_id']);$kind=$mail['kind'];
        if(!$order || $order['anonymized_at'] || empty($settings[$kind.'_enabled'])) {finishCustomerOrderMail((int)$mail['id'],'suppressed',(int)$mail['attempts'],null);$processed++;continue;}
        $recipient=$kind==='client'?$order['email']:$settings['manager_email'];
        $subject='Заявка '.$order['number'].' получена';
        $body='Заявка '.$order['number']." получена.\nМенеджер свяжется с вами в рабочие часы для подтверждения наличия и времени получения. Оплата при получении.\n";
        if($kind==='client') {
            foreach($order['items'] as $item)$body.=$item['name'].' · '.getProductVariantLabel($item['category'],$item['unit'],$item['grind']).' × '.$item['quantity'].' = '.formatMoney((int)$item['unit_price']*(int)$item['quantity'])."\n";
            $body.='Получение: '.($order['fulfillment']==='pickup'?'самовывоз':'доставка по Эйлату')."\nТовары: ".formatMoney((int)$order['subtotal'])."\nДоставка: ".formatMoney((int)$order['delivery_fee'])."\nИтого: ".formatMoney((int)$order['subtotal']+(int)$order['delivery_fee']);
        } else $body=$order['number']."\n".rtrim($settings['base_url'],'/').'/admin/?section=customer-orders&id='.$order['id'];
        $body.="\nОплата при получении: ".($kind==='client' && $order['payment_method']==='manager'?'Обсужу с менеджером':getCustomerOrderPaymentMethods()[$order['payment_method']]).". Способ оплаты подтвердит менеджер.";
        try {sendOrderSmtpMessage($settings,$recipient,$subject,$body,'order-'.$order['number'].'-'.$kind,renderCustomerOrderEmail($order,$kind,$settings));finishCustomerOrderMail((int)$mail['id'],'sent',(int)$mail['attempts']+1,null);}
        catch(Throwable $error){$code=preg_match('/^SMTP_[A-Z_0-9]+$/D',$error->getMessage())?$error->getMessage():'SMTP_CONFIGURATION';finishCustomerOrderMail((int)$mail['id'],(int)$mail['attempts']>=4?'failed':'pending',(int)$mail['attempts']+1,$code);}
        $processed++;
    }
    return $processed;
}
