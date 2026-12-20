<?php
/**
 * scripts/set-admin-password.php
 *
 * Mengatur / mengganti password admin lewat CLI tanpa menyimpan
 * teks asli di dokumen atau skrip.
 *
 * Penggunaan interaktif:
 *   php scripts/set-admin-password.php admin@klinik.local
 *
 * Penggunaan non-interaktif (CI/otomatisasi):
 *   KLINIK_ADMIN_PASSWORD="PasswordBaruKuat2026!" \
 *     php scripts/set-admin-password.php admin@klinik.local
 *
 * Kebijakan password:
 *   minimal 12 karakter, memuat huruf besar, huruf kecil,
 *   angka, dan simbol.
 */

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    fwrite(STDERR, "Skrip ini hanya dapat dijalankan dari command line (CLI).\n");
    exit(1);
}

require __DIR__ . '/../app/bootstrap.php';

use App\Core\Database;

function validatePassword(string $password): string {
    $errors = [];
    if (mb_strlen($password) < 12) {
        $errors[] = 'minimal 12 karakter';
    }
    if (!preg_match('/[A-Z]/', $password)) {
        $errors[] = 'huruf besar (A-Z)';
    }
    if (!preg_match('/[a-z]/', $password)) {
        $errors[] = 'huruf kecil (a-z)';
    }
    if (!preg_match('/[0-9]/', $password)) {
        $errors[] = 'angka (0-9)';
    }
    if (!preg_match('/[^A-Za-z0-9]/', $password)) {
        $errors[] = 'simbol (!@#$%^&* dst)';
    }
    return implode(', ', $errors);
}

function readPassword(string $prompt): string {
    echo $prompt;
    $pw = trim(fgets(STDIN));
    if ($pw === false || $pw === '') {
        fwrite(STDERR, "\nPassword tidak boleh kosong.\n");
        exit(1);
    }
    return $pw;
}

$email = $argv[1] ?? 'admin@klinik.local';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    fwrite(STDERR, "Email tidak valid: $email\n");
    exit(1);
}

$password = getenv('KLINIK_ADMIN_PASSWORD');

// Argumen --password tidak disarankan karena masuk riwayat shell / process list
foreach ($argv as $arg) {
    if (str_starts_with($arg, '--password=')) {
        $password = substr($arg, strlen('--password='));
    }
}

if ($password === null || $password === '') {
    echo "Akun admin: $email\n";
    $password = readPassword('Masukkan password baru: ');
    $confirm  = readPassword('Konfirmasi password baru: ');
    if ($password !== $confirm) {
        fwrite(STDERR, "\nKonfirmasi password tidak cocok.\n");
        exit(1);
    }
}

$errors = validatePassword($password);
if ($errors !== '') {
    fwrite(STDERR, "\nPassword terlalu lemah: $errors\n");
    exit(1);
}

$db = Database::connection();
$stmt = $db->prepare("
    SELECT id, role FROM users WHERE email = ?
");
$stmt->execute([$email]);
$user = $stmt->fetch();
if ($user === false || $user === []) {
    fwrite(STDERR, "Email $email tidak terdaftar.\n");
    exit(1);
}
if ($user['role'] !== 'admin') {
    fwrite(STDERR, "Akun $email bukan admin.\n");
    exit(1);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = $db->prepare("
    UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?
");
$stmt->execute([$hash, (int) $user['id']]);

fwrite(STDOUT, "Password admin untuk $email berhasil diubah.\n");
fwrite(STDOUT, "Hash: $hash\n");
exit(0);
