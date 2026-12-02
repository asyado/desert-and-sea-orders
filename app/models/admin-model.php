<?php
declare(strict_types=1);
function getAdminRecord(string $table, int $id): array|false
{
    $query = getDatabase()->prepare("SELECT * FROM $table WHERE id = ?");
    $query->execute([$id]);
    return $query->fetch();
}
function getAdminList(string $table, int $page, bool $archived, bool $canArchive, ?string $category = null): array
{
    $where = $canArchive ? ' WHERE archived = :archived' : '';
    if ($category !== null) $where .= ($where ? ' AND' : ' WHERE') . ' category = :category';
    $query = getDatabase()->prepare("SELECT COUNT(*) FROM $table$where");
    if ($canArchive) $query->bindValue(':archived', (int)$archived, PDO::PARAM_INT);
    if ($category !== null) $query->bindValue(':category', $category);
    $query->execute();
    $total = (int)$query->fetchColumn();
    $pages = max(1, (int)ceil($total / 20));
    $page = min($pages, max(1, $page));
    $order = match ($table) { 'opening_hours' => 'weekday', 'hour_exceptions' => 'date', 'menu_items' => 'category_id, position, id', 'products' => 'category, position, id', default => 'position, id' };
    $query = getDatabase()->prepare("SELECT * FROM $table$where ORDER BY $order LIMIT :limit OFFSET :offset");
    if ($canArchive) $query->bindValue(':archived', (int)$archived, PDO::PARAM_INT);
    if ($category !== null) $query->bindValue(':category', $category);
    $query->bindValue(':limit', 20, PDO::PARAM_INT);
    $query->bindValue(':offset', ($page - 1) * 20, PDO::PARAM_INT);
    $query->execute();
    return ['rows' => $query->fetchAll(), 'total' => $total, 'page' => $page, 'pages' => $pages];
}
function saveAdminRecord(string $table, array $values, int $id, int $revision): void
{
    if ($id) {
        $assignments = implode(', ', array_map(fn($key) => "$key = ?", array_keys($values)));
        $query = getDatabase()->prepare("UPDATE $table SET $assignments, revision = revision + 1 WHERE id = ? AND revision = ?");
        $query->execute([...array_values($values), $id, $revision]);
        if (!$query->rowCount()) throw new DomainException('Запись изменена в другой вкладке. Откройте актуальную запись и повторите правку.');
    } else {
        $columns = implode(', ', array_keys($values));
        $query = getDatabase()->prepare("INSERT INTO $table ($columns) VALUES (" . implode(',', array_fill(0, count($values), '?')) . ')');
        $query->execute(array_values($values));
    }
}
function archiveAdminRecord(string $table, int $id, int $revision, bool $archive): void
{
    $query = getDatabase()->prepare("UPDATE $table SET archived = ?, revision = revision + 1 WHERE id = ? AND revision = ?");
    $query->execute([(int)$archive, $id, $revision]);
    if (!$query->rowCount()) throw new DomainException('Запись уже изменена. Обновите страницу.');
}
function getCategoryOptions(): array
{
    $rows = getDatabase()->query('SELECT id,name,archived FROM menu_categories ORDER BY position,id')->fetchAll();
    $options = [];
    foreach ($rows as $row) $options[$row['id']] = $row['name'] . ($row['archived'] ? ' (архив)' : '');
    return $options;
}
function getSettingRevisions(array $fields): array
{
    $rows = getDatabase()->query('SELECT name, revision FROM settings')->fetchAll();
    $revisions = [];
    foreach ($rows as $row) if (isset($fields[$row['name']])) $revisions[$row['name']] = (int)$row['revision'];
    return $revisions;
}
function saveSettings(array $values, array $revisions): void
{
    $database = getDatabase();
    $database->beginTransaction();
    try {
        $query = $database->prepare('UPDATE settings SET value = ?, revision = revision + 1 WHERE name = ? AND revision = ?');
        foreach ($values as $key => $value) {
            $query->execute([json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $key, (int)($revisions[$key] ?? 0)]);
            if (!$query->rowCount()) throw new DomainException('Данные изменились в другой вкладке. Откройте актуальную версию и повторите правку.');
        }
        $database->commit();
    } catch (Throwable $error) {
        $database->rollBack();
        throw $error;
    }
}
