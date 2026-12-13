<?php
/**
 * HomeController - menampilkan halaman utama dan handling redirect role.
 */

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Request;

class HomeController extends Controller
{
    public function index(): void
    {
        // Jika sudah login, redirect sesuai role
        if (isLoggedIn()) {
            if (isAdmin()) {
                redirect('/admin/dashboard');
            }
            if (isPatient()) {
                redirect('/patient/appointments');
            }
        }

        // Render halaman beranda (bisa datang publik atau belum login)
        $this->view('patient.home', ['title' => 'Beranda Klinik']);
    }
}
