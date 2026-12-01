<?php
declare(strict_types=1);

function e(mixed $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function postText(string $key): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) ? trim(str_replace(["\r\n", "\r"], "\n", $value)) : '';
}

function render(string $template, array $data = []): void
{
    extract($data, EXTR_SKIP);
    require ROOT . '/templates/' . $template . '.tpl';
}

function getBasePath(): string
{
    return rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/index.php')), '/.');
}

function siteUrl(string $path = ''): string
{
    return getBasePath() . '/' . ltrim($path, '/');
}

function asset(string $path): string
{
    $built = ['assets/css/main.css' => 'assets/build/main.css', 'assets/js/main.js' => 'assets/build/main.js', 'assets/css/admin.css' => 'assets/build/admin.css', 'assets/js/admin.js' => 'assets/build/admin.js'];
    $resolved = $built[$path] ?? $path;
    if (!is_file(ROOT . '/' . $resolved)) $resolved = $path;
    return siteUrl($resolved) . '?v=' . substr(hash_file('sha256', ROOT . '/' . $resolved), 0, 12);
}

function redirectTo(string $path): never
{
    header('Location: ' . siteUrl($path), true, 303);
    exit;
}

function formatMoney(int $amount): string
{
    return number_format($amount / 100, $amount % 100 ? 2 : 0, ',', ' ') . ' ₪';
}

function renderImage(array $image, string $class = '', string $sizes = '(max-width: 46rem) calc(100vw - 2rem), 420px', bool $eager = false): void
{
    if (str_ends_with(strtolower($image['src']), '.svg')) { render('components/vector-image', compact('image', 'class', 'eager')); return; }
    static $releaseImages;
    if ($releaseImages === null) $releaseImages = is_file(ROOT . '/config/release-images.json') ? json_decode(file_get_contents(ROOT . '/config/release-images.json'), true, 512, JSON_THROW_ON_ERROR) : [];
    $image['src'] = $releaseImages[$image['src']] ?? $image['src'];
    foreach ($image['variants'] as &$variant) $variant['src'] = $releaseImages[$variant['src']] ?? $variant['src'];
    unset($variant);
    render('components/responsive-image', compact('image', 'class', 'sizes', 'eager'));
}

function postPassword(string $key): string
{
    return isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
}
