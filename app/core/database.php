<?php
declare(strict_types=1);

function getStoragePath(): string
{
    return rtrim(getenv('DS_STORAGE_DIR') ?: ROOT . '/storage', '/\\');
}

function getDatabase(): PDO
{
    static $database;
    if ($database instanceof PDO) return $database;
    $path = getStoragePath() . '/site.sqlite';
    if (!is_file($path)) throw new RuntimeException('Run bin/setup.php first.');
    $database = new PDO('sqlite:' . $path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $database->exec('PRAGMA foreign_keys = ON');
    $database->exec('PRAGMA busy_timeout = 5000');
    $database->exec('PRAGMA secure_delete = ON');
    return $database;
}
