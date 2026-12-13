<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= e($title ?? 'Admin') ?> - <?= e(config('app.name')) ?></title>
    <link rel="stylesheet" href="<?= e(url('assets/css/app.css')) ?>">
</head>
<body>
<header class="navbar">
    <div class="container">
        <a class="brand" href="<?= e(url('/admin/dashboard')) ?>">Panel Admin &middot; <?= e(config('app.name')) ?></a>
        <ul class="nav-links">
            <li><a href="<?= e(url('/')) ?>">Lihat Situs</a></li>
            <li>
                <form action="<?= e(url('/logout')) ?>" method="post" style="display:inline">
                    <?= csrf_field() ?>
                    <button type="submit" class="btn btn-outline btn-sm">Logout (<?= e((string) (\App\Core\Session::get('user_name') ?? '')) ?>)</button>
                </form>
            </li>
            <li><a href="<?= e(url('/password')) ?>">Ganti Password</a></li>
        </ul>
    </div>
</header>

<main>
    <div class="container">
        <?php require BASE_PATH . '/views/partials/flash.php'; ?>
        <div class="admin-layout">
            <aside class="sidebar">
                <h3>Menu</h3>
                <ul>
                    <li><a href="<?= e(url('/admin/dashboard')) ?>">Dashboard</a></li>
                    <li><a href="<?= e(url('/admin/polyclinics')) ?>">Poliklinik</a></li>
                    <li><a href="<?= e(url('/admin/doctors')) ?>">Dokter</a></li>
                    <li><a href="<?= e(url('/admin/schedules')) ?>">Jadwal Praktek</a></li>
                    <li><a href="<?= e(url('/admin/appointments')) ?>">Janji Temu</a></li>
                </ul>
            </aside>
            <section>
                <?= $content ?? '' ?>
            </section>
        </div>
    </div>
</main>

<footer>
    <div class="container">&copy; <?= date('Y') ?> <?= e(config('app.name')) ?></div>
</footer>
</body>
</html>
