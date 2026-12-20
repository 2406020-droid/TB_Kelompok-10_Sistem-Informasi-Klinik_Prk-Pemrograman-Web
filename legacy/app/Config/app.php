<?php
/**
 * Konfigurasi aplikasi.
 */

declare(strict_types=1);

return [
    'name' => getenv('APP_NAME') ?: 'Sistem Informasi Klinik',
    'timezone' => getenv('APP_TIMEZONE') ?: 'Asia/Jakarta',
    'env' => getenv('APP_ENV') ?: 'local',
];
