<?php
declare(strict_types=1);
function getCustomerOrderPaymentMethods(): array
{
    return ['cash'=>'Наличные','card'=>'Карта','manager'=>'Определюсь при подтверждении менеджером'];
}
function calculateCustomerDelivery(int $subtotal,string $fulfillment,int $threshold,int $rate): int
{
    return $fulfillment==='pickup' || $subtotal >= $threshold ? 0 : $rate;
}
function getCustomerOrder(int $id): ?array
{
    $query=getDatabase()->prepare('SELECT * FROM customer_orders WHERE id=?'); $query->execute([$id]);
    $order=$query->fetch();
    if (!$order) return null;
    foreach (['items'=>'customer_order_items','events'=>'customer_order_events','mail'=>'customer_order_mail'] as $key=>$table) {
        $query=getDatabase()->prepare("SELECT * FROM $table WHERE order_id=? ORDER BY id"); $query->execute([$id]); $order[$key]=$query->fetchAll();
    }
    return $order;
}
function getCustomerOrderSnapshot(array $input,?array $previous=null): array
{
    if (!$input || count($input)>50 || !array_is_list($input)) throw new InvalidArgumentException('Добавьте от 1 до 50 позиций.');
    $query=getDatabase()->prepare('SELECT * FROM products WHERE id=? AND archived=0 AND visible=1 AND available=1 AND (demo_price=0 OR ?)');
    $items=[]; $seen=[];
    foreach ($input as $item) {
        if (!is_array($item)) throw new InvalidArgumentException('Проверьте состав корзины.');
        foreach (['id','weight','quantity','expected_price'] as $key) if (!isset($item[$key]) || !is_int($item[$key])) throw new InvalidArgumentException('Проверьте числовые поля корзины.');
        if ($item['quantity']<1 || $item['quantity']>99) throw new InvalidArgumentException('Количество от 1 до 99.');
        $identity=$item['id'].':'.$item['weight'].':'.($item['grind']??'');
        if (isset($seen[$identity])) throw new InvalidArgumentException('Повторяющаяся позиция.');
        $seen[$identity]=true;
        $query->execute([$item['id'],canOrderDemoProducts()?1:0]); $product=$query->fetch();
        if (!$product) throw new DomainException('Товар недоступен или цена демонстрационная. Обновите корзину.');
        $offer=null;
        foreach (getProductOffers($product) as $candidate) if ($candidate['weight']===$item['weight']) $offer=$candidate;
        $grind=$item['grind']??'';
        if (!$offer || !in_array($grind,$product['category']==='beans'?['beans','espresso','filter','moka']:['beans'],true)) throw new DomainException('Фасовка или помол недоступны.');
        $price=$offer['price'];
        foreach ($previous??[] as $old) if ((int)$old['product_id']===$item['id'] && (int)$old['weight']===$item['weight'] && $old['grind']===$grind) $price=(int)$old['unit_price'];
        if ($price<=0 || $price!==$item['expected_price']) throw new DomainException('Цена изменилась. Обновите корзину и подтвердите итог.');
        $items[]=['product_id'=>$item['id'],'name'=>$product['name'],'category'=>$product['category'],'weight'=>$item['weight'],'grind'=>$grind,'unit'=>$offer['label'],'unit_price'=>$price,'quantity'=>$item['quantity']];
    }
    return $items;
}
function saveCustomerOrderItems(int $id,array $items): void
{
    getDatabase()->prepare('DELETE FROM customer_order_items WHERE order_id=?')->execute([$id]);
    $query=getDatabase()->prepare('INSERT INTO customer_order_items(order_id,product_id,name,category,weight,grind,unit,unit_price,quantity) VALUES(?,?,?,?,?,?,?,?,?)');
    foreach ($items as $item) $query->execute([$id,...array_values($item)]);
}
function recordCustomerOrderEvent(int $id,string $type,?string $from,?string $to,array $details=[],string $note='',?int $actor=1): void
{
    getDatabase()->prepare('INSERT INTO customer_order_events(order_id,event_type,from_status,to_status,details,note,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)')->execute([$id,$type,$from,$to,json_encode($details,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$note,gmdate('Y-m-d H:i:s'),$actor]);
}
function createCustomerOrder(array $input): array
{
    $key=$input['request_key']??'';
    if (!is_string($key) || !preg_match('/^[a-zA-Z0-9-]{32,80}$/D',$key)) throw new InvalidArgumentException('Не удалось отправить заказ. Обновите страницу и попробуйте снова.');
    $hash=hash_hmac('sha256',json_encode($input,JSON_THROW_ON_ERROR),getOrderRequestSecret());
    $database=getDatabase(); $database->exec('BEGIN IMMEDIATE');
    try {
        $query=$database->prepare('SELECT number,request_hash FROM customer_orders WHERE request_key=?'); $query->execute([$key]); $existing=$query->fetch();
        if ($existing) {
            if (!hash_equals($existing['request_hash'],$hash)) throw new DomainException('Заявка '.$existing['number'].' уже получена с другими данными. Чтобы изменить её, свяжитесь с кофейней. Новая заявка не создана.',40901);
            $database->exec('COMMIT'); return ['number'=>$existing['number']];
        }
        [$values,$errors]=validateCustomerOrderContacts($input);
        if ($errors) throw new InvalidArgumentException(json_encode($errors,JSON_UNESCAPED_UNICODE));
        if(!is_array($input['items']??null))throw new InvalidArgumentException('Проверьте состав корзины.');
        $items=getCustomerOrderSnapshot($input['items']);
        $subtotal=array_sum(array_map(fn($item)=>$item['unit_price']*$item['quantity'],$items));
        $settings=getSettings(); $threshold=(int)($settings['order_delivery_threshold']??30000); $rate=(int)($settings['order_delivery_rate']??1500);
        $fee=calculateCustomerDelivery($subtotal,$values['fulfillment'],$threshold,$rate);
        if (($input['expected_total']??null)!==$subtotal+$fee || ($input['expected_delivery']??null)!==$fee) throw new DomainException('Итог или тариф изменился. Обновите корзину.');
        $now=gmdate('Y-m-d H:i:s'); $number='DS-'.gmdate('ymd').'-'.strtoupper(bin2hex(random_bytes(4)));
        $values+=['number'=>$number,'request_key'=>$key,'request_hash'=>$hash,'subtotal'=>$subtotal,'delivery_fee'=>$fee,'delivery_threshold'=>$threshold,'delivery_rate'=>$rate,'created_at'=>$now,'updated_at'=>$now];
        $columns=array_keys($values); $query=$database->prepare('INSERT INTO customer_orders('.implode(',',$columns).') VALUES('.implode(',',array_fill(0,count($columns),'?')).')'); $query->execute(array_values($values));
        $id=(int)$database->lastInsertId(); saveCustomerOrderItems($id,$items);
        recordCustomerOrderEvent($id,'creation',null,'new',['items'=>$items,'subtotal'=>$subtotal,'delivery_fee'=>$fee],'',null);
        $mail=$database->prepare('INSERT INTO customer_order_mail(order_id,kind,next_attempt_at) VALUES(?,?,?)');
        if ($values['email']!=='') $mail->execute([$id,'client',$now]);
        if (!empty($settings['order_manager_email_enabled'])) $mail->execute([$id,'manager',$now]);
        $database->exec('COMMIT'); return ['number'=>$number];
    } catch (Throwable $error) { $database->exec('ROLLBACK'); throw $error; }
}
function isCustomerReceivingTimeValid(string $value): bool
{
    $time=DateTimeImmutable::createFromFormat('!Y-m-d\TH:i',$value,new DateTimeZone('Asia/Jerusalem'));
    if (!$time || $time->format('Y-m-d\TH:i')!==$value) return false;
    $date=$time->format('Y-m-d');
    $query=getDatabase()->prepare("SELECT * FROM hour_exceptions WHERE archived=0 AND date<=? AND COALESCE(NULLIF(end_date,''),date)>=? ORDER BY date DESC,id DESC LIMIT 1"); $query->execute([$date,$date]); $hours=$query->fetch();
    if (!$hours) { $query=getDatabase()->prepare('SELECT * FROM opening_hours WHERE weekday=?'); $query->execute([(int)$time->format('w')]); $hours=$query->fetch(); }
    return $hours && !$hours['closed'] && $time->format('H:i') >= $hours['opens'] && $time->format('H:i') < $hours['closes'];
}
function consumeCustomerOrderLimit(string $key): bool
{
    $database=getDatabase(); $database->exec('BEGIN IMMEDIATE');
    try {
        $database->prepare('DELETE FROM customer_order_limits WHERE started<?')->execute([time()-3600]);
        $query=$database->prepare('SELECT attempts FROM customer_order_limits WHERE key=?'); $query->execute([$key]);
        if ((int)$query->fetchColumn()>=10) { $database->exec('COMMIT'); return false; }
        $database->prepare('INSERT INTO customer_order_limits(key,attempts,started) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1')->execute([$key,time()]);
        $database->exec('COMMIT'); return true;
    } catch(Throwable $error) { $database->exec('ROLLBACK'); throw $error; }
}

function getCustomerOrderStatuses(): array
{
    return ['new'=>'Новый','contacted'=>'Связались с клиентом','confirmed'=>'Подтверждён','preparing'=>'В сборке','ready'=>'Готов к выдаче / отправке','shipped'=>'Передан курьеру','delivered'=>'Доставлен / Выдан','cancelled'=>'Отменён'];
}
function listCustomerOrders(array $filters): array
{
    $where=[]; $params=[];
    $status=$filters['status']??'active';
    if ($status==='active') $where[]="status NOT IN ('delivered','cancelled')";
    elseif ($status==='work') $where[]="status NOT IN ('new','delivered','cancelled')";
    elseif (isset(getCustomerOrderStatuses()[$status])) { $where[]='status=?';$params[]=$status; }
    if (in_array($filters['fulfillment']??'', ['delivery','pickup'],true)) { $where[]='fulfillment=?';$params[]=$filters['fulfillment']; }
    if (!empty($filters['q'])) { $where[]="(number LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR phone LIKE ?)";for($i=0;$i<4;$i++)$params[]='%'.mb_substr((string)$filters['q'],0,80).'%'; }
    foreach(['from'=>'>=','to'=>'<='] as $key=>$operator) if (preg_match('/^\d{4}-\d{2}-\d{2}$/D',(string)($filters[$key]??''))) { $where[]="created_at $operator ?"; $local=new DateTimeImmutable($filters[$key].($key==='from'?' 00:00:00':' 23:59:59'),new DateTimeZone('Asia/Jerusalem'));$params[]=$local->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s'); }
    $sql=$where?' WHERE '.implode(' AND ',$where):'';
    $query=getDatabase()->prepare('SELECT count(*) FROM customer_orders'.$sql);$query->execute($params);$count=(int)$query->fetchColumn();
    $page=max(1,min((int)($filters['page']??1),max(1,(int)ceil($count/20))));
    $direction=($filters['sort']??'')==='oldest'?'ASC':'DESC';
    $query=getDatabase()->prepare('SELECT * FROM customer_orders'.$sql." ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'contacted' THEN 1 ELSE 2 END, created_at $direction LIMIT 20 OFFSET ?");
    foreach($params as $index=>$value)$query->bindValue($index+1,$value);
    $query->bindValue(count($params)+1,($page-1)*20,PDO::PARAM_INT);$query->execute();
    $rows=$query->fetchAll(); $items=[];
    if ($rows) {
        $ids=array_column($rows,'id');
        $itemQuery=getDatabase()->prepare('SELECT * FROM customer_order_items WHERE order_id IN ('.implode(',',array_fill(0,count($ids),'?')).') ORDER BY id');
        $itemQuery->execute($ids);
        foreach ($itemQuery->fetchAll() as $item) $items[$item['order_id']][]=$item;
    }
    foreach ($rows as &$row) $row['items']=$items[$row['id']]??[];
    return ['rows'=>$rows,'count'=>$count,'page'=>$page,'pages'=>max(1,(int)ceil($count/20))];
}
function getCustomerOrderCounts(): array
{
    return array_column(getDatabase()->query('SELECT status,count(*) AS count FROM customer_orders GROUP BY status')->fetchAll(),'count','status');
}
function updateCustomerOrder(int $id,int $revision,string $action,array $input): void
{
    $database=getDatabase(); $database->exec('BEGIN IMMEDIATE');
    try {
        $order=getCustomerOrder($id);
        if (!$order || (int)$order['revision']!==$revision) throw new DomainException('Заказ изменён в другой вкладке. Откройте актуальную карточку.');
        if ($order['anonymized_at']) throw new InvalidArgumentException('Обезличенный заказ нельзя изменять.');
        foreach(['note','status','cancel_reason','next_contact_at','scheduled_at','confirm_reopen'] as $key) if(isset($input[$key])&&!is_string($input[$key]))throw new InvalidArgumentException('Проверьте формат полей заказа.');
        $from=$order['status'];$to=$from;$changes=[];$details=[];$note=trim(str_replace(["\r\n","\r"],"\n",(string)($input['note']??'')));
        if(mb_strlen($note)>2000)throw new InvalidArgumentException('Заметка длиннее 2000 символов.');
        $boardMove=$action==='move';
        if ($action==='status' || $action==='reopen' || $boardMove) {
            $to=(string)($input['status']??'');
            $path=['new','contacted','confirmed','preparing','ready',...($order['fulfillment']==='delivery'?['shipped']:[]),'delivered'];
            $current=array_search($from,$path,true);$target=array_search($to,$path,true);
            $closed=in_array($from,['delivered','cancelled'],true);
            if ($boardMove) {
                if (!isset(getCustomerOrderStatuses()[$to]) || ($to==='shipped' && $order['fulfillment']==='pickup') || $to===$from) throw new InvalidArgumentException('Выберите другой допустимый статус.');
                if ($closed) { $changes['completed_at']=null; $changes['confirmed_at']=null; }
                if ($from==='cancelled') $changes['cancel_reason']=null;
                $note=$note?:'Перемещение на доске'; $details=['source'=>'board'];
            } elseif($closed) {
                if($action!=='reopen' || ($input['confirm_reopen']??'')!=='1' || $to!=='contacted' || $note==='') throw new InvalidArgumentException('Для исправления завершённого заказа подтвердите открытие и укажите причину.');
                $changes['completed_at']=null; $changes['confirmed_at']=null;
            } else {
                if($action==='reopen')throw new InvalidArgumentException('Заказ ещё не завершён.');
                if($to!=='cancelled' && ($current===false || $target===false || abs($target-$current)!==1))throw new InvalidArgumentException('Недопустимый переход статуса.');
                if($target!==false && $current!==false && $target<$current && $note==='')throw new InvalidArgumentException('Укажите причину возврата.');
            }
            if (array_key_exists('scheduled_at', $input) && !is_string($input['scheduled_at'])) throw new InvalidArgumentException('Проверьте формат времени.');
            $scheduled = array_key_exists('scheduled_at', $input) ? $input['scheduled_at'] : convertCustomerOrderUtcTime($order['scheduled_at']);
            if (array_key_exists('scheduled_at', $input)) {
                if ($scheduled !== '' && !isCustomerReceivingTimeValid($scheduled)) throw new InvalidArgumentException('Выберите время в часы работы или оставьте его пустым.');
                $changes['scheduled_at'] = convertCustomerOrderLocalTime($scheduled);
            }
            if (in_array($to, ['confirmed','shipped','delivered'], true) && $target !== false && $current !== false && $target > $current) {
                if (!$order['items']) throw new InvalidArgumentException('В заказе нет товаров.');
                if (!$boardMove && $scheduled !== '' && !isCustomerReceivingTimeValid($scheduled)) throw new InvalidArgumentException('Указанное время больше не входит в часы работы. Измените его или оставьте пустым.');
            }
            if($to==='confirmed')$changes['confirmed_at']=gmdate('Y-m-d H:i:s');
            if($to==='contacted' || $to==='new')$changes['confirmed_at']=null;
            if(in_array($to,['delivered','cancelled'],true))$changes['completed_at']=gmdate('Y-m-d H:i:s');
            if($to==='cancelled')$changes['cancel_reason']=mb_substr((string)($input['cancel_reason']??''),0,1000);
            $changes['status']=$to;
        } elseif($action==='paid') { $changes['paid']=empty($input['paid'])?0:1;$details=['paid'=>$changes['paid']]; }
        elseif($action==='note') {
            if($note==='')throw new InvalidArgumentException('Введите заметку.');
            $next=(string)($input['next_contact_at']??'');
            if($next!=='' && !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/D',$next))throw new InvalidArgumentException('Проверьте время контакта.');
            $changes['next_contact_at']=convertCustomerOrderLocalTime($next);
        } elseif($action==='edit') {
            if(in_array($from,['shipped','delivered','cancelled'],true))throw new InvalidArgumentException('Обычное редактирование этого статуса закрыто.');
            if($note==='')throw new InvalidArgumentException('Укажите причину изменения, согласованную с покупателем.');
            [$values,$errors]=validateCustomerOrderContacts($input);
            if($errors)throw new InvalidArgumentException(implode(' ',array_values($errors)));
            $scheduled=(string)($input['scheduled_at']??'');
            if($scheduled!=='' && !isCustomerReceivingTimeValid($scheduled))throw new InvalidArgumentException('Получение возможно только в часы работы кофейни.');
            if(!is_array($input['items']??null))throw new InvalidArgumentException('Проверьте состав заказа.');
            $items=getCustomerOrderSnapshot($input['items'],$order['items']);
            $subtotal=array_sum(array_map(fn($row)=>$row['unit_price']*$row['quantity'],$items));
            $fee=calculateCustomerDelivery($subtotal,$values['fulfillment'],(int)$order['delivery_threshold'],(int)$order['delivery_rate']);
            if(($input['expected_total']??null)!==$subtotal+$fee)throw new DomainException('Подтвердите новый итог заказа.');
            $changes=$values+['scheduled_at'=>convertCustomerOrderLocalTime($scheduled),'subtotal'=>$subtotal,'delivery_fee'=>$fee];
            $details=['before'=>['items'=>$order['items'],'subtotal'=>$order['subtotal'],'delivery_fee'=>$order['delivery_fee'],'payment_method'=>$order['payment_method']],'after'=>['items'=>$items,'subtotal'=>$subtotal,'delivery_fee'=>$fee,'payment_method'=>$values['payment_method']]];
            if(in_array($from,['confirmed','preparing','ready'],true)) { $to='contacted';$changes['status']=$to;$changes['confirmed_at']=null; }
            saveCustomerOrderItems($id,$items);
        } elseif($action==='retry_mail') {
            $database->prepare("UPDATE customer_order_mail SET state='pending',attempts=0,next_attempt_at=?,error_code=NULL WHERE order_id=? AND state='failed'")->execute([gmdate('Y-m-d H:i:s'),$id]);
        } else throw new InvalidArgumentException('Неизвестное действие.');
        $changes['revision']=$revision+1;$changes['updated_at']=gmdate('Y-m-d H:i:s');
        $set=implode(',',array_map(fn($key)=>$key.'=?',array_keys($changes)));
        $database->prepare('UPDATE customer_orders SET '.$set.' WHERE id=? AND revision=?')->execute([...array_values($changes),$id,$revision]);
        recordCustomerOrderEvent($id,$action,$from,$to,$details,$note);
        $database->exec('COMMIT');
    } catch(Throwable $error) { $database->exec('ROLLBACK');throw $error; }
}
function saveCustomerOrderSettings(array $input): void
{
    $values=[];
    foreach(['order_delivery_threshold','order_delivery_rate'] as $key) {
        $raw=$input[$key]??'';
        if(!is_string($raw)||!preg_match('/^\d{1,6}(?:\.\d{1,2})?$/D',$raw))throw new InvalidArgumentException('Тарифы: неотрицательная сумма в шекелях.');
        $values[$key]=(int)round((float)$raw*100);
    }
    $values['orders_enabled']=!empty($input['orders_enabled']);
    $database=getDatabase();$database->beginTransaction();
    try {
        foreach($values as $key=>$value) {
            $query=$database->prepare('UPDATE settings SET value=?,revision=revision+1 WHERE name=? AND revision=?');$query->execute([json_encode($value),$key,(int)($input['revisions'][$key]??0)]);
            if($query->rowCount()!==1)throw new DomainException('Настройки изменены в другой вкладке.');
        }
        $database->commit();
    }catch(Throwable $error){$database->rollBack();throw $error;}
}
function getOrderRequestSecret(): string
{
    $query=getDatabase()->prepare('SELECT value FROM settings WHERE name=?');$query->execute(['order_request_secret']);$secret=$query->fetchColumn();
    if(!$secret) {
        getDatabase()->prepare('INSERT OR IGNORE INTO settings(name,value) VALUES(?,?)')->execute(['order_request_secret',json_encode(bin2hex(random_bytes(32)))]);
        $query->execute(['order_request_secret']);$secret=$query->fetchColumn();
    }
    return json_decode($secret,true,512,JSON_THROW_ON_ERROR);
}

function hasCustomerOrderAttempt(mixed $key): bool
{
    if(!is_string($key))return false;
    $query=getDatabase()->prepare('SELECT 1 FROM customer_orders WHERE request_key=?');$query->execute([$key]);return (bool)$query->fetchColumn();
}

function getCustomerReceivingNotice(?DateTimeImmutable $now=null): string
{
    $now=($now??new DateTimeImmutable())->setTimezone(new DateTimeZone('Asia/Jerusalem'));
    if(isCustomerReceivingTimeValid($now->format('Y-m-d\TH:i')))return 'Кофейня сейчас открыта. Конкретное время получения согласует менеджер.';
    foreach(range(0,369) as $offset) {
        $date=$now->modify('+'.$offset.' days')->format('Y-m-d');
        $query=getDatabase()->prepare("SELECT * FROM hour_exceptions WHERE archived=0 AND date<=? AND COALESCE(NULLIF(end_date,''),date)>=? ORDER BY date DESC,id DESC LIMIT 1");$query->execute([$date,$date]);$hours=$query->fetch();
        if(!$hours){$query=getDatabase()->prepare('SELECT * FROM opening_hours WHERE weekday=?');$query->execute([(int)(new DateTimeImmutable($date))->format('w')]);$hours=$query->fetch();}
        if(!$hours||$hours['closed'])continue;
        $opening=new DateTimeImmutable($date.' '.$hours['opens'],new DateTimeZone('Asia/Jerusalem'));
        if($opening>$now)return 'Кофейня сейчас закрыта. Ближайшее открытие: '.$opening->format('d.m H:i').' (Эйлат). Заявку можно отправить сейчас.';
    }
    return 'Кофейня сейчас закрыта. Менеджер уточнит ближайшее время получения.';
}
function convertCustomerOrderLocalTime(string $local): ?string
{
    if($local==='')return null;
    $date=DateTimeImmutable::createFromFormat('!Y-m-d\TH:i',$local,new DateTimeZone('Asia/Jerusalem'));
    if(!$date||$date->format('Y-m-d\TH:i')!==$local)throw new InvalidArgumentException('Проверьте дату и время.');
    return $date->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s');
}
function convertCustomerOrderUtcTime(?string $utc): string
{
    return $utc?(new DateTimeImmutable($utc,new DateTimeZone('UTC')))->setTimezone(new DateTimeZone('Asia/Jerusalem'))->format('Y-m-d\TH:i'):'';
}

function getCustomerOrderTransitionOptions(array $order): array
{
    if (in_array($order['status'], ['delivered','cancelled'], true)) return [];
    $path = ['new','contacted','confirmed','preparing','ready', ...($order['fulfillment'] === 'delivery' ? ['shipped'] : []), 'delivered'];
    $index = array_search($order['status'], $path, true);
    if ($index === false) return [];
    $statuses = getCustomerOrderStatuses();
    if ($order['fulfillment'] === 'pickup') { $statuses['ready'] = 'Готов к выдаче'; $statuses['delivered'] = 'Выдан'; }
    else { $statuses['ready'] = 'Готов к отправке'; $statuses['delivered'] = 'Доставлен'; }
    $options = [];
    foreach ([$path[$index + 1] ?? null, $path[$index - 1] ?? null, 'cancelled'] as $status) if ($status !== null) $options[$status] = $statuses[$status];
    return $options;
}
