<?php
/**
 * Admin\PolyclinicController - CRUD poliklinik.
 */

declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Controller;
use App\Core\Session;
use App\Core\Validator;
use App\Models\Polyclinic;

class PolyclinicController extends Controller
{
    private Polyclinic $polyclinics;

    public function __construct()
    {
        $this->polyclinics = new Polyclinic();
    }

    public function index(): void
    {
        $this->view('admin.polyclinics.index', [
            'title' => 'Kelola Poliklinik',
            'polyclinics' => $this->polyclinics->all(),
        ], 'admin');
    }

    public function create(): void
    {
        $this->view('admin.polyclinics.form', [
            'title' => 'Tambah Poliklinik',
            'mode' => 'create',
            'polyclinic' => null,
        ], 'admin');

        // Old input hanya dipakai sekali untuk mengisi ulang form.
        Session::clearOld();
    }

    public function store(): void
    {
        $data = $this->validateInput();
        if ($data === null) {
            redirect('/admin/polyclinics/create');
        }

        if ($this->polyclinics->findByName($data['name']) !== null) {
            Session::setOld($data);
            Session::flash('error', 'Nama poliklinik sudah digunakan. Pilih nama lain.');
            redirect('/admin/polyclinics/create');
        }

        try {
            $this->polyclinics->create($data);
            Session::flash('success', 'Poliklinik berhasil ditambahkan.');
        } catch (\PDOException $e) {
            Session::setOld($data);
            Session::flash('error', 'Gagal menyimpan poliklinik. Nama mungkin sudah digunakan.');
            redirect('/admin/polyclinics/create');
        }
        redirect('/admin/polyclinics');
    }

    public function edit(string $id): void
    {
        $polyclinic = $this->polyclinics->find((int) $id);
        if ($polyclinic === null) {
            abort(404, 'Poliklinik tidak ditemukan.');
        }
        $this->view('admin.polyclinics.form', [
            'title' => 'Edit Poliklinik',
            'mode' => 'edit',
            'polyclinic' => $polyclinic,
        ], 'admin');

        // Old input hanya dipakai sekali untuk mengisi ulang form.
        Session::clearOld();
    }

    public function update(string $id): void
    {
        $polyclinic = $this->polyclinics->find((int) $id);
        if ($polyclinic === null) {
            abort(404, 'Poliklinik tidak ditemukan.');
        }
        $data = $this->validateInput();
        if ($data === null) {
            redirect('/admin/polyclinics/' . (int) $id . '/edit');
        }

        if ($this->polyclinics->findByName($data['name'], (int) $id) !== null) {
            Session::setOld($data);
            Session::flash('error', 'Nama poliklinik sudah digunakan poliklinik lain. Pilih nama lain.');
            redirect('/admin/polyclinics/' . (int) $id . '/edit');
        }

        try {
            $this->polyclinics->update((int) $id, $data);
            Session::flash('success', 'Poliklinik berhasil diperbarui.');
        } catch (\PDOException $e) {
            Session::setOld($data);
            Session::flash('error', 'Gagal memperbarui poliklinik. Nama mungkin sudah digunakan.');
            redirect('/admin/polyclinics/' . (int) $id . '/edit');
        }
        redirect('/admin/polyclinics');
    }

    public function delete(string $id): void
    {
        $polyclinic = $this->polyclinics->find((int) $id);
        if ($polyclinic === null) {
            abort(404, 'Poliklinik tidak ditemukan.');
        }

        // Cek relasi dokter sebelum menghapus agar pesan lebih jelas.
        $doctorCount = $this->polyclinics->doctorCount((int) $id);
        if ($doctorCount > 0) {
            $word = $doctorCount === 1 ? '1 dokter' : $doctorCount . ' dokter';
            Session::flash(
                'error',
                "Poliklinik tidak dapat dihapus karena masih digunakan oleh {$word}. Nonaktifkan poliklinik melalui menu Edit."
            );
            redirect('/admin/polyclinics');
        }

        try {
            $this->polyclinics->delete((int) $id);
            Session::flash('success', 'Poliklinik berhasil dihapus.');
        } catch (\PDOException $e) {
            Session::flash('error', 'Poliklinik tidak dapat dihapus karena masih digunakan data lain. Nonaktifkan saja.');
        }
        redirect('/admin/polyclinics');
    }

    private function validateInput(): ?array
    {
        $data = [
            'name' => trim((string) ($_POST['name'] ?? '')),
            'description' => trim((string) ($_POST['description'] ?? '')),
            'is_active' => isset($_POST['is_active']) ? 1 : 0,
        ];
        $v = new Validator($data);
        $v->required('name', 'Nama poliklinik')->max('name', 100, 'Nama poliklinik');
        $v->max('description', 1000, 'Deskripsi');
        if ($v->fails()) {
            Session::setOld($data);
            Session::flash('error', $v->firstError() ?? 'Data tidak valid.');
            return null;
        }
        Session::clearOld();
        return $data;
    }
}
