<?php
/**
 * Helper functions - fungsi global untuk aplikasi.
 */

declare(strict_types=1);

use App\Core\Config;
use App\Core\Database;
use App\Core\Request;
use App\Core\Session;
use App\Core\View;

if (! function_exists('config')) {
    /**
     * Ambil nilai konfigurasi.
     *
     * @param mixed $default
     * @return mixed
     */
    function config(string $key, mixed $default = null): mixed
    {
        return Config::get($key, $default);
    }
}

if (! function_exists('url')) {
    /**
     * Bangun URL lengkap.
     *
     * @param string $path Path relatif (contoh: '/login')
     * @return string
     */
    function url(string $path = ''): string
    {
        $base = config('app.base_url', '');
        $path = ltrim($path, '/');
        return rtrim($base, '/') . '/' . $path;
    }
}

if (! function_exists('asset')) {
    /**
     * Bangun URL aset (CSS/JS/img) di folder public/assets.
     */
    function asset(string $path): string
    {
        return url('assets/' . ltrim($path, '/'));
    }
}

if (! function_exists('e')) {
    /**
     * Escape output HTML untuk mencegah XSS.
     */
    function e(?string $value = null): string
    {
        return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}

if (! function_exists('redirect')) {
    /**
     * Redirect ke path atau URL absolut.
     */
    function redirect(string $path): never
    {
        $target = preg_match('#^https?://#i', $path) ? $path : url($path);
        header('Location: ' . $target, true, 302);
        exit;
    }
}

if (! function_exists('back')) {
    /**
     * Redirect ke halaman sebelumnya atau '/' jika tidak ada referer.
     */
    function back(): never
    {
        $ref = $_SERVER['HTTP_REFERER'] ?? '/';
        redirect($ref);
    }
}

if (! function_exists('old')) {
    /**
     * Ambil old input dari session.
     */
    function old(string $key, mixed $default = null): mixed
    {
        return Session::old($key, $default);
    }
}

if (! function_exists('flash')) {
    /**
     * Simpan flash message dan redirect.
     *
     * @param string $type success|error|info|warning
     * @param string $message
     * @param string $path Path redirect
     */
    function flash(string $type, string $message, string $path = '/'): void
    {
        Session::flash($type, $message);
        redirect($path);
    }
}

if (! function_exists('db')) {
    /**
     * Dapatkan instance Database/PDO.
     */
    function db(): \PDO
    {
        return Database::connection();
    }
}

if (! function_exists('abort')) {
    /**
     * Tampilkan halaman error HTTP.
     */
    function abort(int $code, string $message = ''): void
    {
        http_response_code($code);
        \App\Core\View::renderPartial('errors/' . $code, [
            'code' => $code,
            'message' => $message,
        ]);
        exit;
    }
}

if (! function_exists('parsePathId')) {
    /**
     * Ekstrak ID integer dari path.
     * Digunakan untuk parse parameter URL seperti /polyclinics/5/edit.
     */
    function parsePathId(string $path): int
    {
        preg_match('#/(\d+)#', $path, $matches);
        return isset($matches[1]) ? (int) $matches[1] : 0;
    }
}

if (! function_exists('statusLabel')) {
    /**
     * Label status janji temu (Bahasa Indonesia).
     */
    function statusLabel(string $status): string
    {
        return match ($status) {
            'terdaftar' => 'Terdaftar',
            'selesai' => 'Selesai Diperiksa',
            'batal' => 'Batal',
            default => ucfirst($status),
        };
    }
}

if (! function_exists('statusBadgeClass')) {
    function statusBadgeClass(string $status): string
    {
        return match ($status) {
            'terdaftar' => 'badge-terdaftar',
            'selesai' => 'badge-selesai',
            'batal' => 'badge-batal',
            default => 'badge',
        };
    }
}
