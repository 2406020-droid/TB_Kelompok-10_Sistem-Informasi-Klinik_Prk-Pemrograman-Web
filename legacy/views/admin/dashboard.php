<h1 style="margin-bottom: 1rem">Dashboard Admin</h1>

<div class="grid" style="margin-bottom: 1.5rem;">
    <div class="stat-card">
        <div class="stat-value"><?= e((string) ($stats['polyclinics'] ?? 0)) ?></div>
        <div class="stat-label">Poliklinik Aktif</div>
    </div>
    <div class="stat-card">
        <div class="stat-value"><?= e((string) ($stats['doctors'] ?? 0)) ?></div>
        <div class="stat-label">Dokter Aktif</div>
    </div>
    <div class="stat-card">
        <div class="stat-value"><?= e((string) ($stats['patients'] ?? 0)) ?></div>
        <div class="stat-label">Pasien Terdaftar</div>
    </div>
    <div class="stat-card">
        <div class="stat-value"><?= e((string) ($stats['today'] ?? 0)) ?></div>
        <div class="stat-label">Kunjungan Hari Ini (non-batal)</div>
    </div>
</div>

<div class="card">
    <h2>Menu Pengelolaan</h2>
    <p style="color: var(--muted); margin-bottom: 1rem;">
        Gunakan menu di samping atau tombol di bawah untuk mengelola data klinik.
    </p>
    <p style="display:flex; gap:0.6rem; flex-wrap:wrap;">
        <a class="btn btn-outline" href="<?= e(url('/admin/polyclinics')) ?>">Poliklinik</a>
        <a class="btn btn-outline" href="<?= e(url('/admin/doctors')) ?>">Dokter</a>
        <a class="btn btn-outline" href="<?= e(url('/admin/schedules')) ?>">Jadwal Praktek</a>
        <a class="btn btn-outline" href="<?= e(url('/admin/appointments')) ?>">Janji Temu</a>
    </p>
</div>
