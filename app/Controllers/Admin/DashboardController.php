<?php
/**
 * DashboardController - halaman ringkasan admin.
 */

declare(strict_types=1);

namespace App\Controllers\Admin;

use App\Core\Controller;
use App\Core\Database;

class DashboardController extends Controller
{
    public function index(): void
    {
        $stats = [
            'polyclinics' => (int) (Database::fetch(
                'SELECT COUNT(*) AS total FROM polyclinics WHERE is_active = 1'
            )['total'] ?? 0),
            'doctors' => (int) (Database::fetch(
                'SELECT COUNT(*) AS total FROM doctors WHERE is_active = 1'
            )['total'] ?? 0),
            'patients' => (int) (Database::fetch(
                "SELECT COUNT(*) AS total FROM users WHERE role = 'patient'"
            )['total'] ?? 0),
            'today' => (int) (Database::fetch(
                "SELECT COUNT(*) AS total FROM appointments
                 WHERE appointment_date = CURDATE() AND status <> 'batal'"
            )['total'] ?? 0),
        ];

        $this->view('admin.dashboard', [
            'title' => 'Dashboard Admin',
            'stats' => $stats,
        ], 'admin');
    }
}
