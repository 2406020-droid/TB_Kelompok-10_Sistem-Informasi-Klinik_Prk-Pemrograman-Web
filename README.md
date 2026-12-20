# Sistem Informasi Klinik

Aplikasi web untuk pengelolaan data dan layanan klinik sederhana, mencakup pendataan poliklinik, dokter, jadwal praktik, serta pendaftaran janji temu pasien.

Proyek ini dikembangkan sebagai Tugas Besar Praktikum Pemrograman Web dan merupakan hasil migrasi dari aplikasi PHP native menjadi **Next.js 14 (App Router) + TypeScript + Prisma + MySQL**.

---

## Daftar Isi

- [Tujuan dan Ruang Lingkup](#tujuan-dan-ruang-lingkup)
- [Anggota Kelompok](#anggota-kelompok)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Fitur Utama](#fitur-utama)
- [Struktur Folder](#struktur-folder)
- [Ringkasan Progres Backend](#ringkasan-progres-backend)
- [Prasyarat](#prasyarat)
- [Cara Menjalankan](#cara-menjalankan)
- [Perintah npm](#perintah-npm)
- [Catatan tentang Folder `legacy/`](#catatan-tentang-folder-legacy)

---

## Tujuan dan Ruang Lingkup

Tujuan proyek adalah menyediakan satu aplikasi terpadu untuk kebutuhan administratif klinik dan kebutuhan pasien, dengan menerapkan kembali aturan bisnis dari aplikasi PHP sebelumnya agar perilakunya tetap konsisten.

Ruang lingkup yang dicakup saat ini:

- Autentikasi dan otorisasi dua peran, yaitu **admin** dan **pasien**.
- Pengelolaan data master oleh admin: poliklinik, dokter, dan jadwal praktik.
- Pendaftaran janji temu oleh pasien, termasuk perhitungan kuota dan nomor antrean.
- Pemantauan dan perubahan status janji temu oleh admin.
- Dashboard ringkasan data klinik untuk admin.

Di luar ruang lingkup saat ini: fitur pembayaran, rekam medis elektronik, notifikasi email, ekspor laporan, pagination, dan pencarian teks.

---

## Anggota Kelompok

| Nama | NIM |
| --- | --- |
| Siti Maulida Rahayu | 2406005 |
| Haikal Muhamad Sabqi | 2406020 |
| Ruby Nabiel | 2406012 |

---

## Teknologi yang Digunakan

| Kategori | Teknologi | Versi |
| --- | --- | --- |
| Framework | Next.js (App Router) | 14.2.35 |
| Bahasa | TypeScript | 5.5.2 |
| UI Library | React / React DOM | 18.3.1 |
| Styling | Tailwind CSS (+ PostCSS, Autoprefixer) | 3.4.17 |
| ORM | Prisma Client & Prisma CLI | 6.19.3 |
| Database | MySQL 8 | — |
| Session | iron-session | 9.1.1 |
| Validasi | Zod | 4.6.7 |
| Hashing Password | bcryptjs | 3.0.3 |

Catatan: `@prisma/engines` tercantum pada `dependencies` sebagai kebutuhan internal Prisma, bukan pustaka yang dipakai langsung oleh kode aplikasi.

---

## Fitur Utama

### Admin

- **Dashboard rekap** — jumlah poliklinik aktif, dokter aktif, pasien, total jadwal, total janji temu, kunjungan hari ini, dan ringkasan status janji temu.
- **Kelola poliklinik** — daftar, tambah, ubah, dan hapus. Penghapusan ditolak bila poliklinik masih memiliki dokter terkait.
- **Kelola dokter** — daftar, tambah, ubah, dan hapus, termasuk penautan dokter ke poliklinik.
- **Kelola jadwal praktik** — daftar, tambah, ubah, dan hapus jadwal per dokter per hari, dengan jam mulai, jam selesai, dan kuota.
- **Daftar janji temu seluruh pasien** — dapat difilter berdasarkan tanggal dan status.
- **Ubah status janji temu** — misalnya menandai selesai atau membatalkan. Perubahan divalidasi di server, termasuk pengecekan kuota saat janji yang dibatalkan diaktifkan kembali.

### Pasien

- **Registrasi dan login** akun pasien.
- **Ubah password** untuk akun yang sedang login.
- **Daftar janji temu** — menampilkan seluruh janji temu milik pasien yang login.
- **Buat janji temu** — memilih poliklinik, dokter, jadwal, dan tanggal. Sistem menghitung nomor antrean serta membuat kode booking secara otomatis, dan menolak pendaftaran bila kuota penuh atau pasien sudah memiliki janji aktif pada dokter dan tanggal yang sama.
- **Detail janji temu** — menampilkan informasi lengkap termasuk kode booking, nomor antrean, dan status.
- **Batalkan janji temu** — hanya tersedia untuk janji berstatus `terdaftar`.

### Keamanan

- Session disimpan pada cookie terenkripsi (`iron-session`) dengan masa berlaku 24 jam.
- Hak akses diperiksa ulang ke database pada setiap permintaan, sehingga akun yang dinonaktifkan langsung kehilangan akses.
- Perubahan password membuat session pada perangkat lain otomatis tidak berlaku.
- Seluruh input form divalidasi di server menggunakan Zod dengan pesan error berbahasa Indonesia.

---

## Struktur Folder

```
.
├── prisma/
│   └── schema.prisma          # Definisi 5 model dan pemetaan ke tabel MySQL
├── src/
│   ├── app/                   # Rute App Router
│   │   ├── admin/             # Dashboard, poliklinik, dokter, jadwal, janji temu
│   │   ├── patient/           # Daftar, buat, dan detail janji temu
│   │   ├── login/             # Halaman & Server Action login
│   │   ├── register/          # Halaman & Server Action registrasi
│   │   ├── password/          # Halaman & Server Action ubah password
│   │   └── logout/            # Route handler logout
│   ├── components/            # Komponen UI (admin, auth, patient, ui)
│   ├── lib/                   # Logika bersama: session, guard, validasi, helper
│   └── middleware.ts          # Pemeriksaan awal cookie untuk rute terproteksi
├── legacy/                    # Arsip aplikasi PHP sebelumnya (tidak dipakai runtime)
├── docs/                      # Dokumentasi tambahan
├── public/                    # Aset statis
├── SPEC.md                    # Spesifikasi kebutuhan dan status fitur
├── ARCHITECTURE.md            # Dokumentasi arsitektur teknis
└── package.json
```

Penjelasan singkat isi `src/lib/`:

| Modul | Peran |
| --- | --- |
| `prisma.ts` | Instance Prisma Client tunggal |
| `session.ts` | Konfigurasi dan helper session iron-session |
| `session-secret.ts` | Validasi `SESSION_SECRET` saat aplikasi dimuat |
| `session-fingerprint.ts` | Sidik jari password untuk membatalkan session lama |
| `guards.ts` | `requireUser`, `requireAdmin`, `requirePatient` |
| `validators.ts` | Skema Zod untuk seluruh form |
| `utils.ts` | Helper tanggal, waktu, dan label status |
| `appointments.ts` | Perhitungan kuota, nomor antrean, dan kode booking |
| `dashboard.ts` | Query agregat untuk dashboard admin |
| `csrf.ts` | Helper token CSRF |

---

## Ringkasan Progres Backend

Backend telah selesai dan diuji untuk modul berikut:

| Modul | Status |
| --- | --- |
| Fondasi proyek, skema Prisma, dan koneksi database | Selesai |
| Autentikasi (login, registrasi, logout, ubah password) | Selesai |
| Middleware dan guard peran (admin/pasien) | Selesai |
| CRUD poliklinik | Selesai |
| CRUD dokter | Selesai |
| CRUD jadwal praktik | Selesai |
| Pendaftaran janji temu pasien (kuota, antrean, kode booking) | Selesai |
| Daftar dan detail janji temu pasien | Selesai |
| Pembatalan janji temu oleh pasien | Selesai |
| Daftar janji temu seluruh pasien + filter (admin) | Selesai |
| Ubah status janji temu (admin) | Selesai |
| Dashboard rekap admin | Selesai |
| Pengerasan keamanan: guard ke database, validasi `SESSION_SECRET`, invalidasi session lintas perangkat, error boundary | Selesai |

Penyimpanan janji temu dijalankan dalam transaksi database dengan penguncian baris (`SELECT ... FOR UPDATE`), sehingga dua pendaftaran bersamaan tidak dapat memperoleh nomor antrean yang sama atau melewati batas kuota.

Yang **belum** dikerjakan: pagination, pencarian teks, notifikasi email, dan ekspor laporan.

Rincian lengkap tersedia di `SPEC.md` dan `ARCHITECTURE.md`.

---

## Prasyarat

- **Node.js** versi 18 atau lebih baru (disarankan Node.js 20 LTS) beserta npm.
- **MySQL 8** yang berjalan secara lokal. Laragon, XAMPP, atau instalasi MySQL mandiri dapat digunakan.
- **Git** (opsional, untuk melakukan clone repositori).

---

## Cara Menjalankan

### 1. Siapkan database

Buat database `klinik_db` dan tabel-tabelnya. Skrip SQL tersedia di folder `legacy/database/`:

- `schema.sql` — membuat database dan 5 tabel.
- `seed.sql` — mengisi data awal (akun, poliklinik, dokter, jadwal).

Jalankan keduanya melalui klien MySQL pilihan Anda, misalnya:

```bash
mysql -u root -p < legacy/database/schema.sql
mysql -u root -p < legacy/database/seed.sql
```

### 2. Siapkan berkas environment

Buat berkas `.env` di direktori utama proyek dan isi variabel berikut:

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | String koneksi MySQL, format `mysql://USER:PASSWORD@HOST:PORT/klinik_db` |
| `SESSION_SECRET` | Ya | Kunci enkripsi cookie session, **minimal 32 karakter**. Aplikasi gagal dimuat bila kosong atau kurang dari 32 karakter |
| `APP_BASE_URL` | Tidak | Alamat dasar aplikasi, dipakai saat pengalihan logout. Contoh: `http://localhost:3000` |
| `NEXT_PUBLIC_APP_NAME` | Tidak | Nama aplikasi untuk tampilan |
| `APP_TIMEZONE` | Tidak | Zona waktu acuan, misalnya `Asia/Jakarta` |
| `NODE_ENV` | Otomatis | Diisi oleh Next.js, tidak perlu ditulis manual |

Nilai rahasia tidak disertakan di repositori. Gunakan berkas `.env` atau `.env.local` milik Anda sendiri; keduanya sudah diabaikan oleh Git.

Membuat nilai `SESSION_SECRET` acak:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Pasang dependensi

```bash
npm install
```

### 4. Siapkan Prisma Client

```bash
npx prisma generate
```

Bila tabel belum ada dan Anda ingin Prisma membuatnya dari skema:

```bash
npx prisma db push
```

> **Perhatian:** `prisma db push` menyamakan struktur database dengan `prisma/schema.prisma`. Perintah ini **dapat mengubah bahkan menghapus** tabel atau kolom yang tidak sesuai, sehingga berisiko kehilangan data. Jangan jalankan pada database yang sudah berisi data penting tanpa pencadangan. Untuk proyek ini, cara yang disarankan tetap menjalankan `legacy/database/schema.sql`.

### 5. Jalankan aplikasi

```bash
npm run dev
```

Buka <http://localhost:3000>.

Untuk mencoba versi produksi:

```bash
npm run build
npm start
```

### Akun untuk mencoba

`seed.sql` membuat **satu akun admin** (`admin@klinik.local`) beserta contoh poliklinik, dokter, dan jadwal praktik. Kolom `password_hash` pada seed berisi hash bcrypt, bukan password asli, sehingga password admin perlu ditetapkan sendiri sebelum akun tersebut dapat dipakai login.

Untuk akun pasien, gunakan halaman **Registrasi** pada aplikasi — tidak ada akun pasien bawaan pada seed.

---

## Perintah npm

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan dengan hot reload |
| `npm run build` | Membuat build produksi |
| `npm start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan pemeriksaan ESLint |

Perintah Prisma yang umum dipakai:

| Perintah | Fungsi |
| --- | --- |
| `npx prisma validate` | Memeriksa validitas `schema.prisma` |
| `npx prisma generate` | Membuat ulang Prisma Client |
| `npx prisma db push` | Menyamakan struktur database dengan skema (dapat mengubah data) |
| `npx prisma studio` | Membuka antarmuka berbasis browser untuk melihat isi database |

---

## Catatan tentang Folder `legacy/`

Folder `legacy/` menyimpan arsip aplikasi PHP native yang menjadi acuan migrasi. Isinya mencakup kode aplikasi, tampilan, skrip database, dan berkas pendukung.

- Folder ini **tidak dipakai** saat aplikasi Next.js berjalan dan tidak termasuk bagian dari build.
- Kehadirannya berguna sebagai rujukan aturan bisnis dan pembanding perilaku. Beberapa komentar di kode TypeScript merujuk ke berkas di dalamnya.
- Folder ini dipertahankan apa adanya dan tidak boleh dihapus.
- Berkas `start-server.bat` di direktori utama juga merupakan bagian dari arsip PHP. Perintah tersebut **bukan** cara menjalankan aplikasi Next.js — gunakan `npm run dev` atau `npm start`.

---

## Lisensi dan Penggunaan

Proyek ini dibuat untuk keperluan akademik pada Praktikum Pemrograman Web dan tidak dimaksudkan untuk digunakan pada lingkungan klinik sesungguhnya tanpa penyesuaian lebih lanjut.
