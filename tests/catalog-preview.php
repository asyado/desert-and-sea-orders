<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$root = dirname(__DIR__);
$target = $root . '/qa-catalog-preview';
if (file_exists($target)) throw new RuntimeException('Preview already exists; refusing to overwrite');
mkdir($target, 0755);
file_put_contents($target . '/.qa-catalog-marker', 'owned-by-catalog-tests');
$iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/dist', FilesystemIterator::SKIP_DOTS));
foreach ($iterator as $file) {
    if ($file->isLink()) throw new RuntimeException('Symlink in dist');
    $relative = substr($file->getPathname(), strlen($root . '/dist/'));
    $destination = $target . '/' . $relative;
    if (!is_dir(dirname($destination))) mkdir(dirname($destination),0755,true);
    copy($file->getPathname(),$destination);
}
file_put_contents($target . '/.htaccess', "\nSetEnv DS_STORAGE_DIR " . $target . "/storage\n", FILE_APPEND);
putenv('DS_STORAGE_DIR=' . $target . '/storage');
exec(escapeshellarg(PHP_BINARY).' '.escapeshellarg($target.'/bin/setup.php'), $output, $code);
if ($code) throw new RuntimeException('Preview setup failed');
$database = new PDO('sqlite:'.$target.'/storage/site.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$credentials=['username'=>'catalogqa','password'=>bin2hex(random_bytes(16))];
$database->prepare('INSERT INTO administrators(id,username,password_hash) VALUES(1,?,?)')->execute([$credentials['username'],password_hash($credentials['password'],PASSWORD_ARGON2ID)]);
file_put_contents(__DIR__.'/.runtime/catalog-credentials.json',json_encode($credentials));
echo "Isolated preview ready.\n";
