<?php
/**
 * scripts/test-db-connection.php
 *
 * Uji koneksi database MySQL (PDO) secara aman.
 * - Tidak menampilkan password.
 * - Menjelaskan penyebab kegagalan di terminal.
 *
 * Jalankan dari root proyek:
 *   php scripts/test-db-connection.php
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    fwrite(STDERR, "Skrip ini hanya untuk dijalankan lewat terminal (CLI).\n");
    exit(1);
}

require __DIR__ . '/../app/bootstrap.php';

use App\Core\Database;

$config = require BASE_PATH . '/app/Config/database.php';

$host = (string) ($config['host'] ?? '');
$port = (int) ($config['port'] ?? 3306);
$dbName = (string) ($config['database'] ?? '');
$user = (string) ($config['username'] ?? '');
$charset = (string) ($config['charset'] ?? 'utf8mb4');

echo "=== Uji Koneksi Database (PDO/MySQL) ===\n";
echo "Host     : {$host}\n";
echo "Port     : {$port}\n";
echo "Database : {$dbName}\n";
echo "User     : {$user}\n";
echo "Charset  : {$charset}\n";
echo "Password : (disembunyikan)\n";
echo "----------------------------------------\n";

try {
    $pdo = Database::connection();

    // Konfirmasi koneksi benar-benar aktif
    $pdo->query('SELECT 1');

    $version = $pdo->query('SELECT VERSION() AS v')->fetch();
    $currentDb = $pdo->query('SELECT DATABASE() AS db')->fetch();

    echo "[OK] Koneksi PHP -> MySQL BERHASIL.\n";
    echo "Server MySQL : " . (($version['v'] ?? 'unknown')) . "\n";
    echo "Database aktif: " . (($currentDb['db'] ?? 'unknown')) . "\n";

    // Cek tabel yang diharapkan (informasi tambahan, bukan mengubah apa pun)
    $stmt = $pdo->query("SHOW TABLES");
    $tables = $stmt ? $stmt->fetchAll(PDO::FETCH_COLUMN) : [];
    echo "Jumlah tabel  : " . count($tables) . "\n";
    if ($tables !== []) {
        echo "Tabel         : " . implode(', ', $tables) . "\n";
    } else {
        echo "Catatan       : Belum ada tabel. Jalankan database/schema.sql lalu database/seed.sql.\n";
    }

    exit(0);
} catch (Throwable $e) {
    echo "[GAGAL] Koneksi PHP -> MySQL gagal.\n";
    echo "Pesan aman    : " . $e->getMessage() . "\n\n";

    // Penjelasan penyebab umum di terminal (tanpa membocorkan password)
    echo "Kemungkinan penyebab:\n";
    $msg = strtolower($e->getMessage());

    if (str_contains($msg, 'unknown database')) {
        echo "- Database '{$dbName}' belum dibuat.\n";
        echo "  Solusi: buat database 'klinik_db' di phpMyAdmin/Laragon, lalu impor database/schema.sql dan database/seed.sql.\n";
    } elseif (str_contains($msg, 'access denied')) {
        echo "- Username/password MySQL tidak sesuai dengan konfigurasi Laragon.\n";
        echo "  Solusi: cek DB_USER/DB_PASS di app/Config/database.php atau environment variable. Default Laragon biasanya user 'root' dan password kosong.\n";
    } elseif (str_contains($msg, 'connection refused') || str_contains($msg, 'actively refused') || str_contains($msg, 'no connection could be made')) {
        echo "- MySQL belum berjalan atau port salah.\n";
        echo "  Solusi: jalankan MySQL dari Laragon (Start All), lalu pastikan port {$port} benar.\n";
    } elseif (str_contains($msg, 'not found') || str_contains($msg, 'could not find driver')) {
        echo "- Ekstensi PDO MySQL (pdo_mysql) belum aktif di PHP.\n";
        echo "  Solusi: aktifkan extension pdo_mysql di php.ini Laragon, lalu restart server.\n";
    } else {
        echo "- Periksa apakah MySQL Laragon sudah berjalan.\n";
        echo "- Periksa host/port/nama database/username di app/Config/database.php.\n";
        echo "- Pastikan database '{$dbName}' sudah dibuat dan schema sudah diimpor.\n";
    }

    echo "\nDetail teknis (untuk developer, terminal saja):\n";
    echo get_class($e) . ': ' . $e->getMessage() . "\n";
    exit(1);
}
