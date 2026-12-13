<?php
/**
 * Model Polyclinic - akses tabel polyclinics.
 */

declare(strict_types=1);

namespace App\Models;

final class Polyclinic extends Model
{
    /**
     * Semua poliklinik beserta jumlah dokter yang terhubung.
     * Jumlah dokter dipakai untuk mencegah penghapusan data yang masih dipakai.
     */
    public function all(): array
    {
        return $this->fetchAll(
            'SELECT p.*,
                    (SELECT COUNT(*) FROM doctors d WHERE d.polyclinic_id = p.id) AS doctor_count
             FROM polyclinics p
             ORDER BY p.name ASC'
        );
    }

    public function active(): array
    {
        return $this->fetchAll(
            'SELECT * FROM polyclinics WHERE is_active = 1 ORDER BY name ASC'
        );
    }

    public function find(int $id): ?array
    {
        return $this->fetch('SELECT * FROM polyclinics WHERE id = ?', [$id]);
    }

    /**
     * Cari poliklinik berdasarkan nama (unik, case-insensitive mengikuti collation DB).
     * $exceptId dipakai saat update agar baris yang sedang diedit tidak dianggap duplikat.
     */
    public function findByName(string $name, ?int $exceptId = null): ?array
    {
        if ($exceptId === null) {
            return $this->fetch('SELECT * FROM polyclinics WHERE name = ?', [$name]);
        }

        return $this->fetch(
            'SELECT * FROM polyclinics WHERE name = ? AND id <> ?',
            [$name, $exceptId]
        );
    }

    /**
     * Hitung jumlah dokter yang terhubung ke poliklinik.
     */
    public function doctorCount(int $id): int
    {
        $row = $this->fetch(
            'SELECT COUNT(*) AS total FROM doctors WHERE polyclinic_id = ?',
            [$id]
        );
        return (int) ($row['total'] ?? 0);
    }

    public function create(array $data): int
    {
        $this->execute(
            'INSERT INTO polyclinics (name, description, is_active) VALUES (?, ?, ?)',
            [
                $data['name'],
                $data['description'] ?? null,
                isset($data['is_active']) ? (int) $data['is_active'] : 1,
            ]
        );
        return $this->lastInsertId();
    }

    public function update(int $id, array $data): bool
    {
        return $this->execute(
            'UPDATE polyclinics
             SET name = ?, description = ?, is_active = ?, updated_at = NOW()
             WHERE id = ?',
            [
                $data['name'],
                $data['description'] ?? null,
                isset($data['is_active']) ? (int) $data['is_active'] : 1,
                $id,
            ]
        ) > 0;
    }

    public function delete(int $id): bool
    {
        return $this->execute('DELETE FROM polyclinics WHERE id = ?', [$id]) > 0;
    }
}
