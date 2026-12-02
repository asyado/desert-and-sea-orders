<?php
declare(strict_types=1);
function renderCustomerOrderEmail(?array $order = null,string $kind = 'client',array $settings = []): string
{
    $receipt=['title'=>'Почта на связи','intro'=>'Это тестовое письмо с сайта DESERT & SEA. Если вы его видите, письмо дошло до этого ящика.','number'=>'','items'=>[],'link'=>'','note'=>'Тестовое сообщение. Данных покупателей здесь нет.'];
    if ($order) {
        $receipt['number']=$order['number'];
        if ($kind==='manager') {
            $receipt['title']='Новый заказ';
            $receipt['intro']='В админке появилась новая заявка. Откройте заказ, чтобы посмотреть состав и связаться с покупателем.';
            $base=rtrim((string)($settings['base_url']??''),'/');
            if (preg_match('~^https?://[^\s]+$~D',$base)) $receipt['link']=$base.'/admin/?section=customer-orders&id='.(int)$order['id'];
            $receipt['note']='Контакты и адрес покупателя доступны только в защищённой карточке заказа.';
        } else {
            $receipt['title']='Спасибо за заказ';
            $receipt['intro']='Мы получили вашу заявку. Менеджер свяжется с вами в рабочие часы, чтобы подтвердить наличие и договориться о получении.';
            foreach($order['items'] as $item) $receipt['items'][]=['name'=>$item['name'],'variant'=>getProductVariantLabel($item['category'],$item['unit'],$item['grind']),'quantity'=>(int)$item['quantity'],'total'=>formatMoney((int)$item['unit_price']*(int)$item['quantity'])];
            $receipt+=['subtotal'=>formatMoney((int)$order['subtotal']),'delivery'=>formatMoney((int)$order['delivery_fee']),'total'=>formatMoney((int)$order['subtotal']+(int)$order['delivery_fee']),'fulfillment'=>$order['fulfillment']==='pickup'?'Самовывоз из кофейни':'Доставка по Эйлату','payment'=>$order['payment_method']==='manager'?'Обсужу с менеджером':getCustomerOrderPaymentMethods()[$order['payment_method']]];
            $receipt['note']='Наличие, время и способ оплаты подтвердит менеджер.';
        }
    }
    $emailCss=file_get_contents(ROOT.'/assets/build/order-email.css');
    if($emailCss===false || str_contains($emailCss,'var('))throw new RuntimeException('Email styles must be built.');
    ob_start();
    try { require ROOT.'/templates/email/order-receipt.tpl'; return ob_get_clean(); }
    catch(Throwable $error){ob_end_clean();throw $error;}
}
