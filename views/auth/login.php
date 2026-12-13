<div class="form-card">
    <h1>Masuk</h1>
    <p class="subtitle">Masuk sebagai pasien atau admin klinik.</p>

    <form action="<?= e(url('/login')) ?>" method="post">
        <?= csrf_field() ?>

        <div class="form-group">
            <label for="email">Email</label>
            <input type="email" id="email" name="email"
                   value="<?= e((string) old('email', '')) ?>"
                   placeholder="contoh@email.com" required autofocus>
        </div>

        <div class="form-group">
            <label for="password">Password</label>
            <input type="password" id="password" name="password"
                   placeholder="Masukkan password" required>
        </div>

        <button type="submit" class="btn btn-block">Masuk</button>
    </form>

    <p class="form-footer">Belum punya akun? <a href="<?= e(url('/register')) ?>">Daftar sebagai pasien</a></p>
</div>
