<?php
/**
 * Model User - akses tabel users.
 */

declare(strict_types=1);

namespace App\Models;

final class User extends Model
{
    public function find(int $id): ?array
    {
        return $this->fetch(
            'SELECT * FROM users WHERE id = ?',
            [$id]
        );
    }

    public function findByEmail(string $email): ?array
    {
        return $this->fetch(
            'SELECT * FROM users WHERE email = ?',
            [$email]
        );
    }

    public function emailExists(string $email): bool
    {
        return $this->findByEmail($email) !== null;
    }

    /**
     * Buat user baru dan kembalikan id-nya.
     *
     * @param array $data {name, email, phone, password_hash, role}
     * @return int
     */
    public function create(array $data): int
    {
        $this->execute(
            'INSERT INTO users (name, email, phone, password_hash, role)
             VALUES (?, ?, ?, ?, ?)',
            [
                $data['name'],
                $data['email'],
                $data['phone'] ?? null,
                $data['password_hash'],
                $data['role'] ?? 'patient',
            ]
        );
        return $this->lastInsertId();
    }

    /**
     * Update password hash user.
     */
    public function updatePassword(int $id, string $passwordHash): bool
    {
        return $this->execute(
            'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
            [$passwordHash, $id]
        ) > 0;
    }
}
