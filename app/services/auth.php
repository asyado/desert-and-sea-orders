<?php
declare(strict_types=1);
require_once ROOT . '/app/models/auth-model.php';
require_once ROOT . '/app/services/passwords.php';
function startAdminSession(): void
{
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', '28800');
    session_name('desert_sea_admin');
    session_set_cookie_params(['lifetime' => 0, 'path' => siteUrl('admin'), 'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true, 'samesite' => 'Strict']);
    session_start();
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}
function checkCsrf(): bool
{
    return isset($_POST['csrf']) && is_string($_POST['csrf']) && hash_equals($_SESSION['csrf'], $_POST['csrf']);
}
function isAdministratorAuthenticated(): bool
{
    if (empty($_SESSION['admin_id'])) return false;
    $admin = getAdministrator();
    if (!$admin || ($_SESSION['version'] ?? 0) !== (int)$admin['version'] ||
        time() - ($_SESSION['last_seen'] ?? 0) > 1800 || time() - ($_SESSION['signed_in'] ?? 0) > 28800) {
        unset($_SESSION['admin_id'], $_SESSION['version']);
        return false;
    }
    $_SESSION['last_seen'] = time();
    return true;
}
function authenticateAdministrator(string $username, string $password): bool
{
    $keys = getLoginLimitKeys($username);
    if (isLoginLimited($keys)) return false;
    $admin = findAdministrator($username);
    $dummy = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
    $valid = password_verify($password, $admin['password_hash'] ?? $dummy);
    if (!$admin || !$valid) { recordLoginFailure($keys); return false; }
    clearLoginFailures($keys);
    session_regenerate_id(true);
    $_SESSION = ['csrf' => bin2hex(random_bytes(32)), 'admin_id' => 1, 'version' => (int)$admin['version'], 'last_seen' => time(), 'signed_in' => time()];
    return true;
}
function logoutAdministrator(): void
{
    $_SESSION = [];
    $cookie = session_get_cookie_params();
    setcookie(session_name(), '', ['expires' => time() - 3600, 'path' => $cookie['path'], 'secure' => $cookie['secure'], 'httponly' => true, 'samesite' => 'Strict']);
    session_destroy();
}
