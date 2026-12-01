<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$testDirectory = __DIR__ . '/.runtime/unit-' . bin2hex(random_bytes(4));
mkdir($testDirectory, 0700, true);
putenv('DS_STORAGE_DIR=' . $testDirectory);
exec(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg(dirname(__DIR__) . '/bin/setup.php'), $output, $exit);
if ($exit) throw new RuntimeException('Setup failed');
require dirname(__DIR__) . '/app/core/bootstrap.php';
require ROOT . '/app/models/admin-model.php';
require ROOT . '/app/services/auth.php';
require ROOT . '/app/validators/admin-validator.php';
$checks = 0;
function verify(bool $condition, string $message): void {
    global $checks;
    if (!$condition) throw new RuntimeException($message);
    $checks++;
}
verify(count(getPublicCatalog()) === 9, '9 initial products');
$menu = getPublicMenu();
verify(array_sum(array_map(fn($category) => count($category['items']), $menu)) === 31, '31 menu items');
verify(count(getOpeningHours()) === 7, '7 days');
$definitions = require ROOT . '/config/admin.php';
$_POST = ['price' => '19,50', 'category' => 'homeware', 'name' => 'Test', 'position' => '0'];
[$values, $errors] = validateAdminValues($definitions['products']['fields'], []);
verify(!$errors && $values['price'] === 1950, 'Money conversion');
$_POST['price'] = '-1';
[, $errors] = validateAdminValues($definitions['products']['fields'], []);
verify(isset($errors['price']), 'Negative price blocked');
$_POST = ['date' => '2026-02-31', 'name' => 'Test', 'opens' => '20:00', 'closes' => '08:00'];
[, $errors] = validateAdminValues($definitions['exceptions']['fields'], []);
verify(isset($errors['date']) && isset($errors['closes']), 'Invalid date and reversed hours');
$_POST = ['sample' => "  one\r\ntwo\rthree  "];
verify(postText('sample') === "one\ntwo\nthree", 'Textarea normalization');
$record = getAdminRecord('menu_items', 1);
saveAdminRecord('menu_items', ['name' => "Test ' <script>"], 1, (int)$record['revision']);
verify(getAdminRecord('menu_items', 1)['name'] === "Test ' <script>", 'Prepared SQL');
$blocked = false;
try { saveAdminRecord('menu_items', ['name' => 'stale'], 1, (int)$record['revision']); } catch (DomainException $error) { $blocked = true; }
verify($blocked, 'Revision conflict');
$revision = getSettingRevisions(['address' => [], 'phone' => []]);
$before = getSettings();
$blocked = false;
try { saveSettings(['address' => 'uncommitted', 'phone' => 'uncommitted'], ['address' => $revision['address'], 'phone' => 0]); } catch (DomainException $error) { $blocked = true; }
verify($blocked && getSettings()['address'] === $before['address'], 'Settings transaction rollback');
$category = getAdminRecord('menu_categories', 1);
archiveAdminRecord('menu_categories', 1, (int)$category['revision'], true);
verify(count(getPublicMenu()) === 2, 'Archive category hides public category');
$keys = getLoginLimitKeys('qa');
for ($i = 0; $i < 5; $i++) recordLoginFailure($keys);
verify(isLoginLimited($keys), 'Persistent login rate limit');
clearLoginFailures($keys);
verify(!isLoginLimited($keys), 'Clear limit');
verify(e('<script>"') === '&lt;script&gt;&quot;', 'Output escaping');
echo "$checks PHP integration checks passed\n";
