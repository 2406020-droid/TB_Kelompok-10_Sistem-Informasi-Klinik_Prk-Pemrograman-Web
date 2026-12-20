<?php
/**
 * Session class - kelola session, flash message, dan old input.
 */

declare(strict_types=1);

namespace App\Core;

final class Session
{
    /**
     * Mulai session (dipanggil sekali di bootstrap).
     * Menetapkan pengaturan session yang lebih aman.
     */
    public static function start(): void
    {
        if (session_status() === PHP_SESSION_NONE) {
            // Atur pengaturan session yang lebih aman
            ini_set('session.use_strict_mode', '1');
            ini_set('session.use_only_cookies', '1');

            $cookieParams = [
                'lifetime' => 0,
                'path' => '/',
                'httponly' => true,
                'samesite' => 'Lax',
            ];

            // Atur secure hanya jika diakses melalui HTTPS
            if (! empty($_SERVER['HTTPS']) && strtolower($_SERVER['HTTPS']) !== 'off') {
                $cookieParams['secure'] = true;
            }

            session_set_cookie_params($cookieParams);
            session_start();
        }
    }

    /**
     * Ambil nilai session.
     *
     * @param mixed $default
     * @return mixed
     */
    public static function get(string $key, mixed $default = null): mixed
    {
        return $_SESSION[$key] ?? $default;
    }

    /**
     * Set nilai session.
     */
    public static function set(string $key, mixed $value): void
    {
        $_SESSION[$key] = $value;
    }

    /**
     * Hapus nilai session.
     */
    public static function forget(string $key): void
    {
        unset($_SESSION[$key]);
    }

    /**
     * Cek apakah key ada di session.
     */
    public static function has(string $key): bool
    {
        return isset($_SESSION[$key]);
    }

    /**
     * Simpan flash message (type: success, error, info, warning).
     */
    public static function flash(string $type, string $message): void
    {
        $_SESSION['_flash'][] = ['type' => $type, 'message' => $message];
    }

    /**
     * Ambil dan hapus semua flash messages.
     * @return array
     */
    public static function pullFlash(): array
    {
        $flash = $_SESSION['_flash'] ?? [];
        unset($_SESSION['_flash']);
        return $flash;
    }

    /**
     * Simpan old input (untuk repopulate form setelah validasi gagal).
     */
    public static function setOld(array $data): void
    {
        $_SESSION['_old'] = $data;
    }

    /**
     * Ambil old input.
     *
     * @param mixed $default
     * @return mixed
     */
    public static function old(string $key, mixed $default = null): mixed
    {
        return $_SESSION['_old'][$key] ?? $default;
    }

    /**
     * Hapus old input.
     */
    public static function clearOld(): void
    {
        unset($_SESSION['_old']);
    }

    /**
     * Regenerate session ID (mencegah session fixation).
     */
    public static function regenerate(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_regenerate_id(true);
        }
    }

    /**
     * Destroy session (logout).
     */
    public static function destroy(): void
    {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params['path'], $params['domain'],
                $params['secure'], $params['httponly']
            );
        }
        session_destroy();
    }
}
