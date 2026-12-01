<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$root = dirname(__DIR__);
$router = __DIR__ . '/.runtime/release-router.php';
file_put_contents($router, '<?php $path = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH); if ($path !== "/" && is_file($_SERVER["DOCUMENT_ROOT"] . $path)) return false; $_SERVER["SCRIPT_NAME"] = "/index.php"; require $_SERVER["DOCUMENT_ROOT"] . "/index.php";');
putenv('DS_STORAGE_DIR=' . $root . '/storage');
$process = proc_open([PHP_BINARY, '-S', '127.0.0.1:8099', '-t', $root . '/dist', $router],
    [0 => ['pipe','r'], 1 => ['file', __DIR__ . '/.runtime/release-server.log', 'a'], 2 => ['file', __DIR__ . '/.runtime/release-server.log', 'a']], $pipes);
if (!is_resource($process)) throw new RuntimeException('Cannot start release preview');
function requestRelease(string $path): array {
    $curl = curl_init('http://127.0.0.1:8099' . $path);
    curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 3]);
    $body = curl_exec($curl); $code = curl_getinfo($curl, CURLINFO_RESPONSE_CODE); curl_close($curl);
    return [$code, $body ?: ''];
}
try {
    for ($i=0;$i<30;$i++) { [$code] = requestRelease('/'); if ($code) break; usleep(100000); }
    $checked=[];
    foreach (['/', '/admin/', '/catalog.json'] as $path) {
        [$code,$body]=requestRelease($path);
        if ($code !== 200) throw new RuntimeException("Release $path status $code");
        if (str_contains($body,'Warning:') || str_contains($body,'Fatal error')) throw new RuntimeException('PHP diagnostics in release');
        preg_match_all('/\\b(?:href|src)="([^"]+)"/', $body, $attributes);
        preg_match_all('/\\bsrcset="([^"]+)"/', $body, $sets);
        $urls=$attributes[1];
        foreach ($sets[1] as $set) foreach(explode(',',$set) as $candidate) $urls[]=preg_split('/\\s+/',trim($candidate))[0];
        foreach(array_unique($urls) as $url) {
            $url=html_entity_decode($url, ENT_QUOTES | ENT_HTML5, 'UTF-8');
            if(!str_starts_with($url,'/assets/'))continue;
            [$assetCode]=requestRelease($url);
            if($assetCode!==200)throw new RuntimeException("Missing release asset $url ($assetCode)");
            $checked[$url]=true;
        }
    }
    if (is_file($root.'/dist/storage/site.sqlite') || glob($root.'/dist/uploads/*.webp')) throw new RuntimeException('Runtime data in dist');
    echo 'PHP release: 3 routes and '.count($checked)." asset URLs passed; no runtime data in dist\n";
} finally {
    proc_terminate($process); proc_close($process);
    if (is_file($router)) unlink($router);
}
