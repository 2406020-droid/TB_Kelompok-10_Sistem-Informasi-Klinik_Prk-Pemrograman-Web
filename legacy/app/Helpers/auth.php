<?php
/**
 * Helper untuk autentikasi.
 */

declare(strict_types=1);

use App\Core\Session;

if (! function_exists('auth')) {
    /**
     * Dapatkan data user yang sedang login.
     *
     * @return array|null
     */
    function auth(): ?array
    {
        $id = Session::get('user_id');
        if ($id === null) {
            return null;
        }
        return [
            'id' => $id,
            'name' => Session::get('user_name'),
            'email' => Session::get('user_email'),
            'role' => Session::get('role'),
        ];
    }
}

if (! function_exists('isLoggedIn')) {
    function isLoggedIn(): bool
    {
        return Session::has('user_id');
    }
}

if (! function_exists('isAdmin')) {
    function isAdmin(): bool
    {
        return Session::get('role') === 'admin';
    }
}

if (! function_exists('isPatient')) {
    function isPatient(): bool
    {
        return Session::get('role') === 'patient';
    }
}

if (! function_exists('requireLogin')) {
    function requireLogin(): void
    {
        if (! isLoggedIn()) {
            flash('error', 'Silakan login terlebih dahulu.', '/login');
        }
    }
}

if (! function_exists('requireRole')) {
    function requireRole(string $role): void
    {
        requireLogin();
        if (Session::get('role') !== $role) {
            abort(403, 'Akses ditolak.');
        }
    }
}
