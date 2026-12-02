<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
$root = dirname(__DIR__);
$directory = __DIR__ . '/.runtime/passwords-' . bin2hex(random_bytes(4));
mkdir($directory, 0700, true);
putenv('DS_STORAGE_DIR=' . $directory);
require $root . '/app/core/bootstrap.php';
require ROOT . '/app/services/passwords.php';
require ROOT . '/app/models/auth-model.php';
$checks = 0;
function checkPasswordCase(bool $condition, string $message): void
{
    global $checks;
    if (!$condition) throw new RuntimeException($message);
    $checks++;
}
function runPasswordCommand(array $command, string $input = ''): array
{
    $process = proc_open($command, [0 => ['pipe','r'], 1 => ['pipe','w'], 2 => ['pipe','w']], $pipes);
    fwrite($pipes[0], $input); fclose($pipes[0]);
    $output = stream_get_contents($pipes[1]); fclose($pipes[1]);
    $error = stream_get_contents($pipes[2]); fclose($pipes[2]);
    return [proc_close($process), $output, $error];
}
[$code] = runPasswordCommand([PHP_BINARY, ROOT . '/bin/setup.php']);
checkPasswordCase($code === 0, 'Isolated setup');
foreach (['12345678', 'aaaaaaaa', 'яяяяяяяя', '        ', 'А1 !я?Б2', str_repeat('a', 80) . 'tail'] as $password) {
    checkPasswordCase(hasMinimumPasswordLength($password), 'Valid length');
    $hash = createPasswordHash($password);
    checkPasswordCase(password_verify($password, $hash), 'Round trip including arbitrary characters');
}
foreach (['', '1234567', 'яяяяяяя'] as $password) checkPasswordCase(!hasMinimumPasswordLength($password), 'Reject fewer than eight characters');
$long = str_repeat('a', 80);
checkPasswordCase(!password_verify($long . 'other', createPasswordHash($long . 'tail')), 'No bcrypt-style truncation');
[$code] = runPasswordCommand([PHP_BINARY, ROOT . '/bin/admin-user.php'], "qa_passwords\n1234567\n");
checkPasswordCase($code === 1, 'CLI rejects seven');
[$code] = runPasswordCommand([PHP_BINARY, ROOT . '/bin/admin-user.php'], "qa_passwords\n12345678\n");
checkPasswordCase($code === 0, 'CLI creates with eight digits');
[$code] = runPasswordCommand([PHP_BINARY, ROOT . '/bin/admin-user.php', '--reset'], "qa_passwords\nяяяяяяяя\n");
checkPasswordCase($code === 0, 'CLI resets with eight Unicode characters');
[$code] = runPasswordCommand([PHP_BINARY, ROOT . '/bin/admin-user.php', '--reset'], "qa_passwords\n12345678\n");
checkPasswordCase($code === 0, 'CLI resets with eight digits');

$server = proc_open([PHP_BINARY, '-S', '127.0.0.1:8098', '-t', ROOT, ROOT . '/bin/dev-router.php'],
    [0 => ['pipe','r'], 1 => ['file', $directory . '/server.log', 'a'], 2 => ['file', $directory . '/server.log', 'a']], $pipes);
function passwordHttp(string $path, ?array $form = null): array
{
    global $directory;
    $curl = curl_init('http://127.0.0.1:8098' . $path);
    curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 3,
        CURLOPT_COOKIEFILE => $directory . '/cookies', CURLOPT_COOKIEJAR => $directory . '/cookies']);
    if ($form !== null) curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => http_build_query($form)]);
    $body = curl_exec($curl);
    $code = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    curl_close($curl);
    return [$code, $body ?: ''];
}
function passwordCsrf(string $body): string
{
    preg_match('/name="csrf" value="([^"]+)"/', $body, $matches);
    return $matches[1] ?? '';
}
try {
    for ($i=0; $i<30; $i++) { [$status,$body] = passwordHttp('/admin/'); if ($status) break; usleep(100000); }
    [$status] = passwordHttp('/admin/?section=login', ['csrf' => passwordCsrf($body), 'username' => 'qa_passwords', 'password' => '12345678']);
    checkPasswordCase($status === 303, 'Web login eight digits');
    [, $body] = passwordHttp('/admin/?section=password');
    $csrf = passwordCsrf($body);
    checkPasswordCase(str_contains($body, 'минимум 8 символов'), 'Form label');
    [$status] = passwordHttp('/admin/?section=password', ['csrf'=>$csrf,'current_password'=>'12345678','new_password'=>'1234567','repeat_password'=>'1234567']);
    checkPasswordCase($status === 422, 'Web rejects seven');
    [$status] = passwordHttp('/admin/?section=password', ['csrf'=>$csrf,'current_password'=>'12345678','new_password'=>'яяяяяяяя','repeat_password'=>'яяяяяяяя']);
    checkPasswordCase($status === 303, 'Web changes to eight Unicode characters');
    [, $body] = passwordHttp('/admin/?section=password');
    $csrf = passwordCsrf($body);
    $password = str_repeat('9', 90);
    [$status] = passwordHttp('/admin/?section=password', ['csrf'=>$csrf,'current_password'=>'яяяяяяяя','new_password'=>$password,'repeat_password'=>$password]);
    checkPasswordCase($status === 303, 'Web changes to more than 72 bytes');
    [, $body] = passwordHttp('/admin/?section=password');
    passwordHttp('/admin/?section=logout', ['csrf'=>passwordCsrf($body)]);
    [, $body] = passwordHttp('/admin/');
    [$status] = passwordHttp('/admin/?section=login', ['csrf'=>passwordCsrf($body),'username'=>'qa_passwords','password'=>$password]);
    checkPasswordCase($status === 303, 'Web login long password without truncation');
    replaceAdministratorPassword(password_hash('legacy-password', PASSWORD_BCRYPT));
    [, $body] = passwordHttp('/admin/');
    [$status] = passwordHttp('/admin/?section=login', ['csrf'=>passwordCsrf($body),'username'=>'qa_passwords','password'=>'legacy-password']);
    checkPasswordCase($status === 303, 'Legacy bcrypt web login');
    echo "$checks password checks passed; isolated DB only\n";
} finally {
    proc_terminate($server); proc_close($server);
}
