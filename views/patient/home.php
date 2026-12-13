<section class="hero">
    <h1>Selamat Datang di Klinik Kami</h1>
    <p>
        Sistem informasi klinik untuk pendaftaran janji temu dokter.
        Lihat jadwal praktek dokter, pilih poliklinik, dan ambil nomor antrean
        secara online tanpa perlu mengantre panjang.
    </p>
    <p style="margin-top: 1rem">
        <?php if (isLoggedIn()): ?>
            <a class="btn" href="<?= e(url('/patient/appointments')) ?>">Lihat Janji Temu Saya</a>
        <?php else: ?>
            <a class="btn" href="<?= e(url('/register')) ?>">Daftar Sekarang</a>
            <a class="btn btn-outline" href="<?= e(url('/login')) ?>">Masuk</a>
        <?php endif; ?>
    </p>
</section>

<div class="grid">
    <div class="card">
        <h2>Jadwal Praktek</h2>
        <p>Pilih poliklinik dan dokter, lalu lihat hari serta jam praktek yang tersedia.</p>
    </div>
    <div class="card">
        <h2>Pendaftaran Online</h2>
        <p>Daftar janji temu dengan mengisi keluhan dan memilih tanggal kunjungan.</p>
    </div>
    <div class="card">
        <h2>Nomor Antrean Otomatis</h2>
        <p>Nomor antrean diberikan otomatis per dokter dan tanggal kunjungan.</p>
    </div>
</div>
