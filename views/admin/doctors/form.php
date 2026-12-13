<?php
$isEdit = ($mode ?? 'create') === 'edit';
$action = $isEdit ? url('/admin/doctors/' . (int) $doctor['id']) : url('/admin/doctors');
$val = static function (string $key, $default = '') use ($doctor) {
    $old = old($key);
    if ($old !== null) return $old;
    return $doctor[$key] ?? $default;
};
?>
<div class="form-card" style="max-width:620px; margin-left:0">
    <h1><?= $isEdit ? 'Edit' : 'Tambah' ?> Dokter</h1>

    <form action="<?= e($action) ?>" method="post">
        <?= csrf_field() ?>

        <div class="form-group">
            <label for="polyclinic_id">Poliklinik</label>
            <select id="polyclinic_id" name="polyclinic_id" required>
                <option value="">-- Pilih poliklinik --</option>
                <?php foreach ($polyclinics as $p): ?>
                    <option value="<?= (int) $p['id'] ?>" <?= (string) $val('polyclinic_id') === (string) $p['id'] ? 'selected' : '' ?>>
                        <?= e((string) $p['name']) ?>
                    </option>
                <?php endforeach; ?>
            </select>
        </div>

        <div class="form-group">
            <label for="name">Nama Dokter</label>
            <input type="text" id="name" name="name" value="<?= e((string) $val('name')) ?>" required>
        </div>

        <div class="form-group">
            <label for="specialization">Spesialisasi</label>
            <input type="text" id="specialization" name="specialization" value="<?= e((string) $val('specialization')) ?>">
        </div>

        <div class="form-group">
            <label for="str_number">Nomor STR</label>
            <input type="text" id="str_number" name="str_number" value="<?= e((string) $val('str_number')) ?>">
        </div>

        <div class="form-group">
            <label for="phone">No. HP</label>
            <input type="text" id="phone" name="phone" value="<?= e((string) $val('phone')) ?>">
        </div>

        <div class="form-group">
            <label style="display:flex; align-items:center; gap:0.5rem; font-weight:400">
                <input type="checkbox" name="is_active" value="1" style="width:auto" <?= ((int) $val('is_active', 1) === 1) ? 'checked' : '' ?>>
                Aktif
            </label>
        </div>

        <div style="display:flex; gap:0.6rem">
            <button type="submit" class="btn">Simpan</button>
            <a class="btn btn-outline" href="<?= e(url('/admin/doctors')) ?>">Batal</a>
        </div>
    </form>
</div>
