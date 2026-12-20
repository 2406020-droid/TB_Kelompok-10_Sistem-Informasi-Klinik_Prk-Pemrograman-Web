<?php
/**
 * Middleware Admin - pastikan hanya admin yang mengakses.
 */

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Session;

class AdminMiddleware
{
    public static function handle(): void
    {
        if (! Session::has('user_id')) {
            Session::flash('error', 'Akses ditolak. Silakan login.');
            redirect('/login');
        }
        if (Session::get('role') !== 'admin') {
            abort(403, 'Anda tidak memiliki akses sebagai admin.');
        }
    }
}
