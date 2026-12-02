<?php
declare(strict_types=1);
function validateCustomerOrderContacts(array $input): array
{
    $values = []; $errors = [];
    foreach (['first_name'=>80,'last_name'=>80,'phone'=>30,'email'=>254,'fulfillment'=>10,'street'=>160,'house'=>30,'apartment'=>30,'entrance'=>30,'floor'=>30,'customer_note'=>1000] as $key=>$limit) {
        $raw = $input[$key] ?? '';
        $values[$key] = is_string($raw) ? trim(str_replace(["\r\n","\r"],"\n",$raw)) : '';
        if (mb_strlen($values[$key]) > $limit || ($key !== 'customer_note' && preg_match('/[\x00-\x1f]/u',$values[$key]))) $errors[$key]='Проверьте длину и формат поля.';
    }
    foreach (['first_name','phone'] as $key) if ($values[$key]==='') $errors[$key]='Заполните поле.';
    $phone = preg_replace('/[\s()\-]/','',$values['phone']);
    if (!preg_match('/^(?:0[2-9]\d{7,8}|\+972[2-9]\d{7,8})$/D',$phone)) $errors['phone']='Укажите израильский телефон, например 0501234567 или +972501234567.';
    $values['phone']=$phone;
    if ($values['email']!=='' && !filter_var($values['email'],FILTER_VALIDATE_EMAIL)) $errors['email']='Проверьте email.';
    if (!in_array($values['fulfillment'],['delivery','pickup'],true)) $errors['fulfillment']='Выберите способ получения.';
    $values['payment_method']=$input['payment_method']??'manager';
    if (!is_string($values['payment_method']) || !array_key_exists($values['payment_method'],getCustomerOrderPaymentMethods())) { $errors['payment_method']='Выберите способ оплаты.'; $values['payment_method']='manager'; }
    $values['city']=$values['fulfillment']==='delivery' ? 'Эйлат' : '';
    if ($values['fulfillment']==='delivery') {
        foreach (['street','house'] as $key) if ($values[$key]==='') $errors[$key]='Укажите адрес доставки.';

        if (isset($input['city']) && $input['city']!=='Эйлат') $errors['city']='Доставка только по Эйлату.';
    } else foreach (['street','house','apartment','entrance','floor'] as $key) $values[$key]='';
    return [$values,$errors];
}
