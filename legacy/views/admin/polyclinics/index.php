<div class="card">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem">
        <h2 style="margin:0">Data Poliklinik</h2>
        <a class="btn" href="<?= e(url('/admin/polyclinics/create')) ?>">+ Tambah Poliklinik</a>
    </div>

    <?php if ($polyclinics === []): ?>
        <p style="margin-top:1rem; color:var(--muted)">Belum ada data poliklinik.</p>
    <?php else: ?>
        <div style="overflow-x:auto; margin-top:1rem">
            <table class="table">
                <thead>
                    <tr>
                        <th style="width:50px">#</th>
                        <th>Nama</th>
                        <th>Deskripsi</th>
                        <th style="width:90px">Dokter</th>
                        <th style="width:100px">Status</th>
                        <th style="width:200px">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($polyclinics as $i => $p): ?>
                    <?php $jumlahDokter = (int) ($p['doctor_count'] ?? 0); ?>
                    <tr>
                        <td><?= $i + 1 ?></td>
                        <td><?= e((string) $p['name']) ?></td>
                        <td><?= e((string) ($p['description'] ?: '-')) ?></td>
                        <td>
                            <?php if ($jumlahDokter > 0): ?>
                                <span class="badge badge-terdaftar"><?= $jumlahDokter ?> dokter</span>
                            <?php else: ?>
                                <span style="color:var(--muted)">0</span>
                            <?php endif; ?>
                        </td>
                        <td>
                            <?php if ((int) $p['is_active'] === 1): ?>
                                <span class="badge badge-selesai">Aktif</span>
                            <?php else: ?>
                                <span class="badge badge-batal">Nonaktif</span>
                            <?php endif; ?>
                        </td>
                        <td style="white-space:nowrap">
                            <a class="btn btn-outline btn-sm" href="<?= e(url('/admin/polyclinics/' . (int) $p['id'] . '/edit')) ?>">Edit</a>
                            <?php if ($jumlahDokter > 0): ?>
                                <button type="button" class="btn btn-danger btn-sm" disabled
                                        title="Tidak dapat dihapus karena masih digunakan oleh <?= e((string) $jumlahDokter) ?> dokter. Nonaktifkan melalui menu Edit.">Hapus</button>
                            <?php else: ?>
                                <form action="<?= e(url('/admin/polyclinics/' . (int) $p['id'] . '/delete')) ?>"
                                      method="post" style="display:inline"
                                      onsubmit="return confirm('Hapus poliklinik ini?')">
                                    <?= csrf_field() ?>
                                    <button type="submit" class="btn btn-danger btn-sm">Hapus</button>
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
