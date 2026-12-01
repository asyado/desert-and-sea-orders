<?php
declare(strict_types=1);

// Static release builder. PHP + GD/WebP; run from any working directory.
$root = str_replace('\\', '/', dirname(__DIR__));
$config = require $root . '/config/project.php';
$preview = in_array('--preview', $argv, true);
if (!$preview && ($config['status'] !== 'ready' || trim($config['name']) === '')) {
    fwrite(STDERR, "Fill the brief, replace the starter content and set config/project.php to ready. For local checks use --preview.\n");
    exit(1);
}

function readSource(string $path): string
{
    $data = file_get_contents($path);
    if ($data === false) throw new RuntimeException("Cannot read: $path");
    return preg_replace('/^\xEF\xBB\xBF/', '', $data);
}

function localPath(string $base, string $url): string
{
    global $root;
    $path = realpath($base . '/' . preg_split('/[?#]/', $url)[0]);
    $path = $path === false ? '' : str_replace('\\', '/', $path);
    if (!str_starts_with($path, $root . '/') || !is_file($path)) {
        throw new RuntimeException("Missing or unsafe resource: $url (from $base)");
    }
    return $path;
}

function isExternal(string $url): bool
{
    return preg_match('~^(?:[a-z][a-z0-9+.-]*:|//|#)~i', $url) === 1;
}

function compileCss(string $path, array $stack = []): string
{
    global $root;
    if (in_array($path, $stack, true)) throw new RuntimeException("CSS import cycle: $path");
    $stack[] = $path;
    $css = readSource($path);
    // Rebase each source's URLs before expanding its imports.
    $css = preg_replace_callback('~url\(\s*([\x22\x27]?)([^)\x22\x27]+)\1\s*\)~', function ($m) use ($path, $root) {
        if (isExternal($m[2])) return $m[0];
        $asset = localPath(dirname($path), $m[2]);
        return 'url("../' . substr($asset, strlen($root . '/assets/')) . '")';
    }, preg_replace_callback('~@import\s+url\([\x22\x27]([^\x22\x27]+)[\x22\x27]\);~', function ($m) use ($path, $stack) {
        return '/*IMPORT:' . base64_encode(compileCss(localPath(dirname($path), $m[1]), $stack)) . '*/';
    }, $css));
    $css = preg_replace_callback('~/\*IMPORT:([A-Za-z0-9+/=]+)\*/~', fn($m) => base64_decode($m[1]), $css);
    if (str_contains($css, '@import')) throw new RuntimeException("Unsupported CSS import: $path");
    return $css;
}

function compileJs(string $path, array &$modules, array $stack = []): string
{
    if (isset($modules[$path])) return $modules[$path]['id'];
    if (in_array($path, $stack, true)) throw new RuntimeException("JS import cycle: $path");
    $stack[] = $path;
    $source = readSource($path);
    $source = preg_replace_callback('~^import\s*\{([^}]+)\}\s*from\s*[\x22\x27]([^\x22\x27]+)[\x22\x27];\s*$~m', function ($m) use ($path, &$modules, $stack) {
        $id = compileJs(localPath(dirname($path), $m[2]), $modules, $stack);
        $bindings = preg_replace('/\s+as\s+/', ': ', trim($m[1]));
        return "const { $bindings } = $id;\n";
    }, $source);
    preg_match_all('/^export\s+(?:async\s+)?(?:function|const|class)\s+(\w+)/m', $source, $exports);
    $source = preg_replace('/^export\s+(?=(?:async\s+)?(?:function|const|class)\s)/m', '', $source);
    if (preg_match('/\b(?:import|export)\s*(?:[({*\x22\x27]|\w)/', $source)) {
        throw new RuntimeException("Unsupported JS import/export: $path");
    }
    $id = '__module' . count($modules);
    $modules[$path] = ['id' => $id, 'code' => "const $id = (() => {\n$source\nreturn {" . implode(',', $exports[1]) . "};\n})();\n"];
    return $id;
}

function writeOutput(string $path, string $data): void
{
    if (!is_dir(dirname($path)) && !mkdir(dirname($path), 0777, true)) throw new RuntimeException("Cannot create: $path");
    if (file_put_contents($path, $data) === false) throw new RuntimeException("Cannot write: $path");
}

function compressReleaseImages(array $files): array
{
    global $config;
    $rasters = array_filter(array_keys($files), fn($name) => preg_match('~^assets/images/.*\.(png|jpe?g)$~i', $name));
    if (!$rasters) return $files;
    if (!extension_loaded('gd') || !function_exists('imagewebp') || !(imagetypes() & IMG_WEBP)) {
        throw new RuntimeException('Release needs PHP GD with WebP support; enable extension=gd.');
    }
    $replacements = [];
    $before = 0;
    $after = 0;
    foreach (array_keys($files) as $name) {
        // Apple/manifest icons remain PNG; only on-page raster graphics are converted.
        if (!preg_match('~^assets/images/.*\.(png|jpe?g)$~i', $name, $match)) continue;
        $original = $files[$name];
        $before += strlen($original);
        $image = imagecreatefromstring($original);
        if ($image === false) throw new RuntimeException("Cannot decode $name");
        imagepalettetotruecolor($image);
        imagealphablending($image, false);
        imagesavealpha($image, true);
        $quality = strtolower($match[1]) === 'png' ? IMG_WEBP_LOSSLESS : $config['image_quality'];
        foreach ($config['image_quality_overrides'] as $pattern => $override) {
            if (fnmatch($pattern, $name)) $quality = $override;
        }
        if (!is_int($quality) || ($quality !== IMG_WEBP_LOSSLESS && ($quality < 0 || $quality > 100))) {
            throw new RuntimeException('Image quality must be 0..100 or IMG_WEBP_LOSSLESS.');
        }
        ob_start();
        try {
            if (!imagewebp($image, null, $quality)) throw new RuntimeException("WebP encoding failed: $name");
            $encoded = ob_get_contents();
        } finally {
            ob_end_clean();
            imagedestroy($image);
        }
        if (!$encoded) throw new RuntimeException("Empty WebP: $name");
        // Keep the original when WebP would be larger.
        if (strlen($encoded) < strlen($original)) {
            $target = preg_replace('/\.(png|jpe?g)$/i', '.webp', $name);
            if (isset($files[$target])) throw new RuntimeException("Duplicate image path: $target");
            $files[$target] = $encoded;
            unset($files[$name]);
            $replacements[$name] = $target;
            $after += strlen($encoded);
        } else {
            $after += strlen($original);
        }
    }
    // Rewrite release references; source assets and Retina descriptors stay intact.
    $files['index.html'] = strtr($files['index.html'], $replacements);
    $cssReplacements = [];
    foreach ($replacements as $from => $to) {
        $cssReplacements['../' . substr($from, strlen('assets/'))] = '../' . substr($to, strlen('assets/'));
    }
    $files['assets/build/main.css'] = strtr($files['assets/build/main.css'], $cssReplacements);
    $version = substr(hash('sha256', $files['assets/build/main.css']), 0, 12);
    $files['index.html'] = preg_replace('/assets\/build\/main\.css\?v=[a-f0-9]{12}/', 'assets/build/main.css?v=' . $version, $files['index.html']);
    echo 'Raster images: ' . round($before / 1048576, 2) . ' -> ' . round($after / 1048576, 2) . " MiB\n";
    return $files;
}

try {
    $css = compileCss(localPath($root, $config['css_entry']));
    $modules = [];
    compileJs(localPath($root, $config['js_entry']), $modules);
    $js = implode("\n", array_column($modules, 'code'));
    $html = readSource($root . '/index.html');
    if (!$preview && (stripos($html, 'noindex') !== false || str_contains($html, 'HTML Landing Starter') || str_contains(readSource($root . '/llms.txt'), 'HTML Landing Starter'))) {
        throw new RuntimeException('Production still contains starter content or noindex.');
    }
    if (!str_contains($html, 'href="' . $config['css_entry'] . '"') || !str_contains($html, 'src="' . $config['js_entry'] . '"')) {
        throw new RuntimeException('index.html must connect the configured CSS/JS entries.');
    }
    $html = str_replace('href="' . $config['css_entry'] . '"', 'href="assets/build/main.css?v=' . substr(hash('sha256', $css), 0, 12) . '"', $html);
    $html = str_replace('src="' . $config['js_entry'] . '"', 'src="assets/build/main.js?v=' . substr(hash('sha256', $js), 0, 12) . '"', $html);
    $files = ['index.html' => $html, 'assets/build/main.css' => $css, 'assets/build/main.js' => $js,
        '.htaccess' => readSource($root . '/.htaccess')];
    foreach ($config['extra_files'] as $extra) {
        $path = localPath($root, $extra);
        $relative = substr($path, strlen($root) + 1);
        $files[$relative] = readSource($path);
    }
    if (!isset($files['llms.txt'])) throw new RuntimeException('llms.txt is mandatory.');
    $urls = [];
    preg_match_all('/\b(?:src|href)="([^"]+)"/', $html, $attrs);
    $urls = $attrs[1];
    preg_match_all('/\bsrcset="([^"]+)"/', $html, $sets);
    foreach ($sets[1] as $set) foreach (explode(',', $set) as $candidate) $urls[] = preg_split('/\s+/', trim($candidate))[0];
    preg_match_all('~url\([\x22\x27]?([^\x22\x27)]+)~', $css, $cssUrls);
    foreach ($cssUrls[1] as $url) {
        if (!isExternal($url)) $urls[] = 'assets/build/' . $url;
    }
    if (isset($files['manifest.webmanifest'])) {
        $manifest = json_decode($files['manifest.webmanifest'], true, 512, JSON_THROW_ON_ERROR);
        foreach ($manifest['icons'] ?? [] as $icon) $urls[] = $icon['src'];
    }
    foreach ($urls as $url) {
        if (isExternal($url)) continue;
        $url = html_entity_decode($url, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        if (str_starts_with($url, 'assets/build/')) {
            $relative = preg_split('/[?#]/', $url)[0];
            if (isset($files[$relative])) continue;
        }
        $path = localPath($root, str_replace('assets/build/../', 'assets/', $url));
        $files[substr($path, strlen($root) + 1)] = readSource($path);
    }
    $files = compressReleaseImages($files);
    // Only touch the fixed dist directory, and never follow symlinks.
    $dist = $root . '/dist';
    if (is_link($dist)) throw new RuntimeException('dist must not be a symlink');
    if (is_dir($dist)) {
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dist, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
        foreach ($iterator as $item) {
            if ($item->isLink()) throw new RuntimeException('Symlink in dist: ' . $item->getPathname());
        }
        foreach ($iterator as $item) {
            if ($item->isDir()) rmdir($item->getPathname()); else unlink($item->getPathname());
        }
    }
    foreach ($files as $name => $data) writeOutput($dist . '/' . $name, $data);
    writeOutput($root . '/assets/build/main.css', $css);
    writeOutput($root . '/assets/build/main.js', $js);
    echo 'Built dist: ' . count($files) . " files\n";
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . "\n");
    exit(1);
}
