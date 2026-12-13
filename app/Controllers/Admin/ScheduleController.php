<?php
/**
 * Admin\ScheduleController - CRUD jadwal praktek dokter.
 */

declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Controller;
use App\Core\Session;
use App\Core\Validator;
use App\Models\Doctor;
use App\Models\DoctorSchedule;

class ScheduleController extends Controller
{
    private DoctorSchedule $schedules;
    private Doctor $doctors;

    public function __construct()
    {
        $this->schedules = new DoctorSchedule();
        $this->doctors = new Doctor();
    }

    public function index(): void
    {
        $this->view('admin.schedules.index', [
            'title' => 'Kelola Jadwal Praktek',
            'schedules' => $this->schedules->all(),
        ], 'admin');
    }

    public function create(): void
    {
        $this->view('admin.schedules.form', [
            'title' => 'Tambah Jadwal Praktek',
            'mode' => 'create',
            'schedule' => null,
            'doctors' => $this->doctors->active(),
        ], 'admin');
    }

    public function store(): void
    {
        $data = $this->validateInput();
        if ($data === null) {
            redirect('/admin/schedules/create');
        }
        try {
            $this->schedules->create($data);
            Session::flash('success', 'Jadwal praktek berhasil ditambahkan.');
        } catch (\PDOException $e) {
            Session::flash('error', 'Gagal menyimpan jadwal. Periksa duplikat jadwal pada dokter yang sama.');
        }
        redirect('/admin/schedules');
    }

    public function edit(string $id): void
    {
        $schedule = $this->schedules->find((int) $id);
        if ($schedule === null) {
            abort(404, 'Jadwal tidak ditemukan.');
        }
        $this->view('admin.schedules.form', [
            'title' => 'Edit Jadwal Praktek',
            'mode' => 'edit',
            'schedule' => $schedule,
            'doctors' => $this->doctors->active(),
        ], 'admin');
    }

    public function update(string $id): void
    {
        $schedule = $this->schedules->find((int) $id);
        if ($schedule === null) {
            abort(404, 'Jadwal tidak ditemukan.');
        }
        $data = $this->validateInput();
        if ($data === null) {
            redirect('/admin/schedules/' . (int) $id . '/edit');
        }
        try {
            $this->schedules->update((int) $id, $data);
            Session::flash('success', 'Jadwal praktek berhasil diperbarui.');
        } catch (\PDOException $e) {
            Session::flash('error', 'Gagal memperbarui jadwal. Periksa duplikat jadwal pada dokter yang sama.');
        }
        redirect('/admin/schedules');
    }

    public function delete(string $id): void
    {
        try {
            $this->schedules->delete((int) $id);
            Session::flash('success', 'Jadwal praktek berhasil dihapus.');
        } catch (\PDOException $e) {
            Session::flash('error', 'Jadwal tidak dapat dihapus karena masih memiliki janji temu. Nonaktifkan saja.');
        }
        redirect('/admin/schedules');
    }

    private function validateInput(): ?array
    {
        $data = [
            'doctor_id' => (int) ($_POST['doctor_id'] ?? 0),
            'day_of_week' => (int) ($_POST['day_of_week'] ?? 0),
            'start_time' => (string) ($_POST['start_time'] ?? ''),
            'end_time' => (string) ($_POST['end_time'] ?? ''),
            'quota' => (int) ($_POST['quota'] ?? 0),
            'is_active' => isset($_POST['is_active']) ? 1 : 0,
        ];
        $v = new Validator($data);
        $v->required('doctor_id', 'Dokter');
        $v->required('day_of_week', 'Hari');
        $v->required('start_time', 'Jam mulai');
        $v->required('end_time', 'Jam selesai');
        $v->required('quota', 'Kuota');
        if ($data['quota'] < 1) {
            Session::setOld($data);
            Session::flash('error', 'Kuota minimal 1.');
            return null;
        }
        // Validasi end_time > start_time
        if ($data['start_time'] !== '' && $data['end_time'] !== '' && $data['end_time'] <= $data['start_time']) {
            Session::setOld($data);
            Session::flash('error', 'Jam selesai harus setelah jam mulai.');
            return null;
        }
        if ($v->fails()) {
            Session::setOld($data);
            Session::flash('error', $v->firstError() ?? 'Data tidak valid.');
            return null;
        }
        Session::clearOld();
        return $data;
    }
}
