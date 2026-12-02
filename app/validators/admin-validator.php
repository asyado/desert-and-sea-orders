<?php
declare(strict_types=1);
function validateAdminValues(array $fields, array $current, bool $settings = false): array
{
    $values = [];
    $errors = [];
    $isBeans = isset($fields['packages']) && postText('category') === 'beans';
    foreach ($fields as $key => $field) {
        if (!empty($field['readonly'])) continue;
        $type = $field['type'] ?? 'text';
        if (in_array($type, ['image', 'packages'], true)) continue;
        if ($isBeans && in_array($key, ['price', 'unit'], true)) continue;
        $value = postText($key);
        if ($type === 'checkbox') { $values[$key] = isset($_POST[$key]) ? 1 : 0; continue; }
        $values[$key] = $value;
        if ((!empty($field['required']) || ($settings && !in_array($type, ['image'], true))) && $value === '') $errors[$key] = 'Заполните это поле.';
        if (strlen($value) > ($type === 'textarea' ? 12000 : 1200)) $errors[$key] = 'Сократите текст.';
        if ($type === 'select' && !array_key_exists($value, $field['options'])) $errors[$key] = 'Выберите значение из списка.';
        if ($type === 'number') {
            if ($value === '' && empty($field['required'])) $value = '0';
            if (!preg_match('/^\d{1,8}$/D', $value)) $errors[$key] = 'Введите целое неотрицательное число (до 8 цифр).';
            else $values[$key] = (int)$value;
        }
        if ($type === 'money') {
            if (!preg_match('/^\d{1,6}(?:[.,]\d{1,2})?$/D', $value)) $errors[$key] = 'Введите цену от 0 до 999999,99.';
            else $values[$key] = (int)round((float)str_replace(',', '.', $value) * 100);
        }
        if ($type === 'email' && !filter_var($value, FILTER_VALIDATE_EMAIL)) $errors[$key] = 'Укажите корректный email.';
        if ($type === 'tel' && !preg_match('/^\+?[\d ()-]{7,30}$/D', $value)) $errors[$key] = 'Укажите телефон с кодом города или страны.';
        if ($type === 'url' && (!filter_var($value, FILTER_VALIDATE_URL) || !in_array(strtolower(parse_url($value, PHP_URL_SCHEME) ?? ''), ['http', 'https'], true))) $errors[$key] = 'Укажите полный адрес https:// или http://.';
        if ($type === 'date' && ($value !== '' || !empty($field['required']))) {
            $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
            if (!$date || $date->format('Y-m-d') !== $value) $errors[$key] = 'Укажите существующую дату.';
        }
        if ($type === 'time' && $value !== '' && !preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D', $value)) $errors[$key] = 'Укажите время в формате ЧЧ:ММ.';
        if ($key === 'rating' && (!preg_match('/^[0-5](?:[.,]\d)?$/D', $value) || (float)str_replace(',', '.', $value) > 5)) $errors[$key] = 'Рейтинг должен быть от 0 до 5.';
    }
    if (isset($fields['packages'])) {
        $packages = [];
        if ($isBeans) {
            $enabled = is_array($_POST['package_enabled'] ?? null) ? $_POST['package_enabled'] : [];
            $prices = is_array($_POST['package_prices'] ?? null) ? $_POST['package_prices'] : [];
            foreach ([250, 500, 1000] as $weight) {
                if (!isset($enabled[$weight])) continue;
                $price = is_string($prices[$weight] ?? null) ? trim($prices[$weight]) : '';
                if (!preg_match('/^\\d{1,6}(?:[.,]\\d{1,2})?$/D', $price)) $errors['packages'] = 'Для каждой включённой фасовки укажите цену от 0 до 999999,99.';
                else $packages[$weight] = (int)round((float)str_replace(',', '.', $price) * 100);
            }
            if (!$packages && !isset($errors['packages'])) $errors['packages'] = 'Включите хотя бы одну фасовку и укажите её цену.';
            if ($packages) {
                $values['price'] = reset($packages);
                $values['unit'] = getPackageLabel((int)array_key_first($packages));
            }
        }
        $values['packages'] = json_encode((object)$packages, JSON_THROW_ON_ERROR);
    }
    if (isset($fields['end_date'])) {
        if (($values['end_date'] ?? '') === '') $values['end_date'] = $values['date'] ?? '';
        if (!isset($errors['date']) && !isset($errors['end_date']) && $values['end_date'] < $values['date']) $errors['end_date'] = 'Последний день не может быть раньше начала периода.';
    }
    if (isset($fields['opens']) && empty($values['closed']) && (empty($values['opens']) || empty($values['closes']) || $values['opens'] >= $values['closes'])) $errors['closes'] = 'Для рабочего дня задайте открытие раньше закрытия.';
    return [$values, $errors];
}
function validateAdminImages(array $fields, array $current, array &$values, array &$errors, array &$created, bool $settings): void
{
    foreach ($fields as $key => $field) {
        if (($field['type'] ?? '') !== 'image') continue;
        $image = $current[$key] ?? null;
        if (is_string($image) && $image !== '') $image = json_decode($image, true, 512, JSON_THROW_ON_ERROR);
        $gallery = $image['gallery'] ?? [];
        try {
            if (isset($_FILES[$key]) && $_FILES[$key]['error'] !== UPLOAD_ERR_NO_FILE) {
                $image = saveUploadedImage($_FILES[$key]);
                $created[] = $image;
            }
            if (!$image) { $errors[$key] = 'Выберите изображение.'; continue; }
            $image['alt'] = postText($key . '_alt');
            if (strlen($image['alt']) > 1200) { $errors[$key] = 'Сократите описание изображения.'; continue; }
            if (!empty($field['gallery'])) {
                if (isset($_POST[$key . '_gallery_clear'])) $gallery = [];
                $files = $_FILES[$key . '_gallery'] ?? null;
                if ($files && is_array($files['error'])) {
                    $indexes = array_keys(array_filter($files['error'], fn($error) => $error !== UPLOAD_ERR_NO_FILE));
                    if (count($indexes) > 2) throw new DomainException('Выберите не больше двух дополнительных фото.');
                    if ($indexes) {
                        $gallery = [];
                        foreach ($indexes as $index) {
                            $upload = [];
                            foreach (['name', 'type', 'tmp_name', 'error', 'size'] as $part) $upload[$part] = $files[$part][$index];
                            $photo = saveUploadedImage($upload);
                            $created[] = $photo;
                            $photo['alt'] = $image['alt'] . ' — дополнительное фото ' . (count($gallery) + 1);
                            $gallery[] = $photo;
                        }
                    }
                }
                $image['gallery'] = $gallery;
            }
            $values[$key] = $settings ? $image : json_encode($image, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        } catch (DomainException $error) { $errors[$key] = $error->getMessage(); }
    }
}
