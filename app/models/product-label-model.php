<?php
declare(strict_types=1);
function setMerchProductSubtitles(): int
{
    $query = getDatabase()->prepare('UPDATE products SET subtitle = ?, revision = revision + 1 WHERE category = ? AND name IN (?, ?, ?, ?) AND subtitle <> ?');
    $query->execute(['Мерч кофейни', 'homeware', 'Чашка DESERT & SEA', 'Термос DESERT & SEA', 'Футболка DESERT & SEA', 'Фартук DESERT & SEA', 'Мерч кофейни']);
    return $query->rowCount();
}
