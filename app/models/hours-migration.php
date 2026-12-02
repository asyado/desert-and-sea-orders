<?php
declare(strict_types=1);
function migrateExceptionRanges(): bool
{
    $database = getDatabase();
    $database->beginTransaction();
    try {
        $database->exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
        $marker = '20261201-exception-ranges';
        $query = $database->prepare('SELECT name FROM schema_migrations WHERE name = ?');
        $query->execute([$marker]);
        if ($query->fetchColumn()) { $database->commit(); return false; }
        $columns = array_column($database->query('PRAGMA table_info(hour_exceptions)')->fetchAll(), 'name');
        if (!in_array('end_date', $columns, true)) $database->exec("ALTER TABLE hour_exceptions ADD COLUMN end_date TEXT NOT NULL DEFAULT ''");
        $database->exec("UPDATE hour_exceptions SET end_date = date WHERE end_date = ''");
        $database->prepare('INSERT INTO schema_migrations(name, applied_at) VALUES(?,?)')->execute([$marker, date(DATE_ATOM)]);
        $database->commit();
        return true;
    } catch (Throwable $error) { $database->rollBack(); throw $error; }
}
