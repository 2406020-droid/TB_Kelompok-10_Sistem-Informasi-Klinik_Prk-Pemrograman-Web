<div class="form-card">
    <h1>Daftar Akun Pasien</h1>
    <p class="subtitle">Buat akun untuk mendaftar janji temu dokter.</p>

    <form action="<?= e(url('/register')) ?>" method="post">
        <?= csrf_field() ?>

        <div class="form-group">
            <label for="name">Nama Lengkap</label>
            <input type="text" id="name" name="name"
                   value="<?= e((string) old('name', '')) ?>"
                   placeholder="Nama lengkap" required autofocus>
        </div>

        <div class="form-group">
            <label for="email">Email</label>
            <input type="email" id="email" name="email"
                   value="<?= e((string) old('email', '')) ?>"
                   placeholder="contoh@email.com" required>
        </div>

        <div class="form-group">
            <label for="phone">No. HP</label>
            <input type="tel" id="phone" name="phone"
                   value="<?= e((string) old('phone', '')) ?>"
                   placeholder="08xxxxxxxxxx">
        </div>

        <div class="form-group">
            <label for="password">Password (min. 8 karakter)</label>
            <input type="password" id="password" name="password"
                   placeholder="Buat password" required>
        </div>

        <div class="form-group">
            <label for="password_confirmation">Konfirmasi Password</label>
            <input type="password" id="password_confirmation" name="password_confirmation"
                   placeholder="Ulangi password" required>
        </div>

        <button type="submit" class="btn btn-block">Daftar</button>
    </form>

    <p class="form-footer">Sudah punya akun? <a href="<?= e(url('/login')) ?>">Masuk</a></p>
</div>
