<?php
/**
 * Middleware Guest - redirect jika sudah login.
 */

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Session;

class GuestMiddleware
{
    public static function handle(): void
    {
        // Jika sudah login, redirect ke dashboard sesuai role
        if (Session::has('user_id')) {
            $role = Session::get('role');
            if ($role === 'admin') {
                redirect('/admin/dashboard');
            }
            redirect('/');
        }
    }
}
