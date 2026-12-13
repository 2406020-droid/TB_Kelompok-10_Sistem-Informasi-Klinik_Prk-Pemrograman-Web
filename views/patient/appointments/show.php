<?php $a = $appointment; ?>
<div class="card" style="max-width:760px">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap">
        <div>
            <h2 style="margin-bottom:0.2rem">Detail Janji Temu</h2>
            <p style="color:var(--muted)">Kode booking: <strong><?= e((string) $a['booking_code']) ?></strong></p>
        </div>
        <span class="badge <?= e(statusBadgeClass((string) $a['status'])) ?>" style="font-size:0.9rem; padding:0.35rem 0.8rem">
            <?= e(statusLabel((string) $a['status'])) ?>
        </span>
    </div>

    <table class="table" style="margin-top:1rem">
        <tr><th style="width:220px">Nama Pasien</th><td><?= e((string) (\App\Core\Session::get('user_name') ?? '-')) ?></td></tr>
        <tr><th>Poliklinik</th><td><?= e((string) $a['polyclinic_name']) ?></td></tr>
        <tr><th>Dokter</th><td><?= e((string) $a['doctor_name']) ?></td></tr>
        <tr><th>Hari / Jam Praktek</th>
            <td><?= e(dayName((int) $a['day_of_week'])) ?>,
                <?= e(substr((string) $a['start_time'], 0, 5)) ?> - <?= e(substr((string) $a['end_time'], 0, 5)) ?></td></tr>
        <tr><th>Tanggal Kunjungan</th><td><?= e(formatDate((string) $a['appointment_date'])) ?> (<?= e((string) $a['appointment_date']) ?>)</td></tr>
        <tr><th>Nomor Antrean</th><td style="font-size:1.4rem; font-weight:700; color:var(--primary-dark)">#<?= (int) $a['queue_number'] ?></td></tr>
        <tr><th>Keluhan</th><td><?= e((string) ($a['complaint'] ?: '-')) ?></td></tr>
        <tr><th>Dibuat pada</th><td><?= e((string) $a['created_at']) ?></td></tr>
        <?php if ((string) $a['status'] === 'batal' && !empty($a['cancel_reason'])): ?>
            <tr><th>Alasan Batal</th><td><?= e((string) $a['cancel_reason']) ?></td></tr>
        <?php endif; ?>
    </table>

    <div style="margin-top:1rem; display:flex; gap:0.6rem; flex-wrap:wrap">
        <a class="btn btn-outline" href="<?= e(url('/patient/appointments')) ?>">Kembali</a>
        <?php if ((string) $a['status'] === 'terdaftar'): ?>
            <form action="<?= e(url('/patient/appointments/' . (int) $a['id'] . '/cancel')) ?>"
                  method="post" style="display:inline"
                  onsubmit="return confirm('Batalkan janji temu ini? Kuota akan dikembalikan.')">
                <?= csrf_field() ?>
                <button type="submit" class="btn btn-danger">Batalkan Janji</button>
            </form>
        <?php endif; ?>
    </div>
</div>
