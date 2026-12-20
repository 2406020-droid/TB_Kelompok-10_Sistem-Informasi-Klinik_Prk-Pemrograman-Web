<?php
$isEdit = ($mode ?? 'create') === 'edit';
$action = $isEdit ? url('/admin/polyclinics/' . (int) $polyclinic['id']) : url('/admin/polyclinics');
$val = static function (string $key, $default = '') use ($polyclinic) {
    $old = old($key);
    if ($old !== null) return $old;
    return $polyclinic[$key] ?? $default;
};
?>
<div class="form-card" style="max-width:560px; margin-left:0">
    <h1><?= $isEdit ? 'Edit' : 'Tambah' ?> Poliklinik</h1>

    <form action="<?= e($action) ?>" method="post">
        <?= csrf_field() ?>

        <div class="form-group">
            <label for="name">Nama Poliklinik</label>
            <input type="text" id="name" name="name" maxlength="100"
                   value="<?= e((string) $val('name')) ?>" required>
        </div>

        <div class="form-group">
            <label for="description">Deskripsi</label>
            <textarea id="description" name="description" rows="3"><?= e((string) $val('description')) ?></textarea>
        </div>

        <div class="form-group">
            <label style="display:flex; align-items:center; gap:0.5rem; font-weight:400">
                <input type="checkbox" name="is_active" value="1" style="width:auto"
                    <?= ((int) $val('is_active', 1) === 1) ? 'checked' : '' ?>>
                Aktif
            </label>
        </div>

        <div style="display:flex; gap:0.6rem">
            <button type="submit" class="btn">Simpan</button>
            <a class="btn btn-outline" href="<?= e(url('/admin/polyclinics')) ?>">Batal</a>
        </div>
    </form>
</div>
