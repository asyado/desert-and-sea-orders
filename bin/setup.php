<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/core/bootstrap.php';
$directory = getStoragePath();
if (!is_dir($directory) && !mkdir($directory, 0700, true)) throw new RuntimeException('Cannot create storage');
$path = $directory . '/site.sqlite';
if (is_file($path)) { echo "Database already exists; nothing changed.\n"; exit; }
if (!extension_loaded('pdo_sqlite') || !extension_loaded('gd') || !function_exists('imagewebp')) throw new RuntimeException('PDO SQLite and GD/WebP required');
$database = new PDO('sqlite:' . $path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
try {
    $database->exec('PRAGMA foreign_keys = ON');
    $database->exec(file_get_contents(ROOT . '/config/schema.sql'));
    $seed = json_decode(file_get_contents(ROOT . '/config/seed.json'), true, 512, JSON_THROW_ON_ERROR);
    $database->beginTransaction();
    $statement = $database->prepare('INSERT INTO settings(name,value) VALUES(?,?)');
    foreach ($seed['settings'] as $key => $value) $statement->execute([$key, json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
    foreach (['menu_categories' => 'categories', 'menu_items' => 'menu', 'products' => 'products'] as $table => $key) {
        foreach ($seed[$key] as $row) {
            $columns = implode(',', array_keys($row));
            $statement = $database->prepare("INSERT INTO $table ($columns) VALUES (" . implode(',', array_fill(0, count($row), '?')) . ')');
            $statement->execute(array_values($row));
        }
    }
    $statement = $database->prepare('INSERT INTO opening_hours(weekday,name,opens,closes,closed) VALUES(?,?,?,?,?)');
    foreach (['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] as $day => $name) $statement->execute([$day, $name, '08:00', $day === 5 ? '15:00' : '20:00', $day === 6 ? 1 : 0]);
    $database->prepare('INSERT INTO schema_migrations(name, applied_at) VALUES(?,?)')->execute(['20261130-catalog-packages', date(DATE_ATOM)]);
    $database->prepare('INSERT INTO schema_migrations(name, applied_at) VALUES(?,?)')->execute(['20261201-exception-ranges', date(DATE_ATOM)]);
    $database->commit();
    require ROOT . '/app/models/customer-orders-migration.php';
    migrateCustomerOrders($database);
    chmod($path, 0600);
    echo "Database created. Next: php bin/admin-user.php\n";
} catch (Throwable $error) {
    if ($database->inTransaction()) $database->rollBack();
    $database = null;
    if (is_file($path)) unlink($path);
    throw $error;
}
