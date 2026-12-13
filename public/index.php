<?php
/**
 * Front Controller - satu-satunya entry point aplikasi.
 * Semua request diarahkan ke file ini (lihat public/.htaccess).
 */

declare(strict_types=1);

require dirname(__DIR__) . '/app/bootstrap.php';

use App\Core\Request;
use App\Core\View;

// Tampilkan error hanya di environment local
$isLocal = config('app.env') === 'local';
ini_set('display_errors', $isLocal ? '1' : '0');
error_reporting(E_ALL);

try {
    /** @var \App\Core\Router $router */
    $router = require BASE_PATH . '/app/routes.php';

    // Normalisasi path: buang base path jika aplikasi diakses dari subfolder.
    $path = Request::path();
    $script = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
    $base = rtrim(dirname($script), '/');
    if ($base !== '' && str_starts_with($path, $base)) {
        $path = substr($path, strlen($base));
        if ($path === '' || $path === false) {
            $path = '/';
        }
    }

    $router->dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', $path);
} catch (\Throwable $e) {
    // Catat detail error ke log, jangan tampilkan detail ke pengguna di production.
    $logDir = BASE_PATH . '/storage/logs';
    if (! is_dir($logDir)) {
        @mkdir($logDir, 0775, true);
    }
    @file_put_contents(
        $logDir . '/app.log',
        '[' . date('Y-m-d H:i:s') . '] ' . $e->getMessage() . PHP_EOL . $e->getTraceAsString() . PHP_EOL,
        FILE_APPEND
    );

    http_response_code(500);
    View::renderPartial('errors/500', [
        'message' => $isLocal ? $e->getMessage() : 'Terjadi kesalahan pada server.',
    ]);
}
