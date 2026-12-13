<?php
/**
 * Bootstrap aplikasi.
 *
 * - Mendefinisikan BASE_PATH.
 * - Autoload sederhana (PSR-4: App\ => app/).
 * - Memuat konfigurasi dan helper.
 * - Menjalankan session (kecuali CLI).
 */

declare(strict_types=1);

define('BASE_PATH', dirname(__DIR__));

spl_autoload_register(static function (string $class): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }

    $relative = substr($class, strlen($prefix));
    $file = BASE_PATH . '/app/' . str_replace('\\', '/', $relative) . '.php';

    if (is_file($file)) {
        require $file;
    }
});

require BASE_PATH . '/app/Helpers/functions.php';
require BASE_PATH . '/app/Helpers/auth.php';
require BASE_PATH . '/app/Helpers/csrf.php';
require BASE_PATH . '/app/Helpers/date.php';

App\Core\Config::load(BASE_PATH . '/app/Config');

date_default_timezone_set((string) config('app.timezone', 'Asia/Jakarta'));

if (PHP_SAPI !== 'cli') {
    App\Core\Session::start();
}
