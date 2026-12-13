# Dokumen Setup — Sistem Informasi Klinik & Pendaftaran Janji Temu Dokter

Dokumen ini menjelaskan cara menyiapkan database dan folder proyek sebelum
pengembangan backend dilanjutkan. Dibuat untuk tim penyelenggara Tugas Besar
Praktikum Pemrograman Web (Kelompok 10).

---

## 1. Prasyarat

| Komponen | Versi minimum | Keterangan |
|---|---|---|
| Laragon | 6.x / 7.x | Berisi Apache, MySQL, dan PHP |
| PHP | 8.0 | Dibutuhkan `password_hash`, `PDO`, `PDO_MySQL` |
| MySQL / MariaDB | 8.0 / 10.4 | Sudah terpasang bersama Laragon |
| Visual Studio Code | - | Editor yang digunakan |

Cek versi PHP melalui Laragon → **Terminal** → ketik `php -v`.

---

## 2. Struktur Folder Proyek (tahap awal)

```
TB_Kelompok 10_Sistem Informasi Klinik/
├── README.md                     ← tidak diubah
├── .gitignore
├── docs/
│   └── setup.md                  ← dokumen ini
├── public/                       ← document root (diarahkan ke sini)
│   └── assets/{css,js,img,uploads}/
├── app/                          ← backend (belum diisi pada tahap ini)
│   ├── Config/ Core/ Helpers/ Middleware/
│   ├── Controllers/ Models/ Services/
├── views/                        ← halaman PHP (server-rendered)
│   ├── layouts/ partials/ auth/
│   ├── patient/ appointments/
│   └── admin/ appointments/ doctors/ polyclinics/ schedules/
├── database/
│   ├── schema.sql                ← DDL 5 tabel
│   └── seed.sql                  ← data awal (admin + contoh)
└── storage/
    └── logs/
```

**PENTING:** Document root harus mengarah ke folder `public/`, **bukan** ke root
proyek. Ini agar file `database/schema.sql`, `app/`, dan `views/` tidak bisa
diakses lewat browser.

---

## 3. Langkah Setup

### Langkah 1 — Letakkan proyek di Laragon

Salin (atau pindahkan) folder proyek ke dalam:

```
C:\laragon\www\TB_Kelompok 10_Sistem Informasi Klinik
```

atau buat **Virtual Host** baru (Laragon → Menu → Virtual Host → Create virtual
host) dengan:

- **Document Root:** `C:\laragon\www\TB_Kelompok 10_Sistem Informasi Klinik\public`
- **Domain:** mis. `klinik.test`

### Langkah 2 — Buat database & impor schema

**Via phpMyAdmin (disarankan untuk tahap awal):**

1. Jalankan Laragon → klik **phpMyAdmin**.
2. **New** → database name: `klinik_db` → collation: `utf8mb4_unicode_ci`.
3. Pilih database `klinik_db` → tab **Import** → pilih `database/schema.sql`
   → klik **Go**.
4. Ulangi langkah 3 untuk `database/seed.sql`.

**Via Terminal:**

```
mysql -u root -p < database\schema.sql
mysql -u root -p < database\seed.sql
```

Catatan Laragon: default user MySQL adalah `root` dengan **password kosong**.

Hasil yang diharapkan:

```
klinik_db
 ├── users
 ├── polyclinics
 ├── doctors
 ├── doctor_schedules
 └── appointments
```

### Langkah 3 — Konfigurasi koneksi database

Berkas konfigurasi akan dibuat pada tahap implementasi berikutnya di
`app/Config/database.php`. Nilai default Laragon:

| Konfigurasi | Nilai |
|---|---|
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_NAME` | `klinik_db` |
| `DB_USER` | `root` |
| `DB_PASS` | *(kosong)* |
| `DB_CHARSET` | `utf8mb4` |

**Jangan pernah** mencantumkan password database asli di versi proyek yang
dibagikan. Gunakan `.gitignore` (sudah tersedia) untuk file lokal.

---

## 4. Akun Admin Awal (hasil `database/seed.sql`)

| Field | Nilai |
|---|---|
| Email | `admin@klinik.local` |
| Password | **Tidak dituliskan** — harus diatur lewat `scripts/set-admin-password.php` |
| Role | `admin` |
| Password tersimpan di DB | `$2y$10$2/9gjkedhYLlm9RAbGOKJOyrdq.3UpWAR.SIeC4rdY13cuF8Afb5e` |

Kolom `users.password_hash` hanya menyimpan **hash** hasil `password_hash()`
(bcrypt). Tidak ada password teks asli yang tersimpan di database, dan tidak
ada password yang ditulis di skrip atau dokumentasi.

### Mengatur / mengganti password admin (aman)

**Opsi A — skrip CLI (disarankan):**

```
cd C:\laragon\www\TB_Kelompok 10_Sistem Informasi Klinik

:: Jalankan skrip, lalu ketik password baru saat diminta (2x)
C:\laragon\bin\php\php-8.1.10-Win32-vs16-x64\php.exe scripts/set-admin-password.php admin@klinik.local
```

Atau lewat environment variable (untuk CI/otomatisasi, tidak masuk shell history):

```
set KLINIK_ADMIN_PASSWORD=PasswordBaruKuat2026!
C:\laragon\bin\php\php-8.1.10-Win32-vs16-x64\php.exe scripts/set-admin-password.php admin@klinik.local
```

**Opsi B — melalui aplikasi (setelah fitur ganti password dibuat):**
1. Login sebagai admin.
2. Buka menu **Ganti Password**.
3. Masukkan password lama → password baru (min. 12 karakter, campuran huruf
   besar/kecil + angka + simbol) → simpan.

**Opsi C — buat hash terpisah lalu update DB (hanya developer):**

```
C:\laragon\bin\php\php-8.1.10-Win32-vs16-x64\php.exe -r "echo password_hash('PasswordBaruKuat2026!', PASSWORD_DEFAULT), PHP_EOL;"
```

Lalu update lewat phpMyAdmin:

```sql
USE klinik_db;
UPDATE users
SET password_hash = '<HASIL_HASH_BARU>', updated_at = NOW()
WHERE email = 'admin@klinik.local';
```

**Rekomendasi:** ganti password admin segera setelah instalasi.

---

## 5. Aturan Database yang Perlu Diketahui Pengembang

### 5.1 Status kunjungan (`appointments.status`)

| Nilai | Tampilan | Menempati kuota? | Nomor antrean aktif? |
|---|---|---|---|
| `terdaftar` | Terdaftar | **Ya** | **Ya** |
| `selesai` | Selesai Diperiksa | **Ya** | Tidak (sudah selesai) |
| `batal` | Batal | Tidak | Tidak |

Admin hanya mengelola **Terdaftar**, **Selesai Diperiksa**, dan **Batal**.
**Perhitungan kuota jadwal:** jumlah janji dengan status `terdaftar` **atau**
`selesai` pada `schedule_id + appointment_date`. Status `batal` **tidak**
dihitung sehingga kuota otomatis kembali tersedia saat pasien membatalkan janji.

### 5.2 Nomor antrean

- Unik per `doctor_id + appointment_date` lewat constraint
  `uq_appointments_doctor_date_queue`.
- Dihitung dengan `MAX(queue_number) + 1` untuk pasangan dokter + tanggal, di
  dalam **satu transaksi** database bersamaan dengan pengecekan kuota.
- Baris jadwal (`doctor_schedules`) dikunci dengan `SELECT ... FOR UPDATE`
  sebelum hitung kuota dan generate nomor, sehingga pendaftaran bersamaan
  tidak bisa mendapat nomor yang sama.
- Nomor baru **tidak pernah** memakai nomor yang sudah dipakai pada tanggal
  yang sama, meski janji sebelumnya dibatalkan (perhitungan MAX mencakup
  semua status, termasuk `batal`).
- Nomor dihitung ulang otomatis mulai dari 1 pada tanggal berikutnya (karena
  tanggal berbeda = pasangan `doctor_id + appointment_date` berbeda).

### 5.3 Hari praktik (`doctor_schedules.day_of_week`)

| Nilai | Hari |
|---|---|
| 1 | Senin |
| 2 | Selasa |
| 3 | Rabu |
| 4 | Kamis |
| 5 | Jumat |
| 6 | Sabtu |
| 7 | Minggu |

Sistem **wajib** memvalidasi bahwa `appointment_date` (dikonversi dengan
`date('N', strtotime($date))`) cocok dengan `day_of_week` jadwal yang dipilih
sebelum janji temu disimpan.

### 5.4 Kuota jadwal

- Tersimpan di `doctor_schedules.quota`.
- Dihitung per sesi jadwal per tanggal, bukan keseluruhan tanggal.
- Kuota terpakai = jumlah janji dengan status `terdaftar` **atau** `selesai`.
- Pembatalan janji (`batal`) langsung mengembalikan slot kuota karena status
  `batal` tidak dihitung.

---

## 6. Troubleshooting

| Masalah | Penyebab | Solusi |
|---|---|---|
| `#1049 Unknown database 'klinik_db'` | Database belum dibuat | Buat `klinik_db` lalu impor `schema.sql` |
| `#1045 Access denied for user 'root'` | Password MySQL salah | Gunakan password Laragon yang aktif (biasanya kosong) |
| `#1146 Table doesn't exist` | `schema.sql` belum dijalankan | Impor `database/schema.sql` |
| `#1062 Duplicate entry` saat seed | Data sudah pernah diinsert | Normal — seeder idempoten; abaikan pesan duplikat |
| Tabel `appointments` tidak bisa diisi | InnoDB/charset berbeda | Pastikan engine `InnoDB` dan charset `utf8mb4` |
| Halaman 403 / tidak bisa diakses | Document root salah | Arahkan ke folder `public/` |

---

## 7. Checklist Sebelum Lanjut ke Tahap Implementasi

- [ ] Project berada di `C:\laragon\www\...`
- [ ] Document root / vhost mengarah ke `public/`
- [ ] Database `klinik_db` dibuat dengan `utf8mb4_unicode_ci`
- [ ] `database/schema.sql` berhasil dijalankan
- [ ] `database/seed.sql` berhasil dijalankan
- [ ] Tabel `users`, `polyclinics`, `doctors`, `doctor_schedules`, `appointments` tersedia
- [ ] Akun admin bisa login (setelah fitur login dibuat)
- [ ] Password admin sudah diganti dari default
