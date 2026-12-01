<?php
if (PHP_SAPI !== 'cli') exit;
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/models/auth-model.php';
if (getAdministrator()) throw new RuntimeException('Existing administrator: do not replace for QA');
$credentials = ['username' => 'qa_' . bin2hex(random_bytes(4)), 'password' => bin2hex(random_bytes(20))];
getDatabase()->prepare('INSERT INTO administrators(id,username,password_hash) VALUES(1,?,?)')->execute([$credentials['username'], password_hash($credentials['password'], PASSWORD_DEFAULT)]);
if (!is_dir(__DIR__ . '/.runtime')) mkdir(__DIR__ . '/.runtime', 0700, true);
file_put_contents(__DIR__ . '/.runtime/credentials.json', json_encode($credentials));
echo "Temporary QA administrator created.\n";
