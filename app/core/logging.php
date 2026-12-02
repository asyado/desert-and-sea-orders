<?php
declare(strict_types=1);

function rotateApplicationLogs(): void
{
    $directory = getStoragePath() . '/logs';
    if (!is_dir($directory) || is_link($directory)) return;
    $cutoff = gmdate('Y-m-d', time() - 29 * 86400);
    foreach (glob($directory . '/application-*.log*') ?: [] as $file) {
        if (!is_link($file) && is_file($file) && preg_match('/^application-(\d{4}-\d{2}-\d{2})\.log(?:\.1)?$/D', basename($file), $match) && $match[1] < $cutoff) {
            @unlink($file);
        }
    }
}

function logApplicationException(Throwable $error, string $event = 'application_error'): string
{
    $id = bin2hex(random_bytes(8));
    $directory = getStoragePath() . '/logs';
    $line = json_encode(['time' => gmdate(DATE_ATOM), 'id' => $id, 'event' => $event,
        'type' => get_class($error)], JSON_UNESCAPED_SLASHES) . PHP_EOL;
    if ((!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) || is_link($directory)) {
        error_log('Application logging unavailable; diagnostic ID ' . $id);
        return $id;
    }
    $lockPath = $directory . '/rotation.lock';
    $lock = is_link($lockPath) ? false : @fopen($lockPath, 'c');
    if ($lock === false || !flock($lock, LOCK_EX)) {
        if (is_resource($lock)) fclose($lock);
        error_log('Application logging unavailable; diagnostic ID ' . $id);
        return $id;
    }
    try {
        rotateApplicationLogs();
        $path = $directory . '/application-' . gmdate('Y-m-d') . '.log';
        if (is_link($path) || is_link($path . '.1')) throw new RuntimeException('Unsafe log path');
        clearstatcache(true, $path);
        if (is_file($path) && filesize($path) + strlen($line) > 5 * 1024 * 1024) {
            if (is_file($path . '.1') && !@unlink($path . '.1')) throw new RuntimeException('Log rotation failed');
            if (!@rename($path, $path . '.1')) throw new RuntimeException('Log rotation failed');
        }
        if (@file_put_contents($path, $line, FILE_APPEND | LOCK_EX) !== strlen($line)) throw new RuntimeException('Log write failed');
        @chmod($path, 0600);
    } catch (Throwable $loggingError) {
        error_log('Application logging unavailable; diagnostic ID ' . $id);
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
    return $id;
}
