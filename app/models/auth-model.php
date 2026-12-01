<?php
declare(strict_types=1);
function findAdministrator(string $username): array|false
{
    $query = getDatabase()->prepare('SELECT * FROM administrators WHERE username = ?');
    $query->execute([$username]);
    return $query->fetch();
}
function getAdministrator(): array|false
{
    return getDatabase()->query('SELECT * FROM administrators WHERE id = 1')->fetch();
}
function replaceAdministratorPassword(string $hash): void
{
    $query = getDatabase()->prepare('UPDATE administrators SET password_hash = ?, version = version + 1 WHERE id = 1');
    $query->execute([$hash]);
}
function getLoginLimitKeys(string $username): array
{
    return [hash('sha256', 'ip:' . ($_SERVER['REMOTE_ADDR'] ?? 'cli')), hash('sha256', 'user:' . strtolower($username))];
}
function isLoginLimited(array $keys): bool
{
    $query = getDatabase()->prepare('SELECT attempts FROM login_limits WHERE key = ? AND started > ?');
    foreach ($keys as $key) {
        $query->execute([$key, time() - 900]);
        if ((int)$query->fetchColumn() >= 5) return true;
    }
    return false;
}
function recordLoginFailure(array $keys): void
{
    $database = getDatabase();
    $database->beginTransaction();
    try {
        $database->prepare('DELETE FROM login_limits WHERE started <= ?')->execute([time() - 900]);
        $query = $database->prepare('INSERT INTO login_limits(key,attempts,started) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts = attempts + 1');
        foreach ($keys as $key) $query->execute([$key, time()]);
        $database->commit();
    } catch (Throwable $error) {
        $database->rollBack();
        throw $error;
    }
}
function clearLoginFailures(array $keys): void
{
    $query = getDatabase()->prepare('DELETE FROM login_limits WHERE key = ?');
    foreach ($keys as $key) $query->execute([$key]);
}
