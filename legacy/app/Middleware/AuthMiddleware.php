<?php
/**
 * Middleware Auth - wajib login.
 */

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Session;

class AuthMiddleware
{
    public static function handle(): void
    {
        // Jika belum login, redirect ke halaman login
        if (! Session::has('user_id')) {
            Session::flash('error', 'Silakan login terlebih dahulu.');
            redirect('/login');
        }
    }
}
