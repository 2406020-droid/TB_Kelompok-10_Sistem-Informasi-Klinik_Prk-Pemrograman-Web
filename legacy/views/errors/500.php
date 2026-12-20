<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>500 - <?= e(config('app.name')) ?></title>
    <link rel="stylesheet" href="<?= e(url('assets/css/app.css')) ?>">
</head>
<body>
<main class="auth-page">
    <div class="form-card" style="text-align:center">
        <h1 style="font-size:2.2rem; color:var(--danger)">500</h1>
        <p style="margin:0.8rem 0 1.2rem; color:var(--muted)"><?= e($message ?: 'Terjadi kesalahan pada server.') ?></p>
        <p style="margin-bottom:1rem; font-size:0.8rem; color:var(--muted)">Coba muat ulang halaman.</p>
        <a class="btn" href="<?= e(url('/')) ?>">Kembali ke Beranda</a>
    </div>
</main>
</body>
</html>
