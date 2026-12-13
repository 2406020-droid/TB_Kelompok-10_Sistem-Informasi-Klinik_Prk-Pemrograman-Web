<?php
/**
 * AuthService - logika autentikasi (register, login, logout, ganti password).
 * Menggunakan password_hash() / password_verify().
 */

declare(strict_types=1);

namespace App\Services;

use App\Core\Session;
use App\Models\User;

final class AuthService
{
    private User $users;

    public function __construct()
    {
        $this->users = new User();
    }

    /**
     * Registrasi user baru.
     *
     * @param array $data {name, email, phone, password, role}
     * @return int User ID yang dibuat
     * @throws \RuntimeException Jika email sudah terdaftar
     */
    public function register(array $data): int
    {
        if ($this->users->emailExists($data['email'])) {
            throw new \RuntimeException('Email sudah terdaftar.');
        }

        $passwordHash = password_hash($data['password'], PASSWORD_DEFAULT);

        try {
            return $this->users->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password_hash' => $passwordHash,
                'role' => $data['role'] ?? 'patient',
            ]);
        } catch (\PDOException $e) {
            // Kode 23000 = pelanggaran constraint (mis. email duplikat karena race condition)
            if ($e->getCode() === '23000') {
                throw new \RuntimeException('Email sudah terdaftar.');
            }
            throw $e;
        }
    }

    /**
     * Coba login. Jika berhasil, set session dan regenerate ID.
     *
     * @return bool True jika login berhasil
     */
    public function attempt(string $email, string $password): bool
    {
        $user = $this->users->findByEmail($email);

        if ($user === null || (int) $user['is_active'] !== 1) {
            return false;
        }

        if (! password_verify($password, $user['password_hash'])) {
            return false;
        }

        // Regenerate session ID sebelum simpan data login (mencegah session fixation)
        Session::regenerate();

        Session::set('user_id', (int) $user['id']);
        Session::set('user_name', $user['name']);
        Session::set('user_email', $user['email']);
        Session::set('role', $user['role']);

        return true;
    }

    /**
     * Logout - destroy session.
     */
    public function logout(): void
    {
        Session::destroy();
    }

    /**
     * Ganti password user.
     *
     * @throws \RuntimeException Jika password lama salah
     */
    public function changePassword(int $userId, string $currentPassword, string $newPassword): void
    {
        $user = $this->users->find($userId);
        if ($user === null || ! password_verify($currentPassword, $user['password_hash'])) {
            throw new \RuntimeException('Password lama tidak sesuai.');
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        $this->users->updatePassword($userId, $newHash);

        // Regenerate session ID setelah ganti password
        Session::regenerate();
    }
}
