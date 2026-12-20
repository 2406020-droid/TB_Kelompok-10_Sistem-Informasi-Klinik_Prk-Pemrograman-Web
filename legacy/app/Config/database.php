<?php
/**
 * Konfigurasi koneksi database MySQL via PDO.
 * Nilai dapat di-override melalui environment variable.
 */

declare(strict_types=1);

return [
    'host' => getenv('DB_HOST') ?: '127.0.0.1',
    'port' => (int) (getenv('DB_PORT') ?: 3306),
    'database' => getenv('DB_NAME') ?: 'klinik_db',
    'username' => getenv('DB_USER') ?: 'root',
    'password' => getenv('DB_PASS') !== false ? (string) getenv('DB_PASS') : '',
    'charset' => getenv('DB_CHARSET') ?: 'utf8mb4',
];
