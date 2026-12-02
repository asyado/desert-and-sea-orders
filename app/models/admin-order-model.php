<?php
declare(strict_types=1);
function getAdminOrderRows(array $definition): array
{
    $table = $definition['table'];
    if (!in_array($table, ['menu_items', 'products'], true)) throw new DomainException('Сортировка недоступна.');
    $where = 'archived = 0';
    $parameters = [];
    if (isset($definition['filter_category'])) { $where .= ' AND category = ?'; $parameters[] = $definition['filter_category']; }
    $group = $table === 'menu_items' ? 'category_id' : 'category';
    $query = getDatabase()->prepare("SELECT id, revision, position, $group AS group_key FROM $table WHERE $where ORDER BY $group, position, id");
    $query->execute($parameters);
    return $query->fetchAll();
}
function getAdminOrderSnapshot(array $rows): string
{
    return hash('sha256', json_encode($rows, JSON_THROW_ON_ERROR));
}
function saveAdminOrder(array $definition, int $page, array $ids, string $snapshot): array
{
    $database = getDatabase();
    $database->exec('BEGIN IMMEDIATE');
    try {
        $all = getAdminOrderRows($definition);
        if (!hash_equals(getAdminOrderSnapshot($all), $snapshot)) throw new DomainException('Список изменён в другой вкладке. Обновите страницу и повторите перемещение.');
        if ($page < 1 || $page > max(1, (int)ceil(count($all) / 20))) throw new InvalidArgumentException('Страница списка изменилась. Обновите список.');
        $offset = ($page - 1) * 20;
        $slice = array_slice($all, $offset, 20);
        $expected = array_map(fn($row) => (int)$row['id'], $slice);
        $sorted = $ids; sort($sorted); $original = $expected; sort($original);
        if (!$ids || $sorted !== $original) throw new InvalidArgumentException('Набор позиций изменился. Обновите страницу.');
        $byId = array_column($slice, null, 'id');
        foreach ($ids as $index => $id) {
            if ((string)$byId[$id]['group_key'] !== (string)$slice[$index]['group_key']) throw new InvalidArgumentException('Перемещайте позиции внутри своей категории.');
        }
        $replacement = array_map(fn($id) => $byId[$id], $ids);
        array_splice($all, $offset, count($slice), $replacement);
        $table = $definition['table'];
        $query = $database->prepare("UPDATE $table SET position = ?, revision = revision + 1 WHERE id = ? AND revision = ?");
        $positions = [];
        foreach ($all as $row) {
            $group = (string)$row['group_key'];
            $position = $positions[$group] ?? 0;
            $positions[$group] = $position + 1;
            if ((int)$row['position'] === $position) continue;
            $query->execute([$position, $row['id'], $row['revision']]);
            if (!$query->rowCount()) throw new DomainException('Список изменён. Обновите страницу.');
        }
        $updated = getAdminOrderRows($definition);
        $database->exec('COMMIT');
        return ['snapshot' => getAdminOrderSnapshot($updated)];
    } catch (Throwable $error) { $database->exec('ROLLBACK'); throw $error; }
}
