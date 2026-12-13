<?php
/**
 * Routing aplikasi.
 * Daftarkan semua rute halaman (PHP Views) di sini.
 */

declare(strict_types=1);

use App\Controllers\Admin\AppointmentController as AdminAppointmentController;
use App\Controllers\Admin\DashboardController;
use App\Controllers\Admin\DoctorController;
use App\Controllers\Admin\PolyclinicController;
use App\Controllers\Admin\ScheduleController;
use App\Controllers\AuthController;
use App\Controllers\HomeController;
use App\Controllers\Patient\AppointmentController as PatientAppointmentController;
use App\Core\Router;
use App\Middleware\AdminMiddleware;
use App\Middleware\AuthMiddleware;
use App\Middleware\CsrfMiddleware;
use App\Middleware\GuestMiddleware;
use App\Middleware\PatientMiddleware;

$router = new Router();

// ==================== Halaman Publik ====================
$router->get('/', [HomeController::class, 'index']);

// ==================== Autentikasi ====================
$router->get('/login', [AuthController::class, 'showLogin'], [GuestMiddleware::class]);
$router->post('/login', [AuthController::class, 'login'], [GuestMiddleware::class, CsrfMiddleware::class]);
$router->get('/register', [AuthController::class, 'showRegister'], [GuestMiddleware::class]);
$router->post('/register', [AuthController::class, 'register'], [GuestMiddleware::class, CsrfMiddleware::class]);
$router->post('/logout', [AuthController::class, 'logout'], [CsrfMiddleware::class]);
$router->get('/password', [AuthController::class, 'showChangePassword'], [AuthMiddleware::class]);
$router->post('/password', [AuthController::class, 'changePassword'], [AuthMiddleware::class, CsrfMiddleware::class]);

// ==================== Pasien: Janji Temu ====================
// Urutan penting: /create harus didaftarkan sebelum parameter {id}
$router->get('/patient/appointments/create', [PatientAppointmentController::class, 'create'], [PatientMiddleware::class]);
$router->post('/patient/appointments', [PatientAppointmentController::class, 'store'], [PatientMiddleware::class, CsrfMiddleware::class]);
$router->get('/patient/appointments/{id}', [PatientAppointmentController::class, 'show'], [PatientMiddleware::class]);
$router->post('/patient/appointments/{id}/cancel', [PatientAppointmentController::class, 'cancel'], [PatientMiddleware::class, CsrfMiddleware::class]);
$router->get('/patient/appointments', [PatientAppointmentController::class, 'index'], [PatientMiddleware::class]);

// ==================== Admin ====================
// Poliklinik
$router->get('/admin/polyclinics', [PolyclinicController::class, 'index'], [AdminMiddleware::class]);
$router->get('/admin/polyclinics/create', [PolyclinicController::class, 'create'], [AdminMiddleware::class]);
$router->post('/admin/polyclinics', [PolyclinicController::class, 'store'], [AdminMiddleware::class, CsrfMiddleware::class]);
$router->get('/admin/polyclinics/{id}/edit', [PolyclinicController::class, 'edit'], [AdminMiddleware::class]);
$router->post('/admin/polyclinics/{id}', [PolyclinicController::class, 'update'], [AdminMiddleware::class, CsrfMiddleware::class]);
$router->post('/admin/polyclinics/{id}/delete', [PolyclinicController::class, 'delete'], [AdminMiddleware::class, CsrfMiddleware::class]);

// Dokter
$router->get('/admin/doctors', [DoctorController::class, 'index'], [AdminMiddleware::class]);
$router->get('/admin/doctors/create', [DoctorController::class, 'create'], [AdminMiddleware::class]);
$router->post('/admin/doctors', [DoctorController::class, 'store'], [AdminMiddleware::class, CsrfMiddleware::class]);
$router->get('/admin/doctors/{id}/edit', [DoctorController::class, 'edit'], [AdminMiddleware::class]);
$router->post('/admin/doctors/{id}', [DoctorController::class, 'update'], [AdminMiddleware::class, CsrfMiddleware::class]);
$router->post('/admin/doctors/{id}/delete', [DoctorController::class, 'delete'], [AdminMiddleware::class, CsrfMiddleware::class]);

// Jadwal Praktek
$router->get('/admin/schedules', [ScheduleController::class, 'index'], [AdminMiddleware::class]);
$router->get('/admin/schedules/create', [ScheduleController::class, 'create'], [AdminMiddleware::class]);
$router->post('/admin/schedules', [ScheduleController::class, 'store'], [AdminMiddleware::class, CsrfMiddleware::class]);
$router->get('/admin/schedules/{id}/edit', [ScheduleController::class, 'edit'], [AdminMiddleware::class]);
$router->post('/admin/schedules/{id}', [ScheduleController::class, 'update'], [AdminMiddleware::class, CsrfMiddleware::class]);
$router->post('/admin/schedules/{id}/delete', [ScheduleController::class, 'delete'], [AdminMiddleware::class, CsrfMiddleware::class]);

// Dashboard & Rekap Janji Temu
$router->get('/admin/dashboard', [DashboardController::class, 'index'], [AdminMiddleware::class]);
$router->get('/admin/appointments', [AdminAppointmentController::class, 'index'], [AdminMiddleware::class]);
$router->post('/admin/appointments/{id}/status', [AdminAppointmentController::class, 'status'], [AdminMiddleware::class, CsrfMiddleware::class]);

return $router;
