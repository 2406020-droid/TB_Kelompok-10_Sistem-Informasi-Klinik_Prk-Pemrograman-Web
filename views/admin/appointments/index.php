<div class="card">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem">
        <h2 style="margin:0">Rekap Janji Temu</h2>
    </div>

    <form action="<?= e(url('/admin/appointments')) ?>" method="get" style="display:flex; gap:0.8rem; align-items:flex-end; flex-wrap:wrap; margin:1rem 0">
        <div class="form-group" style="margin:0; min-width:180px">
            <label for="date">Tanggal</label>
            <input type="date" id="date" name="date" value="<?= e((string) ($date ?? '')) ?>">
        </div>
        <div class="form-group" style="margin:0; min-width:180px">
            <label for="status">Status</label>
            <select id="status" name="status">
                <option value="">-- Semua Status --</option>
                <option value="terdaftar" <?= ($status ?? '') === 'terdaftar' ? 'selected' : '' ?>>Terdaftar</option>
                <option value="selesai" <?= ($status ?? '') === 'selesai' ? 'selected' : '' ?>>Selesai Diperiksa</option>
                <option value="batal" <?= ($status ?? '') === 'batal' ? 'selected' : '' ?>>Batal</option>
            </select>
        </div>
        <button type="submit" class="btn">Filter</button>
        <a class="btn btn-outline" href="<?= e(url('/admin/appointments')) ?>">Reset</a>
    </form>

    <?php if ($appointments === []): ?>
        <p style="color:var(--muted)">Tidak ada data janji temu.</p>
    <?php else: ?>
        <div style="overflow-x:auto">
            <table class="table">
                <thead>
                    <tr>
                        <th>Kode</th>
                        <th>Pasien</th>
                        <th>Poli / Dokter</th>
                        <th>Tanggal</th>
                        <th>Jam</th>
                        <th>Antrean</th>
                        <th>Status</th>
                        <th>Ubah Status</th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($appointments as $a): ?>
                    <tr>
                        <td><?= e((string) $a['booking_code']) ?></td>
                        <td><?= e((string) ($a['patient_name'] ?? '-')) ?></td>
                        <td>
                            <?= e((string) ($a['polyclinic_name'] ?? '')) ?><br>
                            <small style="color:var(--muted)"><?= e((string) ($a['doctor_name'] ?? '')) ?></small>
                        </td>
                        <td><?= e(formatDate((string) $a['appointment_date'])) ?></td>
                        <td><?= e(substr((string) ($a['start_time'] ?? ''), 0, 5)) ?>-<?= e(substr((string) ($a['end_time'] ?? ''), 0, 5)) ?></td>
                        <td><strong>#<?= (int) $a['queue_number'] ?></strong></td>
                        <td><span class="badge <?= e(statusBadgeClass((string) $a['status'])) ?>"><?= e(statusLabel((string) $a['status'])) ?></span></td>
                        <td>
                            <form action="<?= e(url('/admin/appointments/' . (int) $a['id'] . '/status')) ?>" method="post" style="display:flex; gap:0.4rem; align-items:center">
                                <?= csrf_field() ?>
                                <select name="status" style="padding:0.3rem; font-size:0.82rem">
                                    <option value="terdaftar" <?= $a['status'] === 'terdaftar' ? 'selected' : '' ?>>Terdaftar</option>
                                    <option value="selesai" <?= $a['status'] === 'selesai' ? 'selected' : '' ?>>Selesai Diperiksa</option>
                                    <option value="batal" <?= $a['status'] === 'batal' ? 'selected' : '' ?>>Batal</option>
                                </select>
                                <button type="submit" class="btn btn-sm">Simpan</button>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</div>
