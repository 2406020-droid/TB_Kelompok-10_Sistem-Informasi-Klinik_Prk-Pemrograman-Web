<?php
/**
 * Middleware CSRF - validasi token pada POST request.
 */

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Session;
use App\Core\Request;

class CsrfMiddleware
{
    public static function handle(): void
    {
        // Hanya cek pada request POST
        if (Request::method() !== 'POST') {
            return;
        }

        $token = $_POST['_token'] ?? null;
        $sessionToken = Session::get('_csrf', '');
        if (! $token || ! is_string($sessionToken) || ! hash_equals($sessionToken, (string)$token)) {
            Session::flash('error', 'Token CSRF tidak valid atau sudah kedaluwarsa.');
            // Redirect kembali ke halaman sebelumnya atau ke /
            $ref = $_SERVER['HTTP_REFERER'] ?? '/';
            // Ambil hanya path tanpa query agar aman
            $refPath = parse_url($ref, PHP_URL_PATH) ?? '/';
            redirect($refPath);
        }
    }
}
