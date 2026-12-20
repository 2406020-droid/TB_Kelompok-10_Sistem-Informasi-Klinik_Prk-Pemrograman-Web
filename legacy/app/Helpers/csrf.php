<?php
/**
 * Helper untuk CSRF protection.
 */

declare(strict_types=1);

use App\Core\Session;

if (! function_exists('csrf_token')) {
    /**
     * Ambil/generate token CSRF.
     */
    function csrf_token(): string
    {
        $token = Session::get('_csrf');
        if (! is_string($token) || $token === '') {
            $token = bin2hex(random_bytes(32));
            Session::set('_csrf', $token);
        }
        return $token;
    }
}

if (! function_exists('csrf_field')) {
    /**
     * Render hidden input CSRF.
     */
    function csrf_field(): string
    {
        return '<input type="hidden" name="_token" value="' . e(csrf_token()) . '">';
    }
}

if (! function_exists('csrf_verify')) {
    /**
     * Verifikasi token CSRF.
     */
    function csrf_verify(?string $token): bool
    {
        $sessionToken = Session::get('_csrf', '');
        if (! is_string($sessionToken) || $sessionToken === '' || ! is_string($token)) {
            return false;
        }
        return hash_equals($sessionToken, $token);
    }
}
