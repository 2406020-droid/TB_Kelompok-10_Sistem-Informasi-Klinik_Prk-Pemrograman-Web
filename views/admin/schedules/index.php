<div class="card">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem">
        <h2 style="margin:0">Jadwal Praktek</h2>
        <a class="btn" href="<?= e(url('/admin/schedules/create')) ?>">+ Tambah Jadwal</a>
    </div>

    <?php if ($schedules === []): ?>
        <p style="margin-top:1rem; color:var(--muted)">Belum ada jadwal praktek.</p>
    <?php else: ?>
        <div style="overflow-x:auto; margin-top:1rem">
            <table class="table">
                <thead>
                    <tr>
                        <th>Dokter</th>
                        <th>Poliklinik</th>
                        <th>Hari</th>
                        <th>Jam</th>
                        <th>Kuota</th>
                        <th>Status</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($schedules as $s): ?>
                    <tr>
                        <td><?= e((string) $s['doctor_name']) ?></td>
                        <td><?= e((string) $s['polyclinic_name']) ?></td>
                        <td><?= e(dayName((int) $s['day_of_week'])) ?></td>
                        <td><?= e(substr((string) $s['start_time'], 0, 5)) ?> - <?= e(substr((string) $s['end_time'], 0, 5)) ?></td>
                        <td><?= (int) $s['quota'] ?></td>
                        <td>
                            <span class="badge <?= (int) $s['is_active'] === 1 ? 'badge-selesai' : 'badge-batal' ?>">
                                <?= (int) $s['is_active'] === 1 ? 'Aktif' : 'Nonaktif' ?>
                            </span>
                        </td>
                        <td style="white-space:nowrap">
                            <a class="btn btn-outline btn-sm" href="<?= e(url('/admin/schedules/' . (int) $s['id'] . '/edit')) ?>">Edit</a>
                            <form action="<?= e(url('/admin/schedules/' . (int) $s['id'] . '/delete')) ?>" method="post" style="display:inline" onsubmit="return confirm('Hapus jadwal ini?')">
                                <?= csrf_field() ?>
                                <button type="submit" class="btn btn-danger btn-sm">Hapus</button>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>
