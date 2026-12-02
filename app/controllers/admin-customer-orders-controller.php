<?php
declare(strict_types=1);
require_once ROOT.'/app/models/customer-orders-model.php';
require_once ROOT.'/app/validators/customer-orders-validator.php';
function formatCustomerOrderTime(?string $utc): string
{
    return $utc?(new DateTimeImmutable($utc,new DateTimeZone('UTC')))->setTimezone(new DateTimeZone('Asia/Jerusalem'))->format('d.m.Y H:i'):'';
}
function prepareCustomerOrderView(array $order): array
{
    $order['scheduled_at']=convertCustomerOrderUtcTime($order['scheduled_at']);
    $order['next_contact_at']=convertCustomerOrderUtcTime($order['next_contact_at']);
    foreach ($order['items'] ?? [] as $index => $item) $order['items'][$index]['variant_label'] = getProductVariantLabel($item['category'], $item['unit'], $item['grind']);
    $order['payment_short_label']=['cash'=>'Наличные','card'=>'Карта','manager'=>'Уточнить оплату'][$order['payment_method']];
    $order['payment_label']=getCustomerOrderPaymentMethods()[$order['payment_method']];
    $order['customer_label'] = trim($order['first_name'] . ' ' . $order['last_name']) ?: 'Покупатель';
    $order['initials'] = mb_strtoupper(mb_substr($order['first_name'], 0, 1) . mb_substr($order['last_name'] ?: mb_substr($order['first_name'], 1), 0, 1)) ?: '—';
    $order['transition_options'] = getCustomerOrderTransitionOptions($order);
    $order['move_options']=getCustomerOrderStatuses();
    unset($order['move_options'][$order['status']]);
    if ($order['fulfillment']==='pickup') unset($order['move_options']['shipped']);
    $order['next_status'] = array_key_first($order['transition_options']) ?? '';
    $order['status_label'] = getCustomerOrderStatuses()[$order['status']];
    if ($order['status'] === 'delivered') $order['status_label'] = $order['fulfillment'] === 'pickup' ? 'Выдан' : 'Доставлен';
    if ($order['status'] === 'ready') $order['status_label'] = $order['fulfillment'] === 'pickup' ? 'Готов к выдаче' : 'Готов к отправке';
    $order['created_label']=formatCustomerOrderTime($order['created_at']);
    $order['created_short'] = substr($order['created_label'], 0, 5) . ' · ' . substr($order['created_label'], 11, 5);
    $order['total']=(int)$order['subtotal']+(int)$order['delivery_fee'];
    $order['age_days']=(int)floor((time()-strtotime($order['created_at'].' UTC'))/86400);
    foreach($order['events']??[] as $index=>$event) {
        $order['events'][$index]['date_label']=formatCustomerOrderTime($event['created_at']);
        $order['events'][$index]['details_label']=json_encode(json_decode($event['details'],true),JSON_UNESCAPED_UNICODE|JSON_PRETTY_PRINT);
    }
    return $order;
}
function showAdminCustomerOrders(bool $post): void
{
    $action=is_string($_GET['action']??null)?$_GET['action']:'';
    if($action==='counts') {header('Content-Type: application/json; charset=UTF-8');echo json_encode(['success'=>true,'data'=>getCustomerOrderCounts()]);return;}
    $id=max(0,(int)($_GET['id']??0));$errors=[];
    $json=str_contains($_SERVER['HTTP_ACCEPT']??'','application/json');
    if ($post && $action==='search') {
        $saved=[]; foreach(['status','fulfillment','q','from','to','view','sort'] as $key) $saved[$key]=postText($key);
        $_SESSION['customer_order_filters']=$saved; redirectTo('admin/?section=customer-orders&view=' . ($saved['view'] === 'list' ? 'list' : 'board'));
    }
    if($post) {
        try {
            if($action==='settings')saveCustomerOrderSettings($_POST);
            else {
                $input=$_POST;
                if(isset($input['items_json'])) { if(!is_string($input['items_json'])||strlen($input['items_json'])>32768)throw new InvalidArgumentException('Проверьте состав заказа.'); $input['items']=json_decode($input['items_json'],true,32,JSON_THROW_ON_ERROR); }
                if(isset($input['expected_total']))$input['expected_total']=(int)$input['expected_total'];
                updateCustomerOrder($id,(int)($_POST['revision']??0),$action,$input);
            }
            if($json) { header('Content-Type: application/json; charset=UTF-8'); echo json_encode(['success'=>true,'data'=>['id'=>$id,'revision'=>$id?(int)getCustomerOrder($id)['revision']:null,'counts'=>getCustomerOrderCounts()]]); return; }
            $_SESSION['flash']='Изменения сохранены. Проверьте итог и согласование.';
            redirectTo('admin/?section=customer-orders'.($id?'&id='.$id:'').(($_GET['embedded']??'')==='1'?'&embedded=1':''));
        }catch(DomainException $error){http_response_code(409);$errors['_global']=$error->getMessage();}
        catch(InvalidArgumentException|JsonException $error){http_response_code(422);$errors['_global']=$error instanceof JsonException?'Проверьте состав заказа.':$error->getMessage();}
    }
    if($json && $errors) { header('Content-Type: application/json; charset=UTF-8'); echo json_encode(['success'=>false,'errors'=>$errors],JSON_UNESCAPED_UNICODE); return; }
    $statuses=getCustomerOrderStatuses();
    if($id) {
        $order=getCustomerOrder($id);
        if(!$order){http_response_code(404);renderAdminPage('message',['title'=>'Заказ не найден','message'=>'Выберите заказ в списке.']);return;}
        $catalog=array_values(array_filter(getPublicCatalog(),fn($row)=>$row['available']&&(!$row['demo_price']||canOrderDemoProducts())));
        $offers=[];
        foreach($catalog as $product)foreach(getProductOffers($product) as $offer)$offers[]=['id'=>(int)$product['id'],'weight'=>$offer['weight'],'price'=>$offer['price'],'category'=>$product['category'],'label'=>$product['name'].' · '.$offer['label'].' · '.formatMoney($offer['price'])];
        $fields=[];
        foreach(['first_name'=>'Имя','last_name'=>'Фамилия','phone'=>'Телефон','email'=>'Email','street'=>'Улица','house'=>'Дом','apartment'=>'Квартира','entrance'=>'Подъезд','floor'=>'Этаж','customer_note'=>'Комментарий покупателя'] as $key=>$label)$fields[$key]=['label'=>$label,'type'=>$key==='customer_note'?'textarea':($key==='email'?'email':'text')];
        $fields['payment_method']=['label'=>'Способ оплаты при получении','type'=>'select','options'=>getCustomerOrderPaymentMethods()];
        renderAdminPage('customer-order',['title'=>$order['number'],'section'=>'customer-orders','order'=>prepareCustomerOrderView($order),'statuses'=>$statuses,'offers'=>$offers,'fields'=>prepareAdminFields($fields,$post?array_replace($order,$_POST):$order,[]),'errors'=>$errors]);return;
    }
    $filters=[];foreach(['status','fulfillment','q','from','to','page','view','sort'] as $key)$filters[$key]=is_string($_GET[$key]??null)?$_GET[$key]:'';
    foreach ($_SESSION['customer_order_filters']??[] as $key=>$value) if(!isset($_GET[$key])) $filters[$key]=$value;
    $filters['view'] = ($_GET['view'] ?? '') === 'list' ? 'list' : 'board';
    $filters['status']=$filters['status']?: ($filters['view']==='board'?'all':'active');$filters['page']=$filters['page']?:1;
    $filters['sort']=in_array($filters['sort'],['oldest','newest'],true)?$filters['sort']:($filters['view']==='board'?'oldest':'newest');
    $listing=listCustomerOrders($filters);$listing['rows']=array_map('prepareCustomerOrderView',$listing['rows']);
    $settings=getSettings();$revisions=getSettingRevisions(array_fill_keys(['orders_enabled','order_delivery_threshold','order_delivery_rate'],true));
    renderAdminPage('customer-orders',['title'=>'Заказы покупателей','section'=>'customer-orders','listing'=>$listing,'filters'=>$filters,'statuses'=>$statuses,'counts'=>getCustomerOrderCounts(),'boardCounts'=>array_count_values(array_column($listing['rows'],'status')),'boardStatuses'=>['new'=>'Новые','contacted'=>'Связались','confirmed'=>'Подтверждены','preparing'=>'В сборке','ready'=>'Готовы','shipped'=>'У курьера','delivered'=>'Завершены','cancelled'=>'Отменены'],'orderSettings'=>$settings,'revisions'=>$revisions,'errors'=>$errors]);
}
