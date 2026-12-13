<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= e($title ?? 'Masuk') ?> - <?= e(config('app.name')) ?></title>
    <link rel="stylesheet" href="<?= e(url('assets/css/app.css')) ?>">
</head>
<body>
<header class="navbar">
    <div class="container">
        <a class="brand" href="<?= e(url('/')) ?>"><?= e(config('app.name')) ?></a>
        <ul class="nav-links">
            <li><a href="<?= e(url('/')) ?>">Beranda</a></li>
            <li><a href="<?= e(url('/login')) ?>">Masuk</a></li>
            <li><a class="btn btn-sm" href="<?= e(url('/register')) ?>">Daftar</a></li>
        </ul>
    </div>
</header>

<main class="auth-page">
    <div class="container">
        <?php require BASE_PATH . '/views/partials/flash.php'; ?>
        <?= $content ?? '' ?>
    </div>
</main>

<footer>
    <div class="container">
        &copy; <?= date('Y') ?> <?= e(config('app.name')) ?>
    </div>
</footer>
</body>
</html>
