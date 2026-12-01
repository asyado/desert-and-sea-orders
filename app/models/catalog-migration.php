<?php
declare(strict_types=1);
function migrateCatalogPackages(): bool
{
    $database = getDatabase();
    $database->beginTransaction();
    try {
        $database->exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
        $marker = '20261130-catalog-packages';
        $query = $database->prepare('SELECT name FROM schema_migrations WHERE name = ?');
        $query->execute([$marker]);
        if ($query->fetchColumn()) { $database->commit(); return false; }
        $columns = array_column($database->query('PRAGMA table_info(products)')->fetchAll(), 'name');
        if (!in_array('packages', $columns, true)) {
            $database->exec("ALTER TABLE products ADD COLUMN packages TEXT NOT NULL DEFAULT '{}'");
            $rows = $database->query("SELECT id, price, demo_price FROM products WHERE category = 'beans'")->fetchAll();
            $query = $database->prepare('UPDATE products SET packages = ?, revision = revision + 1 WHERE id = ?');
            foreach ($rows as $row) {
                $packages = [250 => (int)$row['price']];
                if ($row['demo_price']) { $packages[500] = (int)$row['price'] * 2; $packages[1000] = (int)$row['price'] * 4; }
                $query->execute([json_encode($packages, JSON_THROW_ON_ERROR), $row['id']]);
            }
        }
        $seed = json_decode(file_get_contents(ROOT . '/config/seed.json'), true, 512, JSON_THROW_ON_ERROR);
        $exists = $database->prepare('SELECT id FROM products WHERE name = ?');
        foreach ($seed['products'] as $row) {
            if (!in_array($row['name'], ['Гейзерная кофеварка', 'Френч-пресс'], true)) continue;
            $exists->execute([$row['name']]);
            if ($exists->fetchColumn()) continue;
            $columns = implode(',', array_keys($row));
            $query = $database->prepare("INSERT INTO products ($columns) VALUES (" . implode(',', array_fill(0, count($row), '?')) . ')');
            $query->execute(array_values($row));
        }
        $database->prepare('INSERT INTO schema_migrations(name, applied_at) VALUES(?,?)')->execute([$marker, date(DATE_ATOM)]);
        $database->commit();
        return true;
    } catch (Throwable $error) {
        $database->rollBack();
        throw $error;
    }
}
