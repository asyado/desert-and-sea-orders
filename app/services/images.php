<?php
declare(strict_types=1);
function saveUploadedImage(array $file): array
{
    $config = require ROOT . '/config/images.php';
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) throw new DomainException('Файл не загружен. Проверьте размер и повторите выбор.');
    if (!is_uploaded_file($file['tmp_name']) || $file['size'] > $config['max_bytes']) throw new DomainException('Максимальный размер изображения — 8 МБ.');
    $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (!in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true) || !in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) throw new DomainException('Допустимы только JPG, PNG и WebP.');
    $size = getimagesize($file['tmp_name']);
    if (!$size || $size[0] < 1 || $size[1] < 1 || $size[0] * $size[1] > $config['max_pixels']) throw new DomainException('Изображение не декодируется или превышает 20 мегапикселей.');
    $source = imagecreatefromstring(file_get_contents($file['tmp_name']));
    if (!$source) throw new DomainException('Не удалось открыть изображение.');
    $widths = array_values(array_unique([...array_filter($config['widths'], fn($width) => $width < $size[0]), min($size[0], 1600)]));
    sort($widths);
    $prefix = 'uploads/' . bin2hex(random_bytes(16));
    $variants = [];
    try {
        foreach ($widths as $width) {
            $height = max(1, (int)round($size[1] * $width / $size[0]));
            $target = imagecreatetruecolor($width, $height);
            imagealphablending($target, false);
            imagesavealpha($target, true);
            imagefill($target, 0, 0, imagecolorallocatealpha($target, 0, 0, 0, 127));
            imagecopyresampled($target, $source, 0, 0, 0, 0, $width, $height, $size[0], $size[1]);
            $path = "$prefix-$width.webp";
            if (!imagewebp($target, ROOT . '/' . $path, $config['quality'])) throw new RuntimeException('Cannot write uploaded image');
            imagedestroy($target);
            $variants[] = ['src' => $path, 'width' => $width, 'height' => $height];
        }
    } catch (Throwable $error) {
        foreach ($variants as $variant) if (is_file(ROOT . '/' . $variant['src'])) unlink(ROOT . '/' . $variant['src']);
        throw $error;
    } finally {
        imagedestroy($source);
    }
    $largest = end($variants);
    return ['src' => $variants[min(1, count($variants) - 1)]['src'], 'width' => $largest['width'], 'height' => $largest['height'], 'variants' => $variants, 'alt' => ''];
}
function removeNewImages(array $images): void
{
    foreach ($images as $image) foreach ($image['variants'] as $variant) {
        if (preg_match('~^uploads/[a-f0-9]{32}-[0-9]+\.webp$~D', $variant['src']) && is_file(ROOT . '/' . $variant['src'])) unlink(ROOT . '/' . $variant['src']);
    }
}
