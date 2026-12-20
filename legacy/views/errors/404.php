<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= e((string) ($code ?? 404)) ?> - <?= e(config('app.name')) ?></title>
    <link rel="stylesheet" href="<?= e(url('assets/css/app.css')) ?>">
</head>
<body>
<main class="auth-page">
    <div class="form-card" style="text-align:center">
        <h1 style="font-size:2.2rem; color:var(--primary-dark)"><?= e((string) ($code ?? 404)) ?></h1>
        <p style="margin:0.8rem 0 1.2rem; color:var(--muted)"><?= e($message ?: 'Halaman tidak ditemukan.') ?></p>
        <a class="btn" href="<?= e(url('/')) ?>">Kembali ke Beranda</a>
    </div>
</main>
</body>
</html>
