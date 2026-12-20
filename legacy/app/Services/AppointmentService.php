<?php
/**
 * AppointmentService - logika bisnis pendaftaran janji temu.
 *
 * Tanggung jawab:
 * - Validasi input & aturan bisnis (tanggal, hari praktik, status aktif).
 * - Cek kuota (hanya status 'terdaftar' dan 'selesai' yang memakai kuota).
 * - Generate nomor antrean per dokter per tanggal secara atomik (transaksi + lock).
 * - Pembatalan oleh pasien (mengembalikan kuota karena status jadi 'batal').
 * - Perubahan status oleh admin.
 */

declare(strict_types=1);

namespace App\Services;

use App\Core\Database;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\DoctorSchedule;

final class AppointmentService
{
    private DoctorSchedule $schedules;
    private Doctor $doctors;
    private Appointment $appointments;

    public function __construct()
    {
        $this->schedules = new DoctorSchedule();
        $this->doctors = new Doctor();
        $this->appointments = new Appointment();
    }

    /**
     * Buat janji temu baru (status: terdaftar).
     *
     * @param array $input {schedule_id, appointment_date, complaint}
     * @return array{id:int, booking_code:string, queue_number:int}
     * @throws \RuntimeException
     */
    public function create(int $userId, array $input): array
    {
        $scheduleId = (int) ($input['schedule_id'] ?? 0);
        $date = trim((string) ($input['appointment_date'] ?? ''));
        $complaint = trim((string) ($input['complaint'] ?? ''));

        if ($scheduleId <= 0) {
            throw new \RuntimeException('Jadwal praktik wajib dipilih.');
        }
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || strtotime($date) === false) {
            throw new \RuntimeException('Format tanggal tidak valid (YYYY-MM-DD).');
        }
        if ($date < date('Y-m-d')) {
            throw new \RuntimeException('Tanggal kunjungan tidak boleh di masa lalu.');
        }
        if (mb_strlen($complaint) > 500) {
            throw new \RuntimeException('Keluhan terlalu panjang (maksimal 500 karakter).');
        }

        $schedule = $this->schedules->find($scheduleId);
        if ($schedule === null) {
            throw new \RuntimeException('Jadwal praktik tidak ditemukan.');
        }
        if ((int) $schedule['is_active'] !== 1) {
            throw new \RuntimeException('Jadwal praktik ini sedang tidak aktif.');
        }

        $doctor = $this->doctors->find((int) $schedule['doctor_id']);
        if ($doctor === null || (int) $doctor['is_active'] !== 1) {
            throw new \RuntimeException('Dokter tidak ditemukan atau sedang tidak aktif.');
        }
        if ((int) ($schedule['doctor_polyclinic_id'] ?? 0) !== (int) $doctor['polyclinic_id']) {
            throw new \RuntimeException('Data jadwal tidak konsisten dengan data dokter.');
        }

        // Validasi hari praktik (keputusan #4): tanggal harus cocok dengan day_of_week jadwal.
        $dayFromDate = dayOfWeekFromDate($date); // 1=Senin..7=Minggu
        if ((int) $schedule['day_of_week'] !== $dayFromDate) {
            throw new \RuntimeException(
                'Tanggal kunjungan tidak sesuai hari praktik. Jadwal ini hanya berlaku pada hari '
                . dayName((int) $schedule['day_of_week']) . '.'
            );
        }

        // Cegah duplikasi janji aktif pasien untuk dokter+tanggal yang sama.
        if ($this->appointments->hasActiveForUser($userId, (int) $schedule['doctor_id'], $date)) {
            throw new \RuntimeException('Anda sudah memiliki janji aktif untuk dokter ini pada tanggal tersebut.');
        }

        $pdo = Database::connection();
        $pdo->beginTransaction();

        try {
            // Kunci baris jadwal untuk serialisasi pendaftaran pada jadwal yang sama.
            $lock = $pdo->prepare(
                'SELECT id, doctor_id, quota, day_of_week, is_active
                 FROM doctor_schedules
                 WHERE id = ?
                 FOR UPDATE'
            );
            $lock->execute([$scheduleId]);
            $lockedSchedule = $lock->fetch();

            if ($lockedSchedule === false || (int) $lockedSchedule['is_active'] !== 1) {
                throw new \RuntimeException('Jadwal praktik tidak tersedia.');
            }
            if ((int) $lockedSchedule['day_of_week'] !== $dayFromDate) {
                throw new \RuntimeException('Tanggal kunjungan tidak sesuai hari praktik jadwal.');
            }

            // Hitung kuota terpakai: hanya 'terdaftar' dan 'selesai'.
            $countStmt = $pdo->prepare(
                "SELECT COUNT(*) AS total
                 FROM appointments
                 WHERE schedule_id = ?
                   AND appointment_date = ?
                   AND status IN ('terdaftar', 'selesai')"
            );
            $countStmt->execute([$scheduleId, $date]);
            $used = (int) (($countStmt->fetch()['total'] ?? 0));
            $quota = (int) $lockedSchedule['quota'];

            if ($used >= $quota) {
                throw new \RuntimeException('Kuota jadwal pada tanggal ini sudah penuh. Silakan pilih jadwal/tanggal lain.');
            }

            // Nomor antrean per dokter per tanggal. MAX atas SEMUA status (termasuk batal)
            // agar tidak bentrok dengan unique constraint setelah pembatalan.
            $queueStmt = $pdo->prepare(
                'SELECT COALESCE(MAX(queue_number), 0) + 1 AS next_queue
                 FROM appointments
                 WHERE doctor_id = ?
                   AND appointment_date = ?'
            );
            $queueStmt->execute([(int) $lockedSchedule['doctor_id'], $date]);
            $queueNumber = (int) (($queueStmt->fetch()['next_queue'] ?? 1));

            $bookingCode = 'APT-' . date('Ymd', strtotime($date))
                . '-D' . (int) $lockedSchedule['doctor_id']
                . '-' . str_pad((string) $queueNumber, 4, '0', STR_PAD_LEFT);

            $insert = $pdo->prepare(
                'INSERT INTO appointments
                    (booking_code, user_id, doctor_id, schedule_id, polyclinic_id,
                     appointment_date, queue_number, complaint, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)' 
            );
            $insert->execute([
                $bookingCode,
                $userId,
                (int) $lockedSchedule['doctor_id'],
                $scheduleId,
                (int) $doctor['polyclinic_id'],
                $date,
                $queueNumber,
                $complaint !== '' ? $complaint : null,
                'terdaftar',
            ]);

            $id = (int) $pdo->lastInsertId();
            $pdo->commit();

            return [
                'id' => $id,
                'booking_code' => $bookingCode,
                'queue_number' => $queueNumber,
            ];
        } catch (\PDOException $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            // Jaring pengaman jika terjadi race condition pada unique constraint.
            if ((string) $e->getCode() === '23000') {
                throw new \RuntimeException('Nomor antrean bentrok karena pendaftaran bersamaan. Silakan coba lagi.');
            }
            throw $e;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    /**
     * Batalkan janji temu milik pasien.
     * Status menjadi 'batal' sehingga kuota kembali tersedia.
     *
     * @throws \RuntimeException
     */
    public function cancelByPatient(int $appointmentId, int $userId, string $reason = 'Dibatalkan oleh pasien'): void
    {
        $appointment = $this->appointments->find($appointmentId);
        if ($appointment === null || (int) $appointment['user_id'] !== $userId) {
            throw new \RuntimeException('Janji temu tidak ditemukan.');
        }
        if ((string) $appointment['status'] !== 'terdaftar') {
            throw new \RuntimeException('Hanya janji dengan status "Terdaftar" yang dapat dibatalkan.');
        }

        $this->appointments->cancel($appointmentId, $reason);
    }

    /**
     * Ubah status janji temu oleh admin.
     * Status yang diizinkan: terdaftar, selesai, batal.
     *
     * @throws \RuntimeException
     */
    public function updateStatusByAdmin(int $appointmentId, string $newStatus): void
    {
        $allowed = ['terdaftar', 'selesai', 'batal'];
        if (!in_array($newStatus, $allowed, true)) {
            throw new \RuntimeException('Status tidak valid.');
        }

        $pdo = Database::connection();
        $pdo->beginTransaction();

        try {
            // Kunci baris appointment & jadwal terkait.
            $stmt = $pdo->prepare(
                'SELECT a.*, ds.quota
                 FROM appointments a
                 JOIN doctor_schedules ds ON ds.id = a.schedule_id
                 WHERE a.id = ?
                 FOR UPDATE'
            );
            $stmt->execute([$appointmentId]);
            $appointment = $stmt->fetch();

            if ($appointment === false) {
                throw new \RuntimeException('Janji temu tidak ditemukan.');
            }

            $oldStatus = (string) $appointment['status'];
            if ($oldStatus === $newStatus) {
                $pdo->commit();
                return;
            }

            // Jika mengaktifkan kembali dari batal, pastikan kuota masih tersedia.
            if ($oldStatus === 'batal' && in_array($newStatus, ['terdaftar', 'selesai'], true)) {
                $countStmt = $pdo->prepare(
                    "SELECT COUNT(*) AS total
                     FROM appointments
                     WHERE schedule_id = ?
                       AND appointment_date = ?
                       AND status IN ('terdaftar', 'selesai')
                       AND id <> ?"
                );
                $countStmt->execute([
                    (int) $appointment['schedule_id'],
                    (string) $appointment['appointment_date'],
                    $appointmentId,
                ]);
                $used = (int) (($countStmt->fetch()['total'] ?? 0));
                $quota = (int) $appointment['quota'];
                if ($used >= $quota) {
                    throw new \RuntimeException('Kuota jadwal pada tanggal ini sudah penuh. Status tidak dapat diubah menjadi aktif.');
                }
            }

            if ($newStatus === 'batal') {
                $update = $pdo->prepare(
                    "UPDATE appointments
                     SET status = 'batal',
                         cancel_reason = 'Dibatalkan oleh admin',
                         cancelled_at = NOW(),
                         updated_at = NOW()
                     WHERE id = ?"
                );
                $update->execute([$appointmentId]);
            } else {
                $update = $pdo->prepare(
                    'UPDATE appointments
                     SET status = ?, cancel_reason = NULL, cancelled_at = NULL, updated_at = NOW()
                     WHERE id = ?'
                );
                $update->execute([$newStatus, $appointmentId]);
            }

            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
