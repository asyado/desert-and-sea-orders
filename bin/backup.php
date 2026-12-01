<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/core/bootstrap.php';
$target = getStoragePath() . '/backups/' . date('Ymd-His') . '-' . bin2hex(random_bytes(4));
if (!mkdir($target, 0700, true)) throw new RuntimeException('Cannot create backup');
getDatabase()->exec('VACUUM INTO ' . getDatabase()->quote($target . '/site.sqlite'));
$uploads = ROOT . '/uploads';
if (is_dir($uploads)) {
    mkdir($target . '/uploads', 0700);
    foreach (glob($uploads . '/*.webp') ?: [] as $file) if (!copy($file, $target . '/uploads/' . basename($file))) throw new RuntimeException('Cannot back up upload');
}
echo "Backup created in storage/backups. Keep a protected copy outside the server.\n";
