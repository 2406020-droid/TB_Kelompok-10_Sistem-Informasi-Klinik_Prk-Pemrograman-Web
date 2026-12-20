<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= e($title ?? 'Klinik') ?> - <?= e(config('app.name')) ?></title>
    <link rel="stylesheet" href="<?= e(url('assets/css/app.css')) ?>">
</head>
<body>
<header class="navbar">
    <div class="container">
        <a class="brand" href="<?= e(url('/')) ?>"><?= e(config('app.name')) ?></a>
        <ul class="nav-links">
            <li><a href="<?= e(url('/')) ?>">Beranda</a></li>
            <?php if (isLoggedIn()): ?>
                <?php if (isAdmin()): ?>
                    <li><a href="<?= e(url('/admin/dashboard')) ?>">Dashboard</a></li>
                <?php else: ?>
                    <li><a href="<?= e(url('/patient/appointments')) ?>">Janji Temu</a></li>
                <?php endif; ?>
                <li><a href="<?= e(url('/password')) ?>">Ganti Password</a></li>
                <li>
                    <form action="<?= e(url('/logout')) ?>" method="post" style="display:inline">
                        <?= csrf_field() ?>
                        <button type="submit" class="btn btn-outline btn-sm">Logout (<?= e((string) (\App\Core\Session::get('user_name') ?? '')) ?>)</button>
                    </form>
                </li>
            <?php else: ?>
                <li><a href="<?= e(url('/login')) ?>">Masuk</a></li>
                <li><a class="btn btn-sm" href="<?= e(url('/register')) ?>">Daftar</a></li>
            <?php endif; ?>
        </ul>
    </div>
</header>

<main>
    <div class="container">
        <?php require BASE_PATH . '/views/partials/flash.php'; ?>
        <?= $content ?? '' ?>
    </div>
</main>

<footer>
    <div class="container">
        &copy; <?= date('Y') ?> <?= e(config('app.name')) ?> &middot; Kelompok 10
    </div>
</footer>
</body>
</html>
