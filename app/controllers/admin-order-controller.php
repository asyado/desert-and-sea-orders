<?php
declare(strict_types=1);
function sendAdminOrderResult(int $status, array $payload): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
}
function showAdminOrder(array $definition): void
{
    if (!in_array($definition['table'], ['menu_items', 'products'], true) || ($_GET['archived'] ?? '') === '1') {
        sendAdminOrderResult(404, ['success' => false, 'errors' => ['order' => 'Сортировка недоступна.']]); return;
    }
    try {
        $input = json_decode(postText('order'), true, 32, JSON_THROW_ON_ERROR);
        if (!is_array($input) || array_values($input) !== $input || count($input) > 20 || array_filter($input, fn($id) => !is_int($id) || $id < 1)) throw new InvalidArgumentException('Некорректный список позиций.');
        $page = max(1, (int)($_GET['page'] ?? 1));
        $result = saveAdminOrder($definition, $page, $input, postText('snapshot'));
        sendAdminOrderResult(200, ['success' => true, 'data' => $result]);
    } catch (JsonException|InvalidArgumentException $error) {
        sendAdminOrderResult(422, ['success' => false, 'errors' => ['order' => 'Некорректный порядок. Обновите страницу.']]);
    } catch (DomainException $error) {
        sendAdminOrderResult(409, ['success' => false, 'errors' => ['order' => $error->getMessage()]]);
    }
}
