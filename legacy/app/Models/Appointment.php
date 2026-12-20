<?php
/**
 * Model Appointment - akses tabel appointments.
 * Nomor antrean dihitung di AppointmentService (transaksi).
 */

declare(strict_types=1);

namespace App\Models;

final class Appointment extends Model
{
    public function forUser(int $userId): array
    {
        return $this->fetchAll(
            'SELECT a.*, d.name AS doctor_name,
                    p.name AS polyclinic_name,
                    ds.day_of_week, ds.start_time, ds.end_time
             FROM appointments a
             JOIN doctors d ON d.id = a.doctor_id
             JOIN polyclinics p ON p.id = a.polyclinic_id
             JOIN doctor_schedules ds ON ds.id = a.schedule_id
             WHERE a.user_id = ?
             ORDER BY a.appointment_date DESC, a.queue_number DESC',
            [$userId]
        );
    }

    public function find(int $id): ?array
    {
        return $this->fetch(
            'SELECT a.*, d.name AS doctor_name,
                    p.name AS polyclinic_name,
                    ds.day_of_week, ds.start_time, ds.end_time, ds.quota
             FROM appointments a
             JOIN doctors d ON d.id = a.doctor_id
             JOIN polyclinics p ON p.id = a.polyclinic_id
             JOIN doctor_schedules ds ON ds.id = a.schedule_id
             WHERE a.id = ?',
            [$id]
        );
    }

    public function findForUser(int $id, int $userId): ?array
    {
        $appointment = $this->find($id);
        if ($appointment === null || (int) $appointment['user_id'] !== $userId) {
            return null;
        }
        return $appointment;
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function all(?string $date = null, ?string $status = null): array
    {
        $sql = 'SELECT a.*, d.name AS doctor_name,
                       p.name AS polyclinic_name,
                       ds.day_of_week, ds.start_time, ds.end_time,
                       u.name AS patient_name, u.email AS patient_email
                FROM appointments a
                JOIN doctors d ON d.id = a.doctor_id
                JOIN polyclinics p ON p.id = a.polyclinic_id
                JOIN doctor_schedules ds ON ds.id = a.schedule_id
                JOIN users u ON u.id = a.user_id
                WHERE 1 = 1';
        $params = [];

        if ($date !== null && $date !== '') {
            $sql .= ' AND a.appointment_date = ?';
            $params[] = $date;
        }
        if ($status !== null && $status !== '') {
            $sql .= ' AND a.status = ?';
            $params[] = $status;
        }

        $sql .= ' ORDER BY a.appointment_date DESC, a.queue_number ASC';
        return $this->fetchAll($sql, $params);
    }

    public function create(array $data): int
    {
        $this->execute(
            'INSERT INTO appointments
                (booking_code, user_id, doctor_id, schedule_id, polyclinic_id,
                 appointment_date, queue_number, complaint, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $data['booking_code'],
                $data['user_id'],
                $data['doctor_id'],
                $data['schedule_id'],
                $data['polyclinic_id'],
                $data['appointment_date'],
                $data['queue_number'],
                $data['complaint'] ?? null,
                $data['status'] ?? 'terdaftar',
            ]
        );
        return $this->lastInsertId();
    }

    public function cancel(int $id, string $reason): bool
    {
        return $this->execute(
            'UPDATE appointments
             SET status = \'batal\', cancel_reason = ?, cancelled_at = NOW(), updated_at = NOW()
             WHERE id = ?',
            [$reason, $id]
        ) > 0;
    }

    public function updateStatus(int $id, string $status, ?string $reason = null): bool
    {
        return $this->execute(
            'UPDATE appointments
             SET status = ?, cancel_reason = ?, cancelled_at = NULL, updated_at = NOW()
             WHERE id = ?',
            [$status, $reason, $id]
        ) > 0;
    }

    /**
     * Jumlah janji yang menempati kuota pada satu jadwal + tanggal.
     * Status 'terdaftar' dan 'selesai' dihitung; 'batal' tidak.
     */
    public function countActiveForSchedule(int $scheduleId, string $date): int
    {
        $row = $this->fetch(
            "SELECT COUNT(*) AS total
             FROM appointments
             WHERE schedule_id = ?
               AND appointment_date = ?
               AND status IN ('terdaftar', 'selesai')",
            [$scheduleId, $date]
        );
        return (int) ($row['total'] ?? 0);
    }

    /**
     * Nomor antrean berikutnya untuk dokter + tanggal (semua status).
     * Baris batal tetap memakai nomor lama agar tidak dobel.
     */
    public function nextQueueNumber(int $doctorId, string $date): int
    {
        $row = $this->fetch(
            'SELECT IFNULL(MAX(queue_number), 0) AS max_queue
             FROM appointments
             WHERE doctor_id = ? AND appointment_date = ?',
            [$doctorId, $date]
        );
        return ((int) ($row['max_queue'] ?? 0)) + 1;
    }

    public function hasActiveForUser(int $userId, int $doctorId, string $date): bool
    {
        $row = $this->fetch(
            "SELECT COUNT(*) AS total
             FROM appointments
             WHERE user_id = ?
               AND doctor_id = ?
               AND appointment_date = ?
               AND status IN ('terdaftar', 'selesai')",
            [$userId, $doctorId, $date]
        );
        return (int) ($row['total'] ?? 0) > 0;
    }
}
