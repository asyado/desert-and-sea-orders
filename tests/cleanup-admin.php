<?php
if (PHP_SAPI !== 'cli') exit;
require dirname(__DIR__) . '/app/core/bootstrap.php';
$credentials = json_decode(file_get_contents(__DIR__ . '/.runtime/credentials.json'), true);
$query = getDatabase()->prepare('DELETE FROM administrators WHERE id = 1 AND username = ?');
$query->execute([$credentials['username']]);
unlink(__DIR__ . '/.runtime/credentials.json');
echo "Temporary QA administrator removed.\n";
