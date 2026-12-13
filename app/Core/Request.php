<?php
/**
 * Request class - handle input HTTP (GET/POST).
 */

declare(strict_types=1);

namespace App\Core;

final class Request
{
    /**
     * Dapatkan metode HTTP (GET/POST/PUT/DELETE).
     */
    public static function method(): string
    {
        return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    }

    /**
     * Dapatkan path URL (contoh: /login, /admin/polyclinics).
     */
    public static function path(): string
    {
        $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        return '/' . trim($uri, '/');
    }

    /**
     * Dapatkan nilai input (POST atau GET).
     *
     * @param string $key     Nama input
     * @param mixed  $default Nilai default jika input tidak ada
     * @return mixed
     */
    public static function input(string $key, mixed $default = null): mixed
    {
        return $_POST[$key] ?? $_GET[$key] ?? $default;
    }

    /**
     * Dapatkan semua input POST.
     */
    public static function post(): array
    {
        return $_POST;
    }

    /**
     * Dapatkan nilai input POST.
     *
     * @param string $key     Nama input
     * @param mixed  $default Nilai default jika input tidak ada
     * @return mixed
     */
    public static function get(string $key, mixed $default = null): mixed
    {
        return $_GET[$key] ?? $default;
    }

    /**
     * Dapatkan nilai input POST spesifik.
     *
     * @param string $key     Nama input
     * @param mixed  $default Nilai default jika input tidak ada
     * @return mixed
     */
    public static function postValue(string $key, mixed $default = null): mixed
    {
        return $_POST[$key] ?? $default;
    }
}
