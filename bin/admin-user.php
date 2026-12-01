<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/models/auth-model.php';
require ROOT . '/app/services/passwords.php';
echo "Username (3-40 Latin letters/digits, dot, hyphen, underscore): ";
$username = trim((string)fgets(STDIN));
if (!preg_match('/^[a-zA-Z0-9_.-]{3,40}$/', $username)) { fwrite(STDERR, "Invalid username\n"); exit(1); }
echo "Password via stdin (minimum 6 characters; terminal echo may be visible): ";
$password = rtrim((string)fgets(STDIN), "\r\n");
if (!hasMinimumPasswordLength($password)) { fwrite(STDERR, "Password needs at least 6 characters\n"); exit(1); }
if (getAdministrator() && !in_array('--reset', $argv, true)) { fwrite(STDERR, "Administrator exists. Explicit --reset required.\n"); exit(1); }
$query = getDatabase()->prepare('INSERT INTO administrators(id,username,password_hash,version) VALUES(1,?,?,1) ON CONFLICT(id) DO UPDATE SET username = excluded.username, password_hash = excluded.password_hash, version = administrators.version + 1');
$query->execute([$username, createPasswordHash($password)]);
echo "Administrator saved. Open /admin/.\n";
