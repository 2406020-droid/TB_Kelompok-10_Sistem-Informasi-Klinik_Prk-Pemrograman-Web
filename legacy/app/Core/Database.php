<?php
/**
 * Kelas Database - Singleton PDO untuk koneksi MySQL.
 * Menggunakan prepared statements (PDO::prepare + execute) untuk keamanan SQL.
 */

declare(strict_types=1);

namespace App\Core;

use PDO;
use PDOException;

final class Database
{
    private static ?PDO $instance = null;

    private function __construct()
    {
        // Konfigurasi dari app/Config/database.php
        $config = require BASE_PATH . '/app/Config/database.php';

        $host = $config['host'];
        $port = $config['port'];
        $database = $config['database'];
        $username = $config['username'];
        $password = $config['password'];
        $charset = $config['charset'];

        $dsn = "mysql:host={$host};port={$port};dbname={$database};charset={$charset}";

        try {
            self::$instance = new PDO($dsn, $username, $password, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::ATTR_STRINGIFY_FETCHES  => false,
                PDO::ATTR_PERSISTENT         => false,
            ]);
        } catch (PDOException $e) {
            throw new \RuntimeException(
                "Koneksi database gagal: " . $e->getMessage() . "\n" .
                "Pastikan database '{$database}' sudah dibuat dan MySQL berjalan.",
                0,
                $e
            );
        }
    }

    /**
     * Dapatkan instance PDO (singleton).
     */
    public static function connection(): PDO
    {
        if (self::$instance === null) {
            new self();
        }
        return self::$instance;
    }

    /**
     * Eksekusi prepared statement.
     *
     * @param string $sql      SQL dengan placeholder (:param atau ?)
     * @param array  $params   Parameter untuk bind
     * @return \PDOStatement
     */
    public static function query(string $sql, array $params = []): \PDOStatement
    {
        $stmt = self::connection()->prepare($sql);
        $stmt->execute($params);
        return $stmt;
    }

    /**
     * Ambil satu baris dari query.
     *
     * @param array $params Parameter untuk bind
     * @return array|null   Array asosiatif atau null jika tidak ada
     */
    public static function fetch(string $sql, array $params = []): ?array
    {
        $stmt = self::query($sql, $params);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    /**
     * Ambil semua baris dari query.
     *
     * @param array $params Parameter untuk bind
     * @return array
     */
    public static function fetchAll(string $sql, array $params = []): array
    {
        $stmt = self::query($sql, $params);
        return $stmt->fetchAll();
    }

    /**
     * Eksekusi INSERT/UPDATE/DELETE dan kembalikan jumlah baris terpengaruh.
     *
     * @param array $params Parameter untuk bind
     * @return int
     */
    public static function execute(string $sql, array $params = []): int
    {
        $stmt = self::query($sql, $params);
        return $stmt->rowCount();
    }

    /**
     * Dapatkan ID terakhir yang di-insert (AUTO_INCREMENT).
     */
    public static function lastInsertId(): string
    {
        return self::connection()->lastInsertId();
    }

    /**
     * Jalankan callback dalam transaksi database (BEGIN/COMMIT/ROLLBACK).
     *
     * Digunakan untuk operasi kritis seperti pengecekan kuota + generate
     * nomor antrean + insert appointment dalam satu transaksi atomic.
     *
     * @template T
     * @param callable $callback Fungsi yang menerima PDO instance
     * @return mixed Hasil callback
     * @throws \Exception Jika transaksi gagal (otomatis ROLLBACK)
     */
    public static function transaction(callable $callback): mixed
    {
        $pdo = self::connection();
        $pdo->beginTransaction();

        try {
            $result = $callback($pdo);
            $pdo->commit();
            return $result;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
