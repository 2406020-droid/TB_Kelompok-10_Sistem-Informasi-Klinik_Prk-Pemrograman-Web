<?php
/**
 * Middleware Patient - pastikan hanya pasien yang mengakses.
 */

declare(strict_types=1);

namespace App\Middleware;

use App\Core\Session;

class PatientMiddleware
{
    public static function handle(): void
    {
        if (! Session::has('user_id')) {
            Session::flash('error', 'Akses ditolak. Silakan login.');
            redirect('/login');
        }
        if (Session::get('role') !== 'patient') {
            abort(403, 'Anda tidak memiliki akses sebagai pasien.');
        }
    }
}
