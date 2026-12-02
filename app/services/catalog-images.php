<?php
declare(strict_types=1);
function prepareCatalogImage(string $filename, string $alt): array
{
    $directory = realpath(ROOT . '/assets/images');
    $sourcePath = realpath($directory . '/' . $filename);
    if (!$sourcePath || !str_starts_with($sourcePath, $directory . DIRECTORY_SEPARATOR) || !is_file($sourcePath)) throw new RuntimeException('Missing catalogue source image');
    $size = getimagesize($sourcePath);
    $config = require ROOT . '/config/images.php';
    if (!$size || $size[0] * $size[1] > $config['max_pixels']) throw new RuntimeException('Invalid catalogue image dimensions');
    $hash = substr(hash_file('sha256', $sourcePath), 0, 12);
    $stem = preg_replace('/[^a-z0-9-]/i', '-', pathinfo($filename, PATHINFO_FILENAME));
    $output = 'assets/images/catalog';
    if (!is_dir(ROOT . '/' . $output)) mkdir(ROOT . '/' . $output, 0755, true);
    $widths = array_values(array_unique([...array_filter($config['widths'], fn($width) => $width < $size[0]), min($size[0], 1600)]));
    sort($widths);
    $variants = [];
    $source = null;
    try {
        foreach ($widths as $width) {
            $height = max(1, (int)round($size[1] * $width / $size[0]));
            $path = "$output/$stem-$hash-$width.webp";
            if (!is_file(ROOT . '/' . $path)) {
                $source ??= imagecreatefromstring(file_get_contents($sourcePath));
                if (!$source) throw new RuntimeException('Cannot decode catalogue image');
                $target = imagecreatetruecolor($width, $height);
                imagealphablending($target, false); imagesavealpha($target, true);
                imagefill($target, 0, 0, imagecolorallocatealpha($target, 0, 0, 0, 127));
                imagecopyresampled($target, $source, 0, 0, 0, 0, $width, $height, $size[0], $size[1]);
                if (!imagewebp($target, ROOT . '/' . $path, $config['quality'])) throw new RuntimeException('Cannot save catalogue variant');
                imagedestroy($target);
            }
            $variants[] = ['src' => $path, 'width' => $width, 'height' => $height];
        }
    } finally {
        if ($source) imagedestroy($source);
    }
    $largest = end($variants);
    return ['src' => $variants[min(1,count($variants)-1)]['src'], 'width' => $largest['width'], 'height' => $largest['height'], 'variants' => $variants, 'alt' => $alt];
}
