<?php
declare(strict_types=1);

// PHP release builder. PHP + GD/WebP; run from any working directory.
$root = str_replace('\\', '/', dirname(__DIR__));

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

function compileOrderEmailCss(string $entry): string
{
    global $root;
    preg_match_all('/--(order-email-[a-z-]+)\s*:\s*([^;{}]+);/',readSource($root.'/assets/css/base/vars.css'),$matches,PREG_SET_ORDER);
    $tokens=[]; foreach($matches as $match) if(!isset($tokens[$match[1]])) $tokens[$match[1]]=trim($match[2]);
    return rtrim(preg_replace_callback('/var\(--(order-email-[a-z-]+)\)/',function($match) use($tokens) {
        if(!isset($tokens[$match[1]])) throw new RuntimeException('Unknown email token: '.$match[1]);
        return $tokens[$match[1]];
    },compileCss($entry))) . "\n";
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
        $quality = strtolower($match[1]) === 'png' ? IMG_WEBP_LOSSLESS : 85;
        if (str_contains($name, 'cups-branded')) $quality = 90;
        if (str_contains($name, 'illustrated-map')) $quality = 94;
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
    // Rewrite all dynamic templates and initial data, keeping source paths untouched.
    foreach ($files as $name => &$contents) {
        if (preg_match('/\\.(?:tpl|json)$/', $name)) $contents = strtr($contents, $replacements);
        if (str_ends_with($name, '.css')) {
            $cssReplacements = [];
            foreach ($replacements as $from => $to) $cssReplacements['../' . substr($from, 7)] = '../' . substr($to, 7);
            $contents = strtr($contents, $cssReplacements);
        }
    }
    unset($contents);
    $files['config/release-images.json'] = json_encode($replacements, JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    echo 'Raster images: ' . round($before / 1048576, 2) . ' -> ' . round($after / 1048576, 2) . " MiB\n";
    return $files;
}

try {
    $css = compileCss($root . '/assets/css/main.css');
    $modules = [];
    compileJs($root . '/assets/js/landing.js', $modules);
    $js = implode("\n", array_column($modules, 'code'));
    $adminCss = compileCss($root . '/assets/css/admin.css');
    $modules = [];
    compileJs($root . '/assets/js/admin.js', $modules);
    $adminJs = implode("\n", array_column($modules, 'code'));
    $files = ['assets/build/main.css' => $css, 'assets/build/main.js' => $js,
        'assets/build/admin.css' => $adminCss, 'assets/build/admin.js' => $adminJs, 'assets/build/order-email.css'=>compileOrderEmailCss($root.'/assets/css/order-email.css')];
    foreach (['index.php', '.htaccess', 'manifest.webmanifest', 'llms.txt', 'storage/.htaccess', 'uploads/.htaccess'] as $name) $files[$name] = readSource($root . '/' . $name);
    foreach (['app', 'config', 'templates'] as $folder) {
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/' . $folder, FilesystemIterator::SKIP_DOTS));
        foreach ($iterator as $item) {
            $name = substr(str_replace('\\', '/', $item->getPathname()), strlen($root) + 1);
            if ($item->isLink()) throw new RuntimeException('Symlink is not a release input');
            if ($name === 'config/local.php' || !preg_match('/\.(php|tpl|json|sql)$/', $name)) continue;
            $files[$name] = readSource($item->getPathname());
        }
    }
    foreach (['bin/setup.php', 'bin/admin-user.php', 'bin/backup.php', 'bin/migrate-catalog.php', 'bin/migrate-hours.php', 'bin/update-public-copy.php', 'bin/migrate-customer-orders.php', 'bin/send-order-mail.php', 'bin/anonymize-customer-orders.php', 'bin/run-order-worker.php', 'ADMIN-README.md'] as $name) $files[$name] = readSource($root . '/' . $name);
    $urls = [];
    foreach ($files as $name => $contents) {
        if (!str_ends_with($name, '.tpl')) continue;
        preg_match_all('/\\b(?:src|href)="([^"]+)"/', $contents, $attributes);
        foreach ($attributes[1] as $url) if (!str_contains($url, '<?')) $urls[] = $url;
        preg_match_all('/\\bsrcset="([^"]+)"/', $contents, $sets);
        foreach ($sets[1] as $set) { if (str_contains($set, '<?')) continue; foreach (explode(',', $set) as $candidate) {
            $url = preg_split('/\\s+/', trim($candidate))[0];
            if (!str_contains($url, '<?')) $urls[] = $url;
        } }
    }
    $collect = function (mixed $value) use (&$collect, &$urls): void {
        if (is_array($value)) { foreach ($value as $entry) $collect($entry); return; }
        if (!is_string($value)) return;
        if (str_starts_with($value, 'assets/')) $urls[] = $value;
        if (str_starts_with($value, '{')) $collect(json_decode($value, true, 512, JSON_THROW_ON_ERROR));
    };
    $collect(json_decode($files['config/seed.json'], true, 512, JSON_THROW_ON_ERROR));
    foreach ([$css, $adminCss] as $contents) {
        preg_match_all('~url\\([\\x22\\x27]?([^\\x22\\x27)]+)~', $contents, $matches);
        foreach ($matches[1] as $url) if (!isExternal($url)) $urls[] = 'assets/build/' . $url;
    }
    $manifest = json_decode($files['manifest.webmanifest'], true, 512, JSON_THROW_ON_ERROR);
    foreach ($manifest['icons'] as $icon) $urls[] = $icon['src'];
    foreach (array_unique($urls) as $url) {
        if (isExternal($url) || $url === '') continue;
        $url = html_entity_decode($url, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $path = localPath($root, str_replace('assets/build/../', 'assets/', $url));
        $name = substr($path, strlen($root) + 1);
        $files[$name] = readSource($path);
    }
    if (!extension_loaded('gd') || !function_exists('imagewebp')) throw new RuntimeException('GD/WebP required');
    $files = compressReleaseImages($files);
    $dist = $root . '/dist';
    if (is_link($dist)) throw new RuntimeException('dist must not be a symlink');
    // Never clean a directory containing runtime data from an accidental local installation.
    if (is_file($dist . '/storage/site.sqlite') || count(glob($dist . '/uploads/*.webp') ?: [])) throw new RuntimeException('dist contains runtime data. Back it up and move it outside dist before rebuilding.');
    if (is_dir($dist)) {
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dist, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
        foreach ($iterator as $item) if ($item->isLink()) throw new RuntimeException('Symlink in dist');
        foreach ($iterator as $item) { if ($item->isDir()) rmdir($item->getPathname()); else unlink($item->getPathname()); }
    }
    foreach ($files as $name => $data) writeOutput($dist . '/' . $name, $data);
    foreach (['main.css' => $css, 'main.js' => $js, 'admin.css' => $adminCss, 'admin.js' => $adminJs, 'order-email.css'=>$files['assets/build/order-email.css']] as $name => $data) writeOutput($root . '/assets/build/' . $name, $data);
    echo 'Built PHP dist: ' . count($files) . " files\n";
} catch (Throwable $error) {
    fwrite(STDERR, $error->getMessage() . "\n");
    exit(1);
}
