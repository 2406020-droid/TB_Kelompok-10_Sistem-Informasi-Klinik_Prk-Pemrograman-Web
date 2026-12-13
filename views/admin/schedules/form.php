<?php
$isEdit = ($mode ?? 'create') === 'edit';
$action = $isEdit ? url('/admin/schedules/' . (int) $schedule['id']) : url('/admin/schedules');
$val = static function (string $key, $default = '') use ($schedule) {
    $old = old($key);
    if ($old !== null) return $old;
    return $schedule[$key] ?? $default;
};
?>
<div class="form-card" style="max-width:620px; margin-left:0">
    <h1><?= $isEdit ? 'Edit' : 'Tambah' ?> Jadwal Praktek</h1>

    <form action="<?= e($action) ?>" method="post">
        <?= csrf_field() ?>

        <div class="form-group">
            <label for="doctor_id">Dokter</label>
            <select id="doctor_id" name="doctor_id" required>
                <option value="">-- Pilih dokter --</option>
                <?php foreach ($doctors as $d): ?>
                    <option value="<?= (int) $d['id'] ?>" <?= (string) $val('doctor_id') === (string) $d['id'] ? 'selected' : '' ?>>
                        <?= e((string) $d['name'] . ' (' . $d['polyclinic_name'] . ')') ?>
                    </option>
                <?php endforeach; ?>
            </select>
        </div>

        <div class="form-group">
            <label for="day_of_week">Hari Praktek</label>
            <select id="day_of_week" name="day_of_week" required>
                <option value="">-- Pilih hari --</option>
                <?php for ($i = 1; $i <= 7; $i++): ?>
                    <option value="<?= $i ?>" <?= (string) $val('day_of_week') === (string) $i ? 'selected' : '' ?>>
                        <?= e(dayName($i)) ?>
                    </option>
                <?php endfor; ?>
            </select>
        </div>

        <div class="form-group">
            <label for="start_time">Jam Mulai</label>
            <input type="time" id="start_time" name="start_time" value="<?= e(substr((string) $val('start_time'), 0, 5)) ?>" required>
        </div>

        <div class="form-group">
            <label for="end_time">Jam Selesai</label>
            <input type="time" id="end_time" name="end_time" value="<?= e(substr((string) $val('end_time'), 0, 5)) ?>" required>
        </div>

        <div class="form-group">
            <label for="quota">Kuota Pasien per Sesi</label>
            <input type="number" id="quota" name="quota" min="1" max="500" value="<?= e((string) $val('quota', 20)) ?>" required>
        </div>

        <div class="form-group">
            <label style="display:flex; align-items:center; gap:0.5rem; font-weight:400">
                <input type="checkbox" name="is_active" value="1" style="width:auto" <?= ((int) $val('is_active', 1) === 1) ? 'checked' : '' ?>>
                Aktif
            </label>
        </div>

        <div style="display:flex; gap:0.6rem">
            <button type="submit" class="btn">Simpan</button>
            <a class="btn btn-outline" href="<?= e(url('/admin/schedules')) ?>">Batal</a>
        </div>
    </form>
</div>
