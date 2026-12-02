<?php
declare(strict_types=1);

function getSettings(): array
{
    $rows = getDatabase()->query('SELECT name, value FROM settings')->fetchAll();
    $settings = [];
    foreach ($rows as $row) $settings[$row['name']] = json_decode($row['value'], true, 512, JSON_THROW_ON_ERROR);
    return $settings;
}

function getPublicCatalog(): array
{
    return getDatabase()->query('SELECT * FROM products WHERE archived = 0 AND visible = 1 ORDER BY position, id')->fetchAll();
}

function getPublicMenu(): array
{
    $categories = getDatabase()->query('SELECT * FROM menu_categories WHERE archived = 0 AND visible = 1 ORDER BY position, id')->fetchAll();
    $query = getDatabase()->prepare('SELECT * FROM menu_items WHERE category_id = ? AND archived = 0 AND visible = 1 ORDER BY position, id');
    foreach ($categories as &$category) {
        $query->execute([$category['id']]);
        $category['items'] = $query->fetchAll();
    }
    return $categories;
}

function getOpeningHours(): array
{
    return getDatabase()->query('SELECT * FROM opening_hours ORDER BY weekday')->fetchAll();
}

function getUpcomingExceptions(): array
{
    $query = getDatabase()->prepare("SELECT * FROM hour_exceptions WHERE archived = 0 AND COALESCE(NULLIF(end_date, ''), date) >= ? ORDER BY date, id");
    $query->execute([date('Y-m-d')]);
    return $query->fetchAll();
}
