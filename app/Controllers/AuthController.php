<?php
/**
 * AuthController - login, register, logout.
 */

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Controller;
use App\Core\Session;
use App\Core\Validator;
use App\Services\AuthService;

class AuthController extends Controller
{
    private AuthService $auth;

    public function __construct()
    {
        $this->auth = new AuthService();
    }

    public function showLogin(): void
    {
        $this->view('auth.login', [
            'title' => 'Masuk',
        ], 'auth');
    }

    public function login(): void
    {
        $email = trim((string) ($_POST['email'] ?? ''));
        $password = (string) ($_POST['password'] ?? '');

        $validator = new Validator(['email' => $email, 'password' => $password]);
        $validator->required('email', 'Email')->email('email', 'Email');
        $validator->required('password', 'Password');

        if ($validator->fails()) {
            Session::setOld(['email' => $email]);
            Session::flash('error', $validator->firstError() ?? 'Data tidak valid.');
            redirect('/login');
        }

        if (! $this->auth->attempt($email, $password)) {
            Session::setOld(['email' => $email]);
            Session::flash('error', 'Email atau password salah, atau akun nonaktif.');
            redirect('/login');
        }

        Session::clearOld();

        // Rotasi token CSRF setelah login agar token lama tidak bisa dipakai ulang
        Session::forget('_csrf');

        if (isAdmin()) {
            redirect('/admin/dashboard');
        }
        redirect('/patient/appointments');
    }

    public function showRegister(): void
    {
        $this->view('auth.register', [
            'title' => 'Daftar Akun Pasien',
        ], 'auth');
    }

    public function register(): void
    {
        $data = [
            'name' => trim((string) ($_POST['name'] ?? '')),
            'email' => trim((string) ($_POST['email'] ?? '')),
            'phone' => trim((string) ($_POST['phone'] ?? '')),
            'password' => (string) ($_POST['password'] ?? ''),
            'password_confirmation' => (string) ($_POST['password_confirmation'] ?? ''),
        ];

        // Hanya input non-sensitif yang boleh disimpan ke session (password tidak)
        $oldData = [
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'],
        ];

        $validator = new Validator($data);
        $validator->required('name', 'Nama lengkap')->max('name', 100, 'Nama lengkap');
        $validator->required('email', 'Email')->email('email', 'Email')->max('email', 150, 'Email');
        $validator->max('phone', 20, 'No. HP');
        $validator->required('password', 'Password')->min('password', 8, 'Password');
        $validator->confirmed('password', 'password_confirmation', 'password');

        if ($validator->fails()) {
            Session::setOld($oldData);
            Session::flash('error', $validator->firstError() ?? 'Data tidak valid.');
            redirect('/register');
        }

        try {
            $this->auth->register($data);
        } catch (\RuntimeException $e) {
            Session::setOld($oldData);
            Session::flash('error', $e->getMessage());
            redirect('/register');
        }

        Session::clearOld();
        Session::flash('success', 'Registrasi berhasil. Silakan login.');
        redirect('/login');
    }

    public function logout(): void
    {
        $this->auth->logout();
        Session::start();
        Session::flash('success', 'Anda telah logout.');
        redirect('/login');
    }

    /**
     * Tampilkan formulir ganti password.
     * Hanya untuk pengguna yang sudah login (dijaga AuthMiddleware).
     */
    public function showChangePassword(): void
    {
        $this->view('auth.change-password', [
            'title' => 'Ganti Password',
        ], 'app');
    }

    /**
     * Proses ganti password.
     * Memerlukan password lama, password baru, dan konfirmasi.
     */
    public function changePassword(): void
    {
        $userId = Session::get('user_id');
        if ($userId === null) {
            redirect('/login');
        }

        $currentPassword = (string) ($_POST['current_password'] ?? '');
        $newPassword = (string) ($_POST['new_password'] ?? '');
        $newPasswordConfirmation = (string) ($_POST['new_password_confirmation'] ?? '');

        $validator = new Validator([
            'current_password' => $currentPassword,
            'new_password' => $newPassword,
            'new_password_confirmation' => $newPasswordConfirmation,
        ]);

        $validator->required('current_password', 'Password lama');
        $validator->required('new_password', 'Password baru')->min('new_password', 8, 'Password baru');
        $validator->confirmed('new_password', 'new_password_confirmation', 'Password baru');

        if ($validator->fails()) {
            // Password tidak disimpan ke session (data sensitif)
            Session::flash('error', $validator->firstError() ?? 'Data tidak valid.');
            redirect('/password');
        }

        try {
            $this->auth->changePassword((int) $userId, $currentPassword, $newPassword);
        } catch (\RuntimeException $e) {
            Session::flash('error', $e->getMessage());
            redirect('/password');
        }

        // Rotasi token CSRF setelah password berhasil diubah
        Session::forget('_csrf');

        Session::clearOld();
        Session::flash('success', 'Password berhasil diubah.');
        redirect('/password');
    }
}
