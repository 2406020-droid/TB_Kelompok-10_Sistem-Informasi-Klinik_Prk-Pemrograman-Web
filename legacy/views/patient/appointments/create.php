<div class="form-card" style="max-width:560px">
    <h1>Daftar Janji Temu</h1>
    <p class="subtitle">Pilih jadwal praktik, lalu tentukan tanggal kunjungan.</p>

    <form action="<?= e(url('/patient/appointments')) ?>" method="post">
        <?= csrf_field() ?>

        <div class="form-group">
            <label for="schedule_id">Jadwal Praktek (Poli / Dokter / Hari / Jam)</label>
            <select name="schedule_id" id="schedule_id" required>
                <option value="">-- Pilih jadwal --</option>
                <?php foreach ($schedules as $s): ?>
                    <?php
                        $label = ($s['polyclinic_name'] ?? '') . ' - ' . ($s['doctor_name'] ?? '')
                            . ' | ' . dayName((int) ($s['day_of_week'] ?? 0))
                            . ' ' . substr((string) ($s['start_time'] ?? ''), 0, 5)
                            . '-' . substr((string) ($s['end_time'] ?? ''), 0, 5)
                            . ' (Kuota ' . (int) ($s['quota'] ?? 0) . ')';
                        $selected = (string) old('schedule_id', '') === (string) $s['id'] ? 'selected' : '';
                    ?>
                    <option value="<?= (int) $s['id'] ?>"
                            data-day="<?= (int) ($s['day_of_week'] ?? 0) ?>"
                            data-dayname="<?= e(dayName((int) ($s['day_of_week'] ?? 0))) ?>"
                            <?= $selected ?>>
                        <?= e($label) ?>
                    </option>
                <?php endforeach; ?>
            </select>
            <small id="scheduleHint" style="color:var(--muted); display:block; margin-top:0.25rem"></small>
        </div>

        <div class="form-group">
            <label for="appointment_date">Tanggal Kunjungan</label>
            <input type="date" id="appointment_date" name="appointment_date"
                   min="<?= e(date('Y-m-d')) ?>"
                   value="<?= e((string) old('appointment_date', '')) ?>" required>
            <small style="color:var(--muted); display:block; margin-top:0.25rem">
                Tanggal harus sesuai hari praktik jadwal yang dipilih.
            </small>
        </div>

        <div class="form-group">
            <label for="complaint">Keluhan (opsional)</label>
            <textarea id="complaint" name="complaint" rows="3"
                      placeholder="Contoh: demam, sakit gigi, kontrol"><?= e((string) old('complaint', '')) ?></textarea>
        </div>

        <button type="submit" class="btn btn-block">Daftar & Ambil Nomor Antrean</button>
    </form>

    <p class="form-footer"><a href="<?= e(url('/patient/appointments')) ?>">Kembali ke daftar janji</a></p>
</div>

<script>
(function () {
    var select = document.getElementById('schedule_id');
    var hint = document.getElementById('scheduleHint');
    function update() {
        var opt = select.options[select.selectedIndex];
        if (!opt || !opt.value) { hint.textContent = ''; return; }
        hint.textContent = 'Jadwal ini berlaku setiap hari ' + (opt.getAttribute('data-dayname') || '-') + '. Pilih tanggal yang jatuh pada hari tersebut.';
    }
    select.addEventListener('change', update);
    update();
})();
</script>
