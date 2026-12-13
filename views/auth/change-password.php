<div class="form-card">
    <h1>Ganti Password</h1>
    <p class="subtitle">Masukkan password lama, lalu buat password baru minimal 8 karakter.</p>

    <form action="<?= e(url('/password')) ?>" method="post">
        <?= csrf_field() ?>

        <div class="form-group">
            <label for="current_password">Password Lama</label>
            <input type="password" id="current_password" name="current_password"
                   placeholder="Masukkan password lama" required autofocus
                   autocomplete="current-password">
        </div>

        <div class="form-group">
            <label for="new_password">Password Baru (min. 8 karakter)</label>
            <input type="password" id="new_password" name="new_password"
                   placeholder="Buat password baru" required
                   autocomplete="new-password">
        </div>

        <div class="form-group">
            <label for="new_password_confirmation">Konfirmasi Password Baru</label>
            <input type="password" id="new_password_confirmation" name="new_password_confirmation"
                   placeholder="Ulangi password baru" required
                   autocomplete="new-password">
        </div>

        <button type="submit" class="btn btn-block">Simpan Password Baru</button>
    </form>

    <p class="form-footer">
        <a href="<?= e(isAdmin() ? url('/admin/dashboard') : url('/patient/appointments')) ?>">Kembali</a>
    </p>
</div>
