<?php
/**
 * Admin\AppointmentController - rekap & ubah status janji temu.
 */

declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Controller;
use App\Core\Session;
use App\Models\Appointment;
use App\Services\AppointmentService;

class AppointmentController extends Controller
{
    private Appointment $appointments;
    private AppointmentService $service;

    public function __construct()
    {
        $this->appointments = new Appointment();
        $this->service = new AppointmentService();
    }

    public function index(): void
    {
        $date = trim((string) ($_GET['date'] ?? ''));
        $status = trim((string) ($_GET['status'] ?? ''));

        if ($date !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            Session::flash('error', 'Format tanggal tidak valid.');
            $date = '';
        }
        if ($status !== '' && !in_array($status, ['terdaftar', 'selesai', 'batal'], true)) {
            Session::flash('error', 'Status tidak valid.');
            $status = '';
        }

        $this->view('admin.appointments.index', [
            'title' => 'Rekap Janji Temu',
            'appointments' => $this->appointments->all($date ?: null, $status ?: null),
            'date' => $date,
            'status' => $status,
        ], 'admin');
    }

    public function status(string $id): void
    {
        $newStatus = (string) ($_POST['status'] ?? '');
        if (!in_array($newStatus, ['terdaftar', 'selesai', 'batal'], true)) {
            Session::flash('error', 'Status tidak valid.');
            redirect('/admin/appointments');
        }

        try {
            $this->service->updateStatusByAdmin((int) $id, $newStatus);
            Session::flash('success', 'Status janji temu berhasil diubah menjadi "' . statusLabel($newStatus) . '".');
        } catch (\RuntimeException $e) {
            Session::flash('error', $e->getMessage());
        } catch (\PDOException $e) {
            Session::flash('error', 'Gagal mengubah status. Terjadi kesalahan database.');
        }

        redirect('/admin/appointments');
    }
}
