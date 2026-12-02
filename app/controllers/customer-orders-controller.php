<?php
declare(strict_types=1);
require_once ROOT . '/app/models/customer-orders-model.php';
require_once ROOT . '/app/validators/customer-orders-validator.php';
require_once ROOT . '/app/helpers/hours.php';
function sendCustomerOrderResult(int $status,array $result): void
{
    http_response_code($status); header('Content-Type: application/json; charset=UTF-8'); header('Cache-Control: no-store');
    echo json_encode($result,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
}
function startCustomerOrderSession(): void
{
    session_name('desert_sea_checkout');
    session_set_cookie_params(['path'=>siteUrl(),'secure'=>!empty($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off','httponly'=>true,'samesite'=>'Strict']);
    ini_set('session.use_strict_mode','1'); session_start(); $_SESSION['csrf']??=bin2hex(random_bytes(32));
}
function showCustomerOrders(): void
{
    $settings=getSettings();
    if (empty($settings['orders_enabled']) && $_SERVER['REQUEST_METHOD']==='GET') { sendCustomerOrderResult(200,['success'=>true,'data'=>['enabled'=>false]]); return; }
    if (empty($settings['orders_enabled'])) { sendCustomerOrderResult(503,['success'=>false,'errors'=>['_global'=>'Оформление временно недоступно.']]); return; }
    startCustomerOrderSession();
    if(getenv('DS_ENV')==='production' && str_starts_with(realpath(getStoragePath()).DIRECTORY_SEPARATOR,realpath(ROOT).DIRECTORY_SEPARATOR)) { sendCustomerOrderResult(503,['success'=>false,'errors'=>['_global'=>'Оформление временно недоступно.']]); return; }
    if ($_SERVER['REQUEST_METHOD']==='GET') {
        sendCustomerOrderResult(200,['success'=>true,'data'=>['enabled'=>true,'allow_demo_products'=>canOrderDemoProducts(),'csrf'=>$_SESSION['csrf'],'threshold'=>(int)$settings['order_delivery_threshold'],'rate'=>(int)$settings['order_delivery_rate'],'address'=>$settings['address']??'','hours'=>groupOpeningHours(getOpeningHours()),'exceptions'=>getUpcomingExceptions(),'receiving_message'=>getCustomerReceivingNotice()]]); return;
    }
    if ($_SERVER['REQUEST_METHOD']!=='POST') { sendCustomerOrderResult(405,['success'=>false,'errors'=>['_global'=>'Метод недоступен.']]); return; }
    if ((int)($_SERVER['CONTENT_LENGTH']??0)>32768) { sendCustomerOrderResult(413,['success'=>false,'errors'=>['_global'=>'Слишком большой запрос.']]); return; }
    $body=file_get_contents('php://input',false,null,0,32769);
    if ($body===false) { sendCustomerOrderResult(400,['success'=>false,'errors'=>['_global'=>'Не удалось прочитать запрос.']]); return; }
    if (strlen($body)>32768) { sendCustomerOrderResult(413,['success'=>false,'errors'=>['_global'=>'Слишком большой запрос.']]); return; }
    try { $input=json_decode($body,true,32,JSON_THROW_ON_ERROR); } catch(JsonException $error) { $input=null; }
    if (!is_array($input)) { sendCustomerOrderResult(422,['success'=>false,'errors'=>['_global'=>'Проверьте данные формы.']]); return; }
    if (!is_string($input['csrf']??null) || !hash_equals($_SESSION['csrf'],$input['csrf'])) { sendCustomerOrderResult(403,['success'=>false,'errors'=>['_global'=>'Обновите страницу перед отправкой.']]); return; }
    unset($input['csrf']);
    $limitKey=hash_hmac('sha256',($_SERVER['REMOTE_ADDR']??'').gmdate('Y-m-d'),getOrderRequestSecret());
    if (!hasCustomerOrderAttempt($input['request_key']??null) && !consumeCustomerOrderLimit($limitKey)) { sendCustomerOrderResult(429,['success'=>false,'errors'=>['_global'=>'Слишком много попыток. Повторите позже.']]); return; }
    [$values,$errors]=validateCustomerOrderContacts($input);
    if ($errors) { sendCustomerOrderResult(422,['success'=>false,'errors'=>$errors]); return; }
    try { sendCustomerOrderResult(200,['success'=>true,'data'=>createCustomerOrder($input)]); }
    catch(InvalidArgumentException $error) { sendCustomerOrderResult(422,['success'=>false,'errors'=>['_global'=>$error->getMessage()]]); }
    catch(DomainException $error) { sendCustomerOrderResult(409,['success'=>false,'errors'=>[($error->getCode()===40901?'_attempt':'_global')=>$error->getMessage()]]); }
    catch(Throwable $error) { logApplicationException($error, 'customer_order_error'); sendCustomerOrderResult(503,['success'=>false,'errors'=>['_global'=>'Не удалось подтвердить получение заказа. Повторите отправку с этой страницы.']]); }
}
