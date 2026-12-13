<?php
/**
 * Model dasar untuk semua model aplikasi.
 * Menggunakan prepared statements untuk keamanan SQL.
 */

declare(strict_types=1);

namespace App\Models;

use App\Core\Database;

abstract class Model
{
    protected \PDO $db;

    public function __construct()
    {
        $this->db = Database::connection();
    }

    /**
     * Ambil satu baris.
     */
    protected function fetch(string $sql, array $params = []): ?array
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    }

    /**
     * Ambil semua baris.
     *
     * @return array
     */
    protected function fetchAll(string $sql, array $params = []): array
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /**
     * Eksekusi INSERT/UPDATE/DELETE.
     *
     * @return int
     */
    protected function execute(string $sql, array $params = []): int
    {
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        return $stmt->rowCount();
    }

    /**
     * ID terakhir yang di-insert.
     */
    protected function lastInsertId(): int
    {
        return (int) $this->db->lastInsertId();
    }
}
