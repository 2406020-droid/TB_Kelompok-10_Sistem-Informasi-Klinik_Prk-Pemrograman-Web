# AGENTS.md — Panduan Agent Sistem Informasi Klinik

## 1. Identitas Proyek

- **Nama:** Sistem Informasi Klinik (TB Kelompok 10)
- **Tujuan:** Migrasi dari PHP Native ke Next.js 14 App Router + TypeScript + Prisma 6.19.3 + MySQL (Laragon).
- **Database:** `klinik_db` di MySQL Laragon, 5 tabel (users, polyclinics, doctors, doctor_schedules, appointments).
- **Aktor:** Admin dan Pasien.
- **Status saat ini:** Fondasi selesai, Auth lengkap, CRUD Poliklinik, CRUD Dokter, dan CRUD Jadwal Praktik selesai dan teruji. Pendaftaran Janji Temu Pasien selesai dan teruji: form, validasi server-side, helper kuota/antrean/booking code, dan penyimpanan transaksional dengan lock `FOR UPDATE` (21/21 skenario HTTP PASS). Halaman daftar janji temu pasien selesai dan teruji (14/14 skenario HTTP PASS), begitu pula halaman detailnya (14/14 skenario HTTP PASS). Badge status kini memakai komponen bersama `src/components/patient/AppointmentStatusBadge.tsx` yang dipakai kedua halaman (9/9 skenario HTTP PASS), dan daftar sudah memiliki tautan `Detail` per baris menuju halaman detail milik baris itu (10/10 skenario HTTP PASS). Server Action pembatalan janji temu (`appointmentCancelAction`, satu UPDATE atomik dengan `NOW()`) selesai dan teruji (16/16 skenario HTTP PASS), dan tombol pembatalannya sudah terpasang di halaman detail melalui `src/components/patient/CancelAppointmentButton.tsx` (18/18 skenario HTTP PASS untuk UI), tampil hanya saat status `terdaftar` dengan konfirmasi, pending state, dan banner sukses/gagal. Halaman daftar janji temu admin (`src/app/admin/appointments/page.tsx`) selesai dan teruji: seluruh janji lintas pasien, filter tanggal+status dengan validasi berlapis, urutan `appointmentDate DESC, queueNumber ASC`, badge bersama, empty state (19/19 skenario HTTP PASS). Ubah status janji temu oleh admin (Tahap 7C) selesai dan teruji: Server Action `appointmentStatusAction` (`src/app/admin/appointments/actions.ts`) dengan `requireAdmin()` di dalam action, validasi ID+status, transaksi ber-lock `FOR UPDATE` berurutan (appointments → doctor_schedules), cek kuota reaktivasi di dalam transaksi dengan pengecualian baris sendiri (`id <> ?`), `cancel_reason`/`cancelled_at` via `NOW()`, no-op sukses tanpa UPDATE, dan `revalidatePath`; UI form per baris `src/components/admin/StatusSelect.tsx` (28/28 skenario HTTP PASS ×3). Dashboard rekap admin (Tahap 7E) selesai dan teruji: `src/lib/dashboard.ts` + `src/app/admin/dashboard/page.tsx` menampilkan empat statistik legacy (poli aktif, dokter aktif, pasien role patient tanpa filter aktif, kunjungan hari ini non-batal), rekap jumlah jadwal/janji, dan ringkasan status; tanggal "hari ini" memakai `Asia/Jakarta` eksplisit dan perbandingan literal `'YYYY-MM-DD'` (bukan `CURDATE()`), halaman tetap dinamis (25/25 skenario HTTP PASS ×3). Audit backend menyeluruh (Tahap 8A) selesai: temuan Kritis-1 (Server Action poliklinik tanpa `requireAdmin()` + tanpa penanganan error Prisma saat hapus) diperbaiki di Tahap 8B (19/19 skenario HTTP PASS ×3), temuan Tinggi-1 (`requireUser()` tidak memeriksa status akun ke database) diperbaiki di Tahap 8C: guard kini memverifikasi `users.is_active` dan role terbaru dari database di setiap pemeriksaan, fail-closed bila DB bermasalah, tanpa cache lintas request (32/32 skenario HTTP PASS ×3), dan temuan Sedang-1 (`SESSION_SECRET` dibaca tanpa validasi) diperbaiki di Tahap 8D: modul `src/lib/session-secret.ts` memvalidasi keberadaan, isi, dan panjang minimum (32 karakter) secret saat modul dimuat, tanpa fallback dan tanpa mencetak nilainya (8/8 skenario validasi + 9/9 regresi HTTP PASS ×3). Temuan Sedang lain dari 8A (`error.tsx`/`global-error.tsx`) selesai di Tahap 8E: `src/app/error.tsx` (level segmen, navbar tetap tampil) dan `src/app/global-error.tsx` (level root, `<html>`/`<body>` sendiri + inline style), keduanya `'use client'`, pesan umum Bahasa Indonesia, tombol "Coba Lagi" memanggil `reset()`, hanya `error.digest` yang ditampilkan sebagai "Kode laporan" (tanpa stack trace/detail internal), error tetap tercatat di `console.error` dan log server; tidak ada `try/catch` baru sehingga `redirect()`/`notFound()` tidak tertangkap (7/7 PASS ×3 di `next start` via Chrome CDP, 6/6 PASS untuk `global-error`, 9/9 regresi halaman per peran PASS ×3). Temuan Sedang terakhir (invalidasi session perangkat lain saat ganti password) selesai di Tahap 8F: `src/lib/session-fingerprint.ts` menyimpan sidik jari HMAC-SHA256 dari `users.password_hash` di dalam session dan guard membandingkannya pada setiap pemeriksaan, sehingga session perangkat lain otomatis gugur setelah password diganti sementara perangkat yang mengganti tetap login; tanpa perubahan schema dan tanpa tabel session baru (17/17 skenario multi-perangkat PASS ×3 + 13/13 regresi PASS ×3). Belum dikerjakan: penyempurnaan non-fungsional (pagination/pencarian).

## 2. Tujuan Dokumentasi

Memberikan aturan konsisten bagi AI Agent agar pengembangan berjalan terstruktur, tidak mengulangi fitur yang sudah selesai, mempertahankan aturan bisnis dari kode PHP lama, dan menjaga keamanan/validasi sesuai standar proyek.

## 3. Stack Teknologi

- **Framework:** Next.js 14.2.35, App Router, TypeScript.
- **ORM:** Prisma 6.19.3 (generator client-js).
- **Database:** MySQL 8 via Laragon (`klinik_db`), koneksi `mysql://root:@127.0.0.1:3306/klinik_db?schema=public`.
- **Session:** iron-session (cookie `klinik_session`, TTL 24 jam, password dari env).
- **Validasi:** Zod v4 (`err.issues`, helper `firstError`).
- **Hashing:** bcryptjs (kompatibel hash `$2y$`, cost 12).
- **Styling:** Tailwind CSS 3.4.17, warna primary `#0e7490`.
- **CSRF:** Double-submit pattern via `src/lib/csrf.ts`, cek Origin di Server Action.
- **Middleware:** `src/middleware.ts` — cek keberadaan cookie `klinik_session` untuk prefix `/patient`, `/admin`, `/password`.

## 4. Aturan Kerja AI Agent

### 4.1 Baca Kode sebelum Mengubah

- Selalu baca file terkait (actions.ts, validators.ts, schema.prisma, guards.ts) sebelum mengimplementasi fitur baru atau merubah route.
- Periksa status fitur di SPEC.md dan ARCHITECTURE.md.
- Jika fitur sudah "Selesai dan teruji", jangan mengubah logikanya kecuali ada bug teknis yang diverifikasi.

### 4.2 Bedakan Status Fitur

Gunakan kategori berikut secara konsisten di seluruh dokumentasi:

- **Selesai dan teruji:** Semua pengujian (prisma validate/generate/db push, npx tsc --noEmit, npm run build, HTTP test login/register/guard/poliklinik) berhasil. Contoh: auth (login/register/logout/password), CRUD poliklinik, halaman dasar.
- **Sedang dikerjakan:** Fitur sedang dikembangkan dalam sesi ini, belum dilaporkan selesai.
- **Belum dikerjakan:** Fitur belum disentuh dalam proyek saat ini.
- **Perlu diverifikasi:** Informasi yang belum pasti (misalnya konfigurasi produksi, koneksi DB di environment tertentu, atau perilakun di browser yang memerlukan uji manual).

### 4.3 Jangan Ulang Fitur yang Sudah Selesai

AI Agent **harus tidak** mengulangi implementasi fitur yang sudah "Selesai dan teruji" tanpa alasan teknis. Jika butuh fitur baru, buat endpoint/tabel baru atau ekstensi, bukan mengubah yang ada.

### 4.4 Pengelolaan Database

- **Jangan** pernah menjalankan perintah `prisma migrate reset`, `prisma db push --reset`, atau perintah lain yang mereset/hapus data database tanpa persetujuan eksplisit dari user.
- Jangan mengubah `DATABASE_URL` di `.env` atau `.env.local`.
- Jika perlu menambah data uji, gunakan seed script atau tambah data secara manual via MySQL client — **jangan tulis kredensial/password di dokumentasi atau repo**.
- Prisma schema sudah memetakan 5 tabel dengan `@map` snake_case dan `@default(now())` pada `updatedAt`. Gunakan `prisma validate`, `prisma generate`, `prisma db push` untuk verifikasi setelah perubahan skema.

### 4.5 Standar Kode

- Gunakan TypeScript penuh; `npx tsc --noEmit` harus tetap lolos.
- Gunakan Zod v4 untuk validasi input; helper `firstError(err)` untuk ambil pesan error pertama.
- Gunakan `bcryptjs` untuk hash password; kompatibel dengan hash `$2y$` yang sudah ada di DB.
- Gunakan `iron-session` untuk session; cookie bernama `klinik_session`, TTL 24 jam.
- Server Action berikut `use server`, impor dari `@/lib/prisma`, `@/lib/session`, `@/lib/validators`.
- Route handler `/logout` harus support GET dan POST (redirect 303).
- CSRF: gunakan helper `src/lib/csrf.ts` (double-submit token di session); Server Action Next.js juga memeriksa Origin.

### 4.6 Keamanan Auth & Otorisasi

- Session berbasis cookie terenkripsi via iron-session; **jangan** simpan password di session.
- Role diambil dari `session.role` (`'admin'` atau `'patient'`).
- Penjaga role nyata di `src/lib/guards.ts`: `requireUser()`, `requireAdmin()`, `requirePatient()`.
- Middleware `src/middleware.ts` hanya cek keberadaan cookie `klinik_session` untuk prefix `/patient`, `/admin`, `/password` — proteksi lengkap di server component/page.
- Login admin mengarahkan ke `/admin/dashboard`; login pasien ke `/patient/appointments`.
- Tanpa cookie session → redirect `/login` (status 307).

### 4.7 Validasi Input

- Semua form gunakan Zod schema di `src/lib/validators.ts`.
- Gunakan `firstError(err)` untuk ambil pesan pertama dari ZodError (Zod v4 pakai `issues`).
- Schema login: email + password wajib, format email.
- Schema registrasi: name, email, phone opsional, password minimal 8 karakter, password_confirmation wajib.
- Schema perubahan password: current_password, new_password, new_password_confirmation.
- Validasi poliklinik: nama wajib, maksimal 100 karakter, unik (cek DB), blokir hapus jika ada dokter.
- Semua pesan error dalam Bahasa Indonesia.

### 4.8 Pengujian Wajib setelah Perubahan

Setiap perubahan kode harus memastikan:

1. `npx prisma validate` lolos.
2. `npx prisma generate` lolos.
3. `npx tsc --noEmit` lolos.
4. `npm run build` lolos.
5. Jika ada fitur baru: uji HTTP — login/register 200, session cookie dibuat, guard berfungsi (tanpa cookie → /login), halaman baru bisa diakses sesuai role.
6. Untuk menguji Server Action via HTTP: ambil `name="$ACTION_1:0"` dan `$ACTION_KEY` dari HTML, lalu POST multipart ke URL halaman dengan header `Origin` yang sesuai.

### 4.9 Pelaporan Progres

Setiap kali melakukan perubahan, laporkan dengan format ringkas:

- File yang diubah/dibuat.
- Fitur yang terkena dampak.
- Status fitur setelah perubahan (sesuai kategori di atas).
- Info perlu diverifikasi (jika ada).

### 4.10 Rujuk Lainnya

- **SPEC.md:** Referensi spesifikasi kebutuhan fitur, aturan bisnis, daftar fitur dengan status.
- **ARCHITECTURE.md:** Referensi arsitektur teknis, struktur folder, alur data, cara menjalankan dan menguji.

## 5. Cara menggunakan SPEC.md dan ARCHITECTURE.md

- Buka **SPEC.md** saat ingin menambah fitur baru atau memverifikasi apakah fitur sudah memenuhi kebutuhan bisnis.
- Buka **ARCHITECTURE.md** saat ingin memahami struktur folder, alur request (frontend → backend → DB), cara menjalankan proyek, atau hubungan `legacy/` dengan Next.js.
- Konsistenkan: ketiga dokumen tidak boleh menduplikasi isi berlebihan, tetapi harus saling konsisten (misalnya status fitur di SPEC.md harus sesuai dengan penjelasan di AGENTS.md).
