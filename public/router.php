<?php
/**
 * Router untuk PHP built-in server (pengembangan lokal).
 *
 * Penggunaan:
 *   php -S 127.0.0.1:8000 -t public public/router.php
 *
 * File statis dilayani langsung oleh server, sisanya masuk ke index.php.
 */

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$file = __DIR__ . $path;

if ($path !== '/' && is_file($file)) {
    return false; // Biarkan server menyajikan file statis
}

require __DIR__ . '/index.php';
