<?php
declare(strict_types=1);

$root = str_replace('\\', '/', dirname(__DIR__));
$dist = $root . '/dist';
$expected = ['index.html', '.htaccess', 'llms.txt'];

function addResource(string $url, string $base): void
{
    global $dist, $expected;
    $url = html_entity_decode($url, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    if (preg_match('~^(?:[a-z][a-z0-9+.-]*:|//|#)~i', $url)) return;
    $url = rawurldecode(preg_split('/[?#]/', $url)[0]);
    if ($url === '') return;
    $path = realpath($base . '/' . $url);
    $path = $path === false ? '' : str_replace('\\', '/', $path);
    if (!str_starts_with($path, $dist . '/') || !is_file($path)) throw new RuntimeException('Missing release resource: ' . $url);
    $expected[] = substr($path, strlen($dist) + 1);
}

try {
    foreach ($expected as $name) if (!is_file($dist . '/' . $name)) throw new RuntimeException('Build first: ' . $name);
    $html = file_get_contents($dist . '/index.html');
    if (substr_count($html, '<main') !== 1 || substr_count($html, '<h1') !== 1) throw new RuntimeException('Expected one main/h1');
    preg_match_all('/\b(?:src|href)="([^"]+)"/', $html, $urls);
    foreach ($urls[1] as $url) addResource($url, $dist);
    preg_match_all('/\bsrcset="([^"]+)"/', $html, $sets);
    foreach ($sets[1] as $set) foreach (explode(',', $set) as $candidate) addResource(preg_split('/\s+/', trim($candidate))[0], $dist);
    $css = file_get_contents($dist . '/assets/build/main.css');
    $js = file_get_contents($dist . '/assets/build/main.js');
    if (str_contains($css, '@import') || preg_match('/^\s*(?:import|export)\b/m', $js)) throw new RuntimeException('Unbundled imports');
    preg_match_all('~url\([\x22\x27]?([^\x22\x27)]+)~', $css, $cssUrls);
    foreach ($cssUrls[1] as $url) addResource($url, $dist . '/assets/build');
    foreach (['css' => $css, 'js' => $js] as $extension => $contents) {
        $url = 'assets/build/main.' . $extension . '?v=' . substr(hash('sha256', $contents), 0, 12);
        if (!str_contains($html, $url)) throw new RuntimeException('Invalid version: ' . $extension);
    }
    $config = require $root . '/config/project.php';
    foreach ($config['extra_files'] as $extra) addResource($extra, $dist);
    if (is_file($dist . '/manifest.webmanifest')) {
        $manifest = json_decode(file_get_contents($dist . '/manifest.webmanifest'), true, 512, JSON_THROW_ON_ERROR);
        foreach ($manifest['icons'] ?? [] as $icon) addResource($icon['src'], $dist);
    }
    $llms = file_get_contents($dist . '/llms.txt');
    preg_match_all('/\]\(\.\/index\.html(?:#([^)]*))?\)/', $llms, $links, PREG_SET_ORDER);
    foreach ($links as $link) if (!empty($link[1]) && !str_contains($html, 'id="' . $link[1] . '"')) throw new RuntimeException('Broken llms anchor: ' . $link[1]);
    $actual = [];
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dist, FilesystemIterator::SKIP_DOTS)) as $file) {
        if ($file->isFile()) $actual[] = substr(str_replace('\\', '/', $file->getPathname()), strlen($dist) + 1);
    }
    $expected = array_values(array_unique($expected));
    sort($actual); sort($expected);
    if ($actual !== $expected) throw new RuntimeException('Unexpected or missing files in dist');
    echo 'Release checks passed: ' . count($actual) . " files. Verify rendering and server headers manually.\n";
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . "\n");
    exit(1);
}
