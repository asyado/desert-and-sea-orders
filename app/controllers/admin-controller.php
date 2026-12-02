<?php
declare(strict_types=1);
require_once ROOT . '/app/services/auth.php';
require_once ROOT . '/app/services/images.php';
require_once ROOT . '/app/models/admin-model.php';
require_once ROOT . '/app/models/admin-order-model.php';
require_once ROOT . '/app/controllers/admin-order-controller.php';
require_once ROOT . '/app/validators/admin-validator.php';

function prepareAdminFields(array $fields, array $values, array $errors): array
{
    foreach ($fields as $key => &$field) {
        $field['type'] ??= 'text';
        $value = $values[$key] ?? ($field['type'] === 'checkbox' ? 1 : ($field['type'] === 'number' ? 0 : ''));
        if ($field['type'] === 'money' && is_numeric($value)) $value = number_format((int)$value / 100, 2, '.', '');
        if ($field['type'] === 'image' && is_string($value)) $value = $value !== '' ? json_decode($value, true, 512, JSON_THROW_ON_ERROR) : null;
        if ($field['type'] === 'packages') {
            $packages = is_string($value) && $value !== '' ? json_decode($value, true, 512, JSON_THROW_ON_ERROR) : [];
            $field['packages'] = [];
            foreach ([250, 500, 1000] as $weight) {
                $isPost = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
                $price = $isPost ? ($_POST['package_prices'][$weight] ?? '') : (isset($packages[$weight]) ? number_format($packages[$weight] / 100, 2, '.', '') : '');
                $field['packages'][] = ['weight' => $weight, 'label' => getPackageLabel($weight),
                    'enabled' => $isPost ? isset($_POST['package_enabled'][$weight]) : isset($packages[$weight]),
                    'price' => is_string($price) ? $price : ''];
            }
        }
        $field['value'] = $value;
        if ($field['type'] === 'image') $field['alt'] = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST' ? postText($key . '_alt') : ($value['alt'] ?? '');
        $field['error'] = $errors[$key] ?? '';
        $field['id'] = 'field-' . $key;
        $field['key'] = $key;
    }
    return $fields;
}
function renderAdminPage(string $view, array $data = []): void
{
    $sections = require ROOT . '/config/admin.php';
    unset($sections['products']);
    $groups = ['contacts' => 'Контакты', 'hero' => 'Первый экран', 'cafe' => 'Секция меню', 'beans' => 'Секция зёрен',
        'homeware' => 'Секция посуды', 'rating' => 'Рейтинг', 'seo' => 'SEO'];
    $currentSection=$data['section']??'';
    $workspaceLinks=[];
    foreach (['customer-orders'=>'Заказы покупателей','contacts'=>'Контент сайта','visual'=>'Редактировать на странице','order-mail'=>'Почта SMTP'] as $key=>$label) {
        $active=$key==='contacts'?!in_array($currentSection,['customer-orders','order-mail','visual'],true):$currentSection===$key;
        $workspaceLinks[]=['url'=>siteUrl('admin/?section='.$key),'label'=>$label,'active'=>$active,'orders'=>$key==='customer-orders'];
    }
    $flash = $_SESSION['flash'] ?? '';
    unset($_SESSION['flash']);
    render('admin/layout', $data + ['view' => $view, 'workspaceLinks'=>$workspaceLinks, 'sections' => $sections, 'groups' => $groups,
        'orderEmbedded' => $view==='customer-order' && ($_GET['embedded']??'')==='1', 'ordersWorkspace' => in_array($data['section'] ?? '', ['customer-orders','order-mail'], true), 'authenticated' => isAdministratorAuthenticated(), 'flash' => $flash, 'section' => '', 'errors' => []]);
}
function showAdmin(): void
{
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex, nofollow');
    $orderFrame=($_GET['section']??'')==='customer-orders' && (int)($_GET['id']??0)>0 && ($_GET['embedded']??'')==='1';
    header('X-Frame-Options: '.($orderFrame?'SAMEORIGIN':'DENY'));
    header("Content-Security-Policy: default-src 'self'; img-src 'self'; style-src 'self'; script-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors ".($orderFrame?"'self'":"'none'"));
    startAdminSession();
    $section = is_string($_GET['section'] ?? null) ? $_GET['section'] : 'customer-orders';
    $post = $_SERVER['REQUEST_METHOD'] === 'POST';
    if (!in_array($_SERVER['REQUEST_METHOD'], ['GET', 'POST'], true)) { http_response_code(405); exit; }
    $reorder = $post && (($_GET['action'] ?? '') === 'reorder' || $section === 'visual');
    if ($reorder && !isAdministratorAuthenticated()) { sendAdminOrderResult(401, ['success' => false, 'errors' => ['order' => 'Сессия завершена. Войдите снова и повторите перемещение.']]); return; }
    if ($post && !checkCsrf()) {
        if ($reorder) { sendAdminOrderResult(403, ['success' => false, 'errors' => ['order' => 'Сессия формы устарела. Обновите страницу.']]); return; }
        http_response_code(403);
        renderAdminPage('message', ['title' => 'Форма устарела', 'message' => 'Изменения не сохранены. Обновите страницу и повторите действие.']);
        return;
    }
    if (!isAdministratorAuthenticated()) {
        $errors = [];
        if ($post && $section === 'login') {
            if (authenticateAdministrator(substr(postText('username'), 0, 40), postPassword('password'))) redirectTo('admin/');
            $errors['password'] = 'Не удалось войти. Проверьте данные; после пяти неудачных попыток подождите 15 минут.';
            http_response_code(422);
        }
        renderAdminPage('login', ['title' => 'Вход в админку', 'section' => 'login', 'errors' => $errors,
            'fields' => prepareAdminFields(['username' => ['label' => 'Логин', 'required' => true, 'autocomplete' => 'username'],
                'password' => ['label' => 'Пароль', 'type' => 'password', 'required' => true, 'autocomplete' => 'current-password']],
                ['username' => postText('username'), 'password' => ''], $errors), 'hasAdmin' => (bool)getAdministrator()]);
        return;
    }
    if ($section === 'logout') {
        if ($post) { logoutAdministrator(); redirectTo('admin/'); }
        redirectTo('admin/');
    }
    if ($section === 'visual') { require ROOT . '/app/controllers/visual-editor-controller.php'; showVisualEditor($post); return; }
    if ($section === 'order-mail') { require ROOT . '/app/controllers/admin-order-mail-controller.php'; showAdminOrderMail($post); return; }
    if ($section === 'customer-orders') { require ROOT . '/app/controllers/admin-customer-orders-controller.php'; showAdminCustomerOrders($post); return; }
    if ($section === 'password') { showPasswordForm($post); return; }
    $definitions = require ROOT . '/config/admin.php';
    if ($section !== 'products' && isset($definitions[$section])) { showAdminRecords($section, $definitions[$section], $post); return; }
    $contentFields = require ROOT . '/config/content-fields.php';
    $fields = array_filter($contentFields, fn($field) => $field['group'] === $section);
    if ($fields) { showSettingsForm($section, $fields, $post); return; }
    http_response_code(404);
    renderAdminPage('message', ['title' => 'Раздел не найден', 'message' => 'Выберите раздел в навигации.']);
}
function showPasswordForm(bool $post): void
{
    $fields = ['current_password' => ['label' => 'Текущий пароль', 'type' => 'password', 'autocomplete' => 'current-password', 'required' => true],
        'new_password' => ['label' => 'Новый пароль: минимум 8 символов', 'type' => 'password', 'autocomplete' => 'new-password', 'required' => true],
        'repeat_password' => ['label' => 'Повторите новый пароль', 'type' => 'password', 'autocomplete' => 'new-password', 'required' => true]];
    $errors = [];
    if ($post) {
        $admin = getAdministrator();
        if (!password_verify(postPassword('current_password'), $admin['password_hash'])) $errors['current_password'] = 'Текущий пароль неверен.';
        $password = postPassword('new_password');
        if (!hasMinimumPasswordLength($password)) $errors['new_password'] = 'Нужно минимум 8 символов.';
        if ($password !== postPassword('repeat_password')) $errors['repeat_password'] = 'Пароли не совпадают.';
        if (!$errors) {
            replaceAdministratorPassword(createPasswordHash($password));
            session_regenerate_id(true);
            $_SESSION['version'] = (int)getAdministrator()['version'];
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            $_SESSION['flash'] = 'Пароль изменён. Другие сессии завершены.';
            redirectTo('admin/?section=password');
        }
        http_response_code(422);
    }
    renderAdminPage('edit', ['title' => 'Смена пароля', 'section' => 'password', 'fields' => prepareAdminFields($fields, [], $errors), 'errors' => $errors, 'revision' => 0, 'id' => 0, 'settingsForm' => false]);
}
function showSettingsForm(string $section, array $fields, bool $post): void
{
    $current = getSettings();
    $values = $current;
    $revisions = getSettingRevisions($fields);
    $errors = [];
    if ($post) {
        [$input, $errors] = validateAdminValues($fields, $current, true);
        $created = [];
        if (!$errors) validateAdminImages($fields, $current, $input, $errors, $created, true);
        if (!$errors) {
            try {
                saveSettings($input, is_array($_POST['revisions'] ?? null) ? $_POST['revisions'] : []);
                $_SESSION['flash'] = 'Изменения сохранены.';
                redirectTo('admin/?section=' . $section);
            } catch (DomainException $error) { $errors['_global'] = $error->getMessage(); http_response_code(409); }
        }
        removeNewImages($created);
        $values = array_replace($current, $input);
        foreach ($fields as $key => $field) if ($field['type'] === 'image') $values[$key] = $current[$key];
        $revisions = is_array($_POST['revisions'] ?? null) ? $_POST['revisions'] : [];
        if (http_response_code() !== 409) http_response_code(422);
    }
    $title = ['contacts' => 'Контакты', 'hero' => 'Первый экран', 'cafe' => 'Секция меню', 'beans' => 'Секция зёрен', 'homeware' => 'Секция посуды', 'rating' => 'Рейтинг', 'seo' => 'SEO'][$section];
    renderAdminPage('edit', ['title' => $title, 'section' => $section, 'fields' => prepareAdminFields($fields, $values, $errors),
        'errors' => $errors, 'settingsForm' => true, 'revisions' => $revisions, 'revision' => 0, 'id' => 0]);
}
function showAdminRecords(string $section, array $definition, bool $post): void
{
    $action = is_string($_GET['action'] ?? null) ? $_GET['action'] : 'list';
    $id = max(0, (int)($_GET['id'] ?? 0));
    if ($action === 'reorder' && $post) { showAdminOrder($definition); return; }
    $fields = $definition['fields'];
    if (isset($definition['filter_category'])) $fields['category']['options'] = [$definition['filter_category'] => $definition['label']];
    if ($section === 'menu') $fields['category_id']['options'] = getCategoryOptions();
    if ($action === 'list' && !$post) {
        $archived = $definition['archive'] && ($_GET['archived'] ?? '') === '1';
        $list = getAdminList($definition['table'], (int)($_GET['page'] ?? 1), $archived, $definition['archive'], $definition['filter_category'] ?? null);
        $reorderable = !$archived && in_array($definition['table'], ['menu_items', 'products'], true);
        $categoryNames = $section === 'menu' ? getCategoryOptions() : [];
        foreach ($list['rows'] as &$row) {
            $row['order_group'] = $definition['table'] === 'menu_items' ? (string)$row['category_id'] : (string)($row['category'] ?? '');
            $row['group_label'] = $definition['table'] === 'menu_items' ? ($categoryNames[$row['category_id']] ?? '') : (($row['category'] ?? '') === 'beans' ? 'Зёрна' : 'Посуда и одежда');
        }
        unset($row);
        $orderSnapshot = $reorderable ? getAdminOrderSnapshot(getAdminOrderRows($definition)) : '';
        renderAdminPage('list', $list + ['title' => $definition['label'], 'section' => $section, 'definition' => $definition, 'archived' => $archived, 'reorderable' => $reorderable, 'orderSnapshot' => $orderSnapshot]);
        return;
    }
    if (!in_array($action, ['edit', 'archive'], true) || (!$id && !$definition['create'])) {
        http_response_code(404); renderAdminPage('message', ['title' => 'Действие недоступно', 'message' => 'Вернитесь к списку.']); return;
    }
    $current = $id ? getAdminRecord($definition['table'], $id) : [];
    if ($id && !$current) { http_response_code(404); renderAdminPage('message', ['title' => 'Запись не найдена', 'message' => 'Вернитесь к списку.']); return; }
    if ($id && isset($definition['filter_category']) && $current['category'] !== $definition['filter_category']) {
        http_response_code(404); renderAdminPage('message', ['title' => 'Товар не найден', 'message' => 'Этот товар находится в другом разделе каталога.']); return;
    }
    $errors = [];
    if ($action === 'archive') {
        if (!$definition['archive'] || !$id) { http_response_code(404); return; }
        if ($post) {
            try {
                archiveAdminRecord($definition['table'], $id, (int)postText('revision'), empty($current['archived']));
                $_SESSION['flash'] = empty($current['archived']) ? 'Запись перенесена в архив. Её можно восстановить.' : 'Запись восстановлена.';
                redirectTo('admin/?section=' . $section);
            } catch (DomainException $error) { $errors['_global'] = $error->getMessage(); http_response_code(409); }
        }
        renderAdminPage('archive', ['title' => empty($current['archived']) ? 'Перенести в архив' : 'Восстановить запись', 'section' => $section, 'row' => $current, 'errors' => $errors]);
        return;
    }
    if (!empty($current['archived'])) { redirectTo('admin/?section=' . $section . '&archived=1'); }
    $values = $current;
    $revision = (int)($current['revision'] ?? 0);
    if ($post) {
        [$input, $errors] = validateAdminValues($fields, $current);
        $created = [];
        if (!$errors) validateAdminImages($fields, $current, $input, $errors, $created, false);
        if (!$errors) {
            try {
                saveAdminRecord($definition['table'], $input, $id, (int)postText('revision'));
                $_SESSION['flash'] = 'Изменения сохранены.';
                redirectTo('admin/?section=' . $section);
            } catch (DomainException $error) { $errors['_global'] = $error->getMessage(); http_response_code(409); }
            catch (PDOException $error) {
                if (($error->errorInfo[1] ?? 0) !== 19) throw $error;
                $errors['_global'] = 'Такая дата уже существует или выбранная категория недоступна. Проверьте поля.';
            }
        }
        removeNewImages($created);
        $values = array_replace($current, $input);
        if (isset($input['price']) && isset($fields['price']) && ($fields['price']['type'] ?? '') === 'money' && isset($errors['price'])) $fields['price']['type'] = 'text';
        foreach ($fields as $key => $field) if (($field['type'] ?? '') === 'image') $values[$key] = $current[$key] ?? null;
        $revision = (int)postText('revision');
        if (http_response_code() !== 409) http_response_code(422);
    }
    renderAdminPage('edit', ['title' => ($id ? 'Редактировать · ' : 'Добавить · ') . $definition['label'], 'section' => $section,
        'fields' => prepareAdminFields($fields, $values, $errors), 'errors' => $errors, 'revision' => $revision, 'id' => $id, 'settingsForm' => false]);
}
