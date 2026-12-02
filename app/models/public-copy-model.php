<?php
declare(strict_types=1);

function updatePublicCopy(): int
{
    $database = getDatabase();
    $settings = [
        'hero_description' => [
            'Зайдите за чашкой кофе и чем-нибудь к ней. Выберите зёрна для дома, а с помолом и способом приготовления поможет бариста.',
            'Зайдите на кофе. Для дома выберите зёрна: бариста поможет подобрать смесь и помол.',
        ],
        'homeware_description' => [
            'Чашки и термосы, гейзерные кофеварки и френч-прессы. Соберите вещи под свой привычный способ приготовления или выберите подарок.',
            'Чашки и термосы, гейзерные кофеварки и френч-прессы. Выберите посуду для приготовления кофе дома или в подарок.',
        ],
    ];
    $descriptions = [
        ['Начните знакомство с фирменной смесью. Вкус и подходящий помол уточните у бариста.', 'Вкус и подходящий помол уточните у бариста.'],
        ['Ещё один вариант из ассортимента кофейни. Бариста поможет сравнить его со смесью дома.', 'Бариста поможет сравнить смесь с домашней.'],
        ['Ещё один вариант из ассортимента кофейни. Бариста поможет сравнить его с домашней смесью.', 'Бариста поможет сравнить смесь с домашней.'],
        ['Попробуйте другой вкусовой профиль. Текущий состав и наличие уточняйте перед покупкой.', 'Состав смеси и наличие уточните у бариста.'],
    ];
    $changed = 0;
    $database->beginTransaction();
    try {
        $query = $database->prepare('UPDATE settings SET value = ?, revision = revision + 1 WHERE name = ? AND value = ?');
        foreach ($settings as $name => [$previous, $next]) {
            $query->execute([json_encode($next, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $name, json_encode($previous, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
            $changed += $query->rowCount();
        }
        $query = $database->prepare('UPDATE products SET description = ?, revision = revision + 1 WHERE category = ? AND description = ? AND archived = 0');
        foreach ($descriptions as [$previous, $next]) {
            $query->execute([$next, 'beans', $previous]);
            $changed += $query->rowCount();
        }
        $query = $database->prepare('UPDATE menu_items SET description = ?, revision = revision + 1 WHERE name = ? AND description = ? AND archived = 0');
        $query->execute(['Соевое / миндальное / овсяное.', 'Альтернативное молоко', 'Соя / миндаль / овсяное.']);
        $changed += $query->rowCount();
        $database->commit();
    } catch (Throwable $error) {
        $database->rollBack();
        throw $error;
    }
    return $changed;
}
