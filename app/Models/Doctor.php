<?php
/**
 * Model Doctor - akses tabel doctors.
 */

declare(strict_types=1);

namespace App\Models;

final class Doctor extends Model
{
    public function all(): array
    {
        return $this->fetchAll(
            'SELECT d.*, p.name AS polyclinic_name
             FROM doctors d
             JOIN polyclinics p ON p.id = d.polyclinic_id
             ORDER BY d.name ASC'
        );
    }

    public function active(): array
    {
        return $this->fetchAll(
            'SELECT d.*, p.name AS polyclinic_name
             FROM doctors d
             JOIN polyclinics p ON p.id = d.polyclinic_id
             WHERE d.is_active = 1 AND p.is_active = 1
             ORDER BY p.name ASC, d.name ASC'
        );
    }

    public function activeByPolyclinic(int $polyclinicId): array
    {
        return $this->fetchAll(
            'SELECT d.*
             FROM doctors d
             WHERE d.polyclinic_id = ? AND d.is_active = 1
             ORDER BY d.name ASC',
            [$polyclinicId]
        );
    }

    public function find(int $id): ?array
    {
        return $this->fetch(
            'SELECT d.*, p.name AS polyclinic_name
             FROM doctors d
             JOIN polyclinics p ON p.id = d.polyclinic_id
             WHERE d.id = ?',
            [$id]
        );
    }

    public function create(array $data): int
    {
        $this->execute(
            'INSERT INTO doctors
                (polyclinic_id, name, str_number, specialization, phone, is_active)
             VALUES (?, ?, ?, ?, ?, ?)',
            [
                $data['polyclinic_id'],
                $data['name'],
                $data['str_number'] ?: null,
                $data['specialization'] ?: null,
                $data['phone'] ?: null,
                isset($data['is_active']) ? (int) $data['is_active'] : 1,
            ]
        );
        return $this->lastInsertId();
    }

    public function update(int $id, array $data): bool
    {
        return $this->execute(
            'UPDATE doctors
             SET polyclinic_id = ?, name = ?, str_number = ?,
                 specialization = ?, phone = ?, is_active = ?, updated_at = NOW()
             WHERE id = ?',
            [
                $data['polyclinic_id'],
                $data['name'],
                $data['str_number'] ?: null,
                $data['specialization'] ?: null,
                $data['phone'] ?: null,
                isset($data['is_active']) ? (int) $data['is_active'] : 1,
                $id,
            ]
        ) > 0;
    }

    public function delete(int $id): bool
    {
        return $this->execute('DELETE FROM doctors WHERE id = ?', [$id]) > 0;
    }
}
