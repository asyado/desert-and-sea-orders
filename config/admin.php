<?php
declare(strict_types=1);
$sections = [
    'hours' => ['label' => 'Часы работы', 'table' => 'opening_hours', 'create' => false, 'archive' => false, 'fields' => [
        'name' => ['label' => 'День недели', 'readonly' => true],
        'opens' => ['label' => 'Открытие', 'type' => 'time'], 'closes' => ['label' => 'Закрытие', 'type' => 'time'],
        'closed' => ['label' => 'Закрыто', 'type' => 'checkbox']]],
    'exceptions' => ['label' => 'Особые даты', 'table' => 'hour_exceptions', 'create' => true, 'archive' => true, 'fields' => [
        'date' => ['label' => 'Начало периода', 'type' => 'date', 'required' => true],
        'end_date' => ['label' => 'Последний день включительно (для одного дня можно не заполнять)', 'type' => 'date'],
        'name' => ['label' => 'Сообщение для гостей на первом экране', 'type' => 'textarea', 'required' => true],
        'opens' => ['label' => 'Открытие', 'type' => 'time'], 'closes' => ['label' => 'Закрытие', 'type' => 'time'],
        'closed' => ['label' => 'Закрыто', 'type' => 'checkbox']]],
    'categories' => ['label' => 'Категории меню', 'table' => 'menu_categories', 'create' => true, 'archive' => true, 'fields' => [
        'name' => ['label' => 'Название', 'required' => true], 'position' => ['label' => 'Порядок', 'type' => 'number'],
        'visible' => ['label' => 'Показывать', 'type' => 'checkbox']]],
    'menu' => ['label' => 'Меню кофейни', 'table' => 'menu_items', 'create' => true, 'archive' => true, 'fields' => [
        'category_id' => ['label' => 'Категория', 'type' => 'select', 'options' => []],
        'name' => ['label' => 'Название', 'required' => true], 'description' => ['label' => 'Описание', 'type' => 'textarea'],
        'price' => ['label' => 'Цена в ₪: например 14 / 16, +1, Бесплатно', 'required' => true],
        'position' => ['label' => 'Порядок', 'type' => 'number'], 'visible' => ['label' => 'Показывать', 'type' => 'checkbox']]],
    'products' => ['label' => 'Товары', 'table' => 'products', 'create' => true, 'archive' => true, 'fields' => [
        'category' => ['label' => 'Раздел', 'type' => 'select', 'options' => ['beans' => 'Зёрна', 'homeware' => 'Посуда и одежда']],
        'name' => ['label' => 'Название', 'required' => true], 'subtitle' => ['label' => 'Короткая подпись'],
        'description' => ['label' => 'Описание', 'type' => 'textarea'],
        'price' => ['label' => 'Цена товара, ₪', 'type' => 'money', 'required' => true, 'category' => 'homeware'],
        'packages' => ['label' => 'Фасовки и цены, ₪', 'type' => 'packages', 'category' => 'beans'],
        'unit' => ['label' => 'Единица продажи (например 1 шт.)', 'category' => 'homeware'],
        'image' => ['label' => 'Основное изображение', 'type' => 'image', 'required' => true, 'gallery' => true],
        'available' => ['label' => 'Доступен для добавления в корзину', 'type' => 'checkbox'],
        'demo_price' => ['label' => 'Демонстрационная цена (снимите только после проверки)', 'type' => 'checkbox'],
        'illustrative' => ['label' => 'Иллюстративное изображение', 'type' => 'checkbox'],
        'position' => ['label' => 'Порядок', 'type' => 'number'], 'visible' => ['label' => 'Показывать', 'type' => 'checkbox']]]
];

$sections['bean_products'] = $sections['products'];
$sections['bean_products']['label'] = 'Зёрна: товары';
$sections['bean_products']['filter_category'] = 'beans';
$sections['homeware_products'] = $sections['products'];
$sections['homeware_products']['label'] = 'Посуда и одежда: товары';
$sections['homeware_products']['filter_category'] = 'homeware';
return $sections;
