<?php
/**
 * Patient\AppointmentController - pendaftaran & riwayat janji temu pasien.
 */

declare(strict_types=1);

namespace App\Controllers\Patient;

use App\Core\Controller;
use App\Core\Session;
use App\Core\Validator;
use App\Models\Appointment;
use App\Models\DoctorSchedule;
use App\Models\Polyclinic;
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
        $userId = (int) Session::get('user_id');
        $this->view('patient.appointments.index', [
            'title' => 'Janji Temu Saya',
            'appointments' => $this->appointments->forUser($userId),
        ]);
    }

    public function create(): void
    {
        $this->view('patient.appointments.create', [
            'title' => 'Daftar Janji Temu',
            'polyclinics' => (new Polyclinic())->active(),
            'schedules' => (new DoctorSchedule())->active(),
        ]);
    }

    public function store(): void
    {
        $userId = (int) Session::get('user_id');
        $data = [
            'schedule_id' => (int) ($_POST['schedule_id'] ?? 0),
            'appointment_date' => trim((string) ($_POST['appointment_date'] ?? '')),
            'complaint' => trim((string) ($_POST['complaint'] ?? '')),
        ];

        $validator = new Validator($data);
        $validator->required('schedule_id', 'Jadwal praktik');
        $validator->required('appointment_date', 'Tanggal kunjungan');
        $validator->max('complaint', 500, 'Keluhan');

        if ($validator->fails()) {
            Session::setOld($data);
            Session::flash('error', $validator->firstError() ?? 'Data tidak valid.');
            redirect('/patient/appointments/create');
        }

        try {
            $result = $this->service->create($userId, $data);
        } catch (\RuntimeException $e) {
            Session::setOld($data);
            Session::flash('error', $e->getMessage());
            redirect('/patient/appointments/create');
        }

        Session::clearOld();
        Session::flash(
            'success',
            'Janji temu berhasil dibuat. Nomor antrean Anda: #' . $result['queue_number']
        );
        redirect('/patient/appointments/' . $result['id']);
    }

    public function show(string $id): void
    {
        $userId = (int) Session::get('user_id');
        $appointment = $this->appointments->findForUser((int) $id, $userId);
        if ($appointment === null) {
            abort(404, 'Janji temu tidak ditemukan.');
        }

        $this->view('patient.appointments.show', [
            'title' => 'Detail Janji Temu',
            'appointment' => $appointment,
        ]);
    }

    public function cancel(string $id): void
    {
        $userId = (int) Session::get('user_id');

        try {
            $this->service->cancelByPatient((int) $id, $userId);
            Session::flash('success', 'Janji temu berhasil dibatalkan. Kuota telah dikembalikan.');
        } catch (\RuntimeException $e) {
            Session::flash('error', $e->getMessage());
        }

        redirect('/patient/appointments');
    }
}
