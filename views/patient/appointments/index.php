<div class="card">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem">
        <h2 style="margin:0">Janji Temu Saya</h2>
        <a class="btn" href="<?= e(url('/patient/appointments/create')) ?>">+ Daftar Janji Temu</a>
    </div>

    <?php if ($appointments === []): ?>
        <p style="margin-top:1rem; color:var(--muted)">Belum ada janji temu. Silakan daftar untuk memilih dokter dan jadwal.</p>
    <?php else: ?>
        <div style="overflow-x:auto; margin-top:1rem">
            <table class="table">
                <thead>
                    <tr>
                        <th>Kode Booking</th>
                        <th>Tanggal</th>
                        <th>Poliklinik / Dokter</th>
                        <th>Waktu</th>
                        <th>No. Antrean</th>
                        <th>Status</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($appointments as $a): ?>
                        <tr>
                            <td><?= e((string) $a['booking_code']) ?></td>
                            <td><?= e(formatDate((string) $a['appointment_date'])) ?><br>
                                <small style="color:var(--muted)"><?= e(dayName((int) $a['day_of_week'])) ?></small></td>
                            <td>
                                <?= e((string) $a['polyclinic_name']) ?><br>
                                <small style="color:var(--muted)"><?= e((string) $a['doctor_name']) ?></small>
                            </td>
                            <td><?= e(substr((string) $a['start_time'], 0, 5)) ?> - <?= e(substr((string) $a['end_time'], 0, 5)) ?></td>
                            <td><strong>#<?= (int) $a['queue_number'] ?></strong></td>
                            <td>
                                <span class="badge <?= e(statusBadgeClass((string) $a['status'])) ?>">
                                    <?= e(statusLabel((string) $a['status'])) ?>
                                </span>
                            </td>
                            <td style="white-space:nowrap">
                                <a class="btn btn-outline btn-sm" href="<?= e(url('/patient/appointments/' . (int) $a['id'])) ?>">Detail</a>
                                <?php if ((string) $a['status'] === 'terdaftar'): ?>
                                    <form action="<?= e(url('/patient/appointments/' . (int) $a['id'] . '/cancel')) ?>"
                                          method="post" style="display:inline"
                                          onsubmit="return confirm('Batalkan janji temu ini? Kuota akan kembali tersedia.')">
                                        <?= csrf_field() ?>
                                        <button type="submit" class="btn btn-danger btn-sm">Batalkan</button>
                                    </form>
                                <?php endif; ?>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>
