<div class="card">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem">
        <h2 style="margin:0">Data Dokter</h2>
        <a class="btn" href="<?= e(url('/admin/doctors/create')) ?>">+ Tambah Dokter</a>
    </div>

    <?php if ($doctors === []): ?>
        <p style="margin-top:1rem; color:var(--muted)">Belum ada data dokter.</p>
    <?php else: ?>
        <div style="overflow-x:auto; margin-top:1rem">
            <table class="table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Nama</th>
                        <th>Poliklinik</th>
                        <th>Spesialisasi</th>
                        <th>No. STR</th>
                        <th>Status</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($doctors as $i => $d): ?>
                    <tr>
                        <td><?= $i + 1 ?></td>
                        <td><?= e((string) $d['name']) ?></td>
                        <td><?= e((string) ($d['polyclinic_name'] ?? '-')) ?></td>
                        <td><?= e((string) ($d['specialization'] ?: '-')) ?></td>
                        <td><?= e((string) ($d['str_number'] ?: '-')) ?></td>
                        <td>
                            <span class="badge <?= (int) $d['is_active'] === 1 ? 'badge-selesai' : 'badge-batal' ?>">
                                <?= (int) $d['is_active'] === 1 ? 'Aktif' : 'Nonaktif' ?>
                            </span>
                        </td>
                        <td style="white-space:nowrap">
                            <a class="btn btn-outline btn-sm" href="<?= e(url('/admin/doctors/' . (int) $d['id'] . '/edit')) ?>">Edit</a>
                            <form action="<?= e(url('/admin/doctors/' . (int) $d['id'] . '/delete')) ?>" method="post" style="display:inline" onsubmit="return confirm('Hapus dokter ini?')">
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
