<?php
/**
 * Model DoctorSchedule - akses tabel doctor_schedules.
 */

declare(strict_types=1);

namespace App\Models;

final class DoctorSchedule extends Model
{
    public function all(): array
    {
        return $this->fetchAll(
            'SELECT ds.*, d.name AS doctor_name,
                    p.name AS polyclinic_name, p.id AS polyclinic_id
             FROM doctor_schedules ds
             JOIN doctors d ON d.id = ds.doctor_id
             JOIN polyclinics p ON p.id = d.polyclinic_id
             ORDER BY ds.day_of_week ASC, ds.start_time ASC, d.name ASC'
        );
    }

    public function active(): array
    {
        return $this->fetchAll(
            'SELECT ds.*, d.name AS doctor_name,
                    p.name AS polyclinic_name, p.id AS polyclinic_id
             FROM doctor_schedules ds
             JOIN doctors d ON d.id = ds.doctor_id
             JOIN polyclinics p ON p.id = d.polyclinic_id
             WHERE ds.is_active = 1 AND d.is_active = 1 AND p.is_active = 1
             ORDER BY ds.day_of_week ASC, ds.start_time ASC, d.name ASC'
        );
    }

    public function find(int $id): ?array
    {
        return $this->fetch(
            'SELECT ds.*, d.name AS doctor_name, d.polyclinic_id AS doctor_polyclinic_id,
                    p.name AS polyclinic_name
             FROM doctor_schedules ds
             JOIN doctors d ON d.id = ds.doctor_id
             JOIN polyclinics p ON p.id = d.polyclinic_id
             WHERE ds.id = ?',
            [$id]
        );
    }

    public function byDoctor(int $doctorId): array
    {
        return $this->fetchAll(
            'SELECT * FROM doctor_schedules
             WHERE doctor_id = ? AND is_active = 1
             ORDER BY day_of_week ASC, start_time ASC',
            [$doctorId]
        );
    }

    public function create(array $data): int
    {
        $this->execute(
            'INSERT INTO doctor_schedules
                (doctor_id, day_of_week, start_time, end_time, quota, is_active)
             VALUES (?, ?, ?, ?, ?, ?)',
            [
                $data['doctor_id'],
                $data['day_of_week'],
                $data['start_time'],
                $data['end_time'],
                $data['quota'],
                isset($data['is_active']) ? (int) $data['is_active'] : 1,
            ]
        );
        return $this->lastInsertId();
    }

    public function update(int $id, array $data): bool
    {
        return $this->execute(
            'UPDATE doctor_schedules
             SET doctor_id = ?, day_of_week = ?, start_time = ?,
                 end_time = ?, quota = ?, is_active = ?, updated_at = NOW()
             WHERE id = ?',
            [
                $data['doctor_id'],
                $data['day_of_week'],
                $data['start_time'],
                $data['end_time'],
                $data['quota'],
                isset($data['is_active']) ? (int) $data['is_active'] : 1,
                $id,
            ]
        ) > 0;
    }

    public function delete(int $id): bool
    {
        return $this->execute('DELETE FROM doctor_schedules WHERE id = ?', [$id]) > 0;
    }
}
