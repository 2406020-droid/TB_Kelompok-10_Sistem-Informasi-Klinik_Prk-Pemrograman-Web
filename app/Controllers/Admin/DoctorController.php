<?php
/**
 * Admin\DoctorController - CRUD dokter.
 */

declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Controller;
use App\Core\Session;
use App\Core\Validator;
use App\Models\Doctor;
use App\Models\Polyclinic;

class DoctorController extends Controller
{
    private Doctor $doctors;
    private Polyclinic $polyclinics;

    public function __construct()
    {
        $this->doctors = new Doctor();
        $this->polyclinics = new Polyclinic();
    }

    public function index(): void
    {
        $this->view('admin.doctors.index', [
            'title' => 'Kelola Dokter',
            'doctors' => $this->doctors->all(),
        ], 'admin');
    }

    public function create(): void
    {
        $this->view('admin.doctors.form', [
            'title' => 'Tambah Dokter',
            'mode' => 'create',
            'doctor' => null,
            'polyclinics' => $this->polyclinics->active(),
        ], 'admin');
    }

    public function store(): void
    {
        $data = $this->validateInput();
        if ($data === null) {
            redirect('/admin/doctors/create');
        }
        try {
            $this->doctors->create($data);
            Session::flash('success', 'Dokter berhasil ditambahkan.');
        } catch (\PDOException $e) {
            Session::flash('error', 'Gagal menyimpan dokter. Periksa nomor STR (duplikat).');
        }
        redirect('/admin/doctors');
    }

    public function edit(string $id): void
    {
        $doctor = $this->doctors->find((int) $id);
        if ($doctor === null) {
            abort(404, 'Dokter tidak ditemukan.');
        }
        $this->view('admin.doctors.form', [
            'title' => 'Edit Dokter',
            'mode' => 'edit',
            'doctor' => $doctor,
            'polyclinics' => $this->polyclinics->active(),
        ], 'admin');
    }

    public function update(string $id): void
    {
        $doctor = $this->doctors->find((int) $id);
        if ($doctor === null) {
            abort(404, 'Dokter tidak ditemukan.');
        }
        $data = $this->validateInput();
        if ($data === null) {
            redirect('/admin/doctors/' . (int) $id . '/edit');
        }
        try {
            $this->doctors->update((int) $id, $data);
            Session::flash('success', 'Dokter berhasil diperbarui.');
        } catch (\PDOException $e) {
            Session::flash('error', 'Gagal memperbarui dokter. Periksa nomor STR (duplikat).');
        }
        redirect('/admin/doctors');
    }

    public function delete(string $id): void
    {
        try {
            $this->doctors->delete((int) $id);
            Session::flash('success', 'Dokter berhasil dihapus.');
        } catch (\PDOException $e) {
            Session::flash('error', 'Dokter tidak dapat dihapus karena masih memiliki jadwal atau janji temu. Nonaktifkan saja.');
        }
        redirect('/admin/doctors');
    }

    private function validateInput(): ?array
    {
        $data = [
            'polyclinic_id' => (int) ($_POST['polyclinic_id'] ?? 0),
            'name' => trim((string) ($_POST['name'] ?? '')),
            'str_number' => trim((string) ($_POST['str_number'] ?? '')),
            'specialization' => trim((string) ($_POST['specialization'] ?? '')),
            'phone' => trim((string) ($_POST['phone'] ?? '')),
            'is_active' => isset($_POST['is_active']) ? 1 : 0,
        ];
        $v = new Validator($data);
        $v->required('polyclinic_id', 'Poliklinik');
        $v->required('name', 'Nama dokter')->max('name', 100, 'Nama dokter');
        $v->max('str_number', 50, 'Nomor STR');
        $v->max('phone', 20, 'No. HP');
        if ($v->fails()) {
            Session::setOld($data);
            Session::flash('error', $v->firstError() ?? 'Data tidak valid.');
            return null;
        }
        Session::clearOld();
        return $data;
    }
}
