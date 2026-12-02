<?php
declare(strict_types=1);
function updateProductPhotos(array $photos): int
{
    $database = getDatabase();
    $database->beginTransaction();
    $count = 0;
    try {
        $find = $database->prepare("SELECT id, image, revision FROM products WHERE category = 'homeware' AND name = ?");
        $update = $database->prepare('UPDATE products SET image = ?, revision = revision + 1 WHERE id = ? AND revision = ?');
        foreach ($photos as $name => $image) {
            $find->execute([$name]);
            $row = $find->fetch();
            if (!$row) throw new RuntimeException('Catalogue product not found: ' . $name);
            $json = json_encode($image, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
            if ($row['image'] === $json) continue;
            $update->execute([$json, $row['id'], $row['revision']]);
            if (!$update->rowCount()) throw new RuntimeException('Product photo was edited concurrently');
            $count++;
        }
        $database->commit();
        return $count;
    } catch (Throwable $error) {
        $database->rollBack();
        throw $error;
    }
}
