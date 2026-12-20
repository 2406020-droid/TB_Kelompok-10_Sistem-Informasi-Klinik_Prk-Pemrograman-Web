# SPEC.md — Spesifikasi Sistem Informasi Klinik

Dokumen ini menjelaskan kebutuhan fungsional, nonfungsional, aturan bisnis, dan status fitur berdasarkan kondisi aktual proyek.

## 1. Gambaran Umum

Sistem Informasi Klinik adalah aplikasi web untuk pendaftaran janji temu dokter secara online. Proyek ini merupakan migrasi dari PHP Native (PDO, server-rendered views) ke Next.js 14 App Router + TypeScript + Prisma 6.19.3, dengan database MySQL `klinik_db` (Laragon) yang tetap dipakai tanpa reset data.

## 2. Tujuan Sistem

- Menyediakan autentikasi terpisah untuk admin dan pasien.
- Memungkinkan admin mengelola data poliklinik, dokter, jadwal praktik, dan status janji temu.
- Memungkinkan pasien mendaftar janji temu, melihat riwayat, dan membatalkan janji yang masih aktif.
- Mempertahankan aturan bisnis yang sudah berjalan pada implementasi PHP lama (kuota, nomor antrean, validasi jadwal).

## 3. Aktor

### 3.1 Admin
- Mengelola data master: poliklinik, dokter, jadwal praktik.
- Melihat rekap/dashboard dan daftar janji temu.
- Mengubah status janji temu (terdaftar/selesai/batal).
- Login, logout, ganti password.

### 3.2 Pasien
- Registrasi akun.
- Login, logout, ganti password.
- Membuat janji temu dengan memilih poliklinik, dokter, dan jadwal.
- Melihat daftar/detail/riwayat janji temu.
- Membatalkan janji temu yang masih berstatus "terdaftar".

## 4. Kebutuhan Fungsional

### 4.1 Autentikasi (Selesai dan teruji)
- Login dengan email dan password.
- Registrasi pasien (name, email, phone opsional, password minimal 8 karakter, konfirmasi password).
- Logout (GET/POST) menghapus session.
- Ganti password untuk user login (cek password lama, hash password baru).
- Validasi input via Zod; pesan error Bahasa Indonesia.
- Cek user aktif (`isActive`).
- Email unik (ditangani aplikasi/DB).
- Password di-hash bcryptjs (cost 12), kompatibel dengan hash `$2y$` lama.
- Regenerasi session saat login/registrasi/ganti password (mitigasi session fixation).
- Redirect berdasarkan role: admin → `/admin/dashboard`, pasien → `/patient/appointments`.

### 4.2 Otorisasi (Selesai dan teruji)
- Middleware cek keberadaan cookie session untuk prefix `/patient`, `/admin`, `/password`.
- Guard server-side: `requireUser()`, `requireAdmin()`, `requirePatient()`, `getCurrentUser()`.
- **Verifikasi status akun (Tahap 8C):** setiap pemeriksaan guard membaca `users` (`is_active`, `role`) sehingga akun nonaktif/dihapus langsung kehilangan akses walau cookie lama masih ada; database error → fail-closed ke `/login`.
- Role efektif = irisan role session dan role DB: penurunan hak (admin→patient) berlaku seketika, kenaikan hak butuh login ulang.
- Tanpa session → redirect `/login`. Pasien yang akses area admin → redirect `/patient/appointments`. Admin yang akses area pasien (jika dijaga) → redirect `/admin/dashboard`.

### 4.3 CRUD Poliklinik Admin (Selesai dan teruji)
- Daftar poliklinik (`/admin/polyclinics`).
- Tambah poliklinik (`/admin/polyclinics/create`).
- Edit poliklinik (`/admin/polyclinics/{id}/edit`).
- Hapus poliklinik (POST `/admin/polyclinics/{id}/delete`).
- Validasi: nama wajib, unik (case-insensitive di aplikasi), deskripsi opsional.
- Penghapusan diblokir jika poliklinik masih memiliki dokter.
- **Otorisasi (Tahap 8B):** `polyclinicAction` dan `polyclinicDelete` memanggil
  `requireAdmin()` di awal fungsi, sehingga penolakan terjadi di level Server Action
  (pasien → `/patient/appointments`, anonim → `/login`), bukan hanya di halaman.
- **Penanganan error hapus (Tahap 8B):** ID divalidasi ketat (`trim` + digit + `> 0`),
  `P2003` → pesan "masih memiliki data terkait", `P2025` → "Poliklinik tidak ditemukan.",
  error lain dicatat ke log server dan pengguna hanya menerima pesan umum.

### 4.4 CRUD Dokter Admin (Selesai dan teruji)
- Route: GET `/admin/doctors`, GET `/admin/doctors/create`, GET `/admin/doctors/{id}/edit`, POST Server Action untuk simpan/hapus.
- Data: polyclinic_id, name, str_number (unik opsional), specialization, phone, photo (belum ada upload), is_active.
- Validasi Zod: nama wajib (maks 100), poliklinik wajib dan harus ada di DB, STR maks 50 dan unik, spesialisasi maks 100, phone maks 20.
- STR kosong disimpan sebagai NULL, sehingga banyak dokter tanpa STR tetap diperbolehkan (perilaku UNIQUE MySQL).
- Hapus ditolak bila dokter masih memiliki jadwal **atau** janji temu. Pemeriksaan dilakukan di aplikasi sebelum delete, karena FK `doctor_schedules.doctor_id` memakai ON DELETE CASCADE.
- Semua aksi (simpan/hapus) diproteksi `requireAdmin()` di level Server Action, bukan hanya di halaman.

### 4.5 CRUD Jadwal Praktik Dokter Admin (Selesai dan teruji)
- Route: GET `/admin/schedules`, GET `/admin/schedules/create`, GET `/admin/schedules/{id}/edit`, POST Server Action untuk simpan/hapus.
- Data: doctor_id, day_of_week (1=Senin..7=Minggu), start_time, end_time, quota, is_active.
- Validasi Zod: dokter wajib dan harus aktif (polikliniknya juga aktif), hari 1-7, format jam `HH:MM`, jam selesai > jam mulai, kuota 1-500.
- Unik: kombinasi (`doctor_id`, `day_of_week`, `start_time`, `end_time`) ditolak bila duplikat.
- **Anti-bentrok:** sesi dokter yang tumpang tindih pada hari yang sama ditolak (`start < sesiLain.end AND end > sesiLain.start`). Sesi berdampingan (10:00-11:00 setelah 09:00-10:00) tetap boleh.
- Hapus ditolak bila jadwal masih memiliki janji temu (diperiksa eksplisit di aplikasi, bukan mengandalkan `P2003`). Janji temu tidak pernah dihapus.
- Semua aksi diproteksi `requireAdmin()` di level Server Action, bukan hanya di halaman.

### 4.6 Dashboard Admin (Selesai dan teruji)
- Route: GET `/admin/dashboard` (`src/app/admin/dashboard/page.tsx`), read-only.
- Query statistik dipisah di `src/lib/dashboard.ts` (`fetchDashboardStats()`), tanpa transaksi
  dan tanpa `FOR UPDATE`, sehingga angka mudah dibandingkan dengan query SQL langsung.
- `requireAdmin()` dipertahankan; pasien → `/patient/appointments`, anonim → `/login`.
- Statistik yang ditampilkan:

| Kartu | Aturan hitung | Padanan legacy |
| --- | --- | --- |
| Poliklinik Aktif | `polyclinics` dengan `is_active = 1` | `DashboardController::index()` |
| Dokter Aktif | `doctors` dengan `is_active = 1`; status poliklinik **tidak** diperiksa | idem |
| Pasien Terdaftar | `users` dengan `role = 'patient'`, **tanpa** filter `is_active` (pasien nonaktif tetap dihitung) | idem |
| Kunjungan Hari Ini | `appointments` bertanggal hari ini (Asia/Jakarta) dengan `status <> 'batal'`; `terdaftar` dan `selesai` ikut, `batal` tidak | idem |
| Jadwal Praktik | `doctor_schedules` seluruh baris (rekap "jumlah ... jadwal" di §4.6) | tambahan SPEC |
| Total Janji Temu | `appointments` seluruh baris, semua status & tanggal (rekap "jumlah ... janji") | tambahan SPEC |
| Ringkasan Status | jumlah janji temu per status: Terdaftar, Selesai Diperiksa, Batal | tambahan SPEC |

- Data kosong tetap menampilkan `0`, bukan kosong atau tanda hubung.
- Navigasi ke pengelolaan poliklinik, dokter, jadwal praktik, dan janji temu dipertahankan
  (padanan "Menu Pengelolaan" pada `legacy/views/admin/dashboard.php`).
- Tidak ada grafik, aktivitas terbaru, atau ekspor PDF — di luar lingkup SPEC.
- **Zona waktu:** tanggal "hari ini" dihitung dengan `Intl.DateTimeFormat` dan `timeZone:
  'Asia/Jakarta'` eksplisit (`jakartaDateOnly()`), bukan getter lokal Node (`getFullYear()`
  dkk.), lalu dibandingkan sebagai literal `'YYYY-MM-DD'` lewat query parameterized — kolom
  `appointment_date` bertipe `@db.Date` tidak pernah dibandingkan dengan objek `Date`.
  Ini adalah **penyesuaian** dari legacy yang memakai `CURDATE()` MySQL; `CURDATE()`
  mengikuti zona sesi database (zona OS), sedangkan implementasi baru dipatok ke
  `Asia/Jakarta` agar tidak bergeser di mesin dengan zona waktu berbeda.
- Halaman tetap dinamis (cookie sesi dibaca `requireAdmin()`), sehingga angka tidak tersaji
  dari cache statis dan langsung berubah setelah data berubah.

### 4.7 Manajemen Janji Temu Admin (Selesai dan teruji)
- Route: GET `/admin/appointments` (`src/app/admin/appointments/page.tsx`).
- Ubah status: Server Action `appointmentStatusAction` di
  `src/app/admin/appointments/actions.ts` + form per baris `src/components/admin/StatusSelect.tsx`
  (menggantikan route legacy POST `/admin/appointments/{id}/status`).
- `requireAdmin()` dipanggil di halaman **dan** di dalam Server Action; pasien →
  `/patient/appointments`, anonim → `/login`.
- Menampilkan **seluruh** janji temu (semua pasien), bukan hanya milik satu akun.
- Relasi diambil lewat Prisma (`user`, `doctor`, `polyclinic`, `schedule`), setara JOIN legacy.
- Kolom: Kode, Pasien, Poli/Dokter, Tanggal, Jam, Antrean, Status, Ubah Status.
- Urutan: `appointmentDate DESC`, lalu `queueNumber ASC` — perhatikan `ASC` pada antrean,
  berbeda dari daftar pasien yang `DESC`.
- Badge memakai komponen bersama `AppointmentStatusBadge`.
- Filter:
  - `?date=YYYY-MM-DD`: pola harus cocok **dan** tanggal harus nyata di kalender
    (`isValidDateOnly`), karena `2026-02-31` lolos regex tetapi bukan tanggal sah.
  - `?status=terdaftar|selesai|batal`.
  - Filter tidak valid **tidak** membuat halaman error: pesan ditampilkan
    (`Format tanggal tidak valid.` / `Status tidak valid.`), filter diabaikan, dan
    daftar kembali ke semua data — mengikuti perilaku controller legacy.
  - Form filter memakai `method="get"`, bukan Server Action, karena hanya membaca.
- Empty state: `Tidak ada data janji temu.` (`colSpan={8}`).
- `isActive` dokter/poliklinik/jadwal **tidak** difilter agar riwayat tetap tampil.

**Aturan ubah status (port `AppointmentService::updateStatusByAdmin()`):**
- Status sah: `terdaftar`, `selesai`, `batal`. Semua transisi boleh, termasuk
  `selesai` → `terdaftar`.
- Status baru sama dengan status lama = **no-op sukses** (bukan error), tanpa UPDATE
  sehingga `updated_at` tidak tersentuh.
- `→ batal`: `cancel_reason = 'Dibatalkan oleh admin'`, `cancelled_at`/`updated_at` = `NOW()`.
- `batal → terdaftar/selesai` (reaktivasi): hitung kuota `terdaftar`+`selesai` pada
  jadwal+tanggal yang sama dengan baris yang diubah **dikecualikan** (`id <> ?`);
  bila penuh → `Kuota jadwal pada tanggal ini sudah penuh. Status tidak dapat diubah menjadi aktif.`
- Reaktivasi berhasil mengosongkan `cancel_reason` dan `cancelled_at`.
- `booking_code`, `queue_number`, pasien, dokter, jadwal, poli tidak pernah berubah;
  baris tidak pernah dihapus.
- ID divalidasi ketat (digit, `Number.isSafeInteger`, `> 0`) → `Janji temu tidak ditemukan.`;
  status divalidasi `appointmentStatusSchema`.
- Belum ada: detail admin, pagination, pencarian.

### 4.8 Pendaftaran Janji Temu Pasien (Selesai dan teruji)
- Route tersedia: GET `/patient/appointments/create` + Server Action penyimpanan.
- **Bentuk form mengikuti legacy:** satu dropdown jadwal praktik dengan label
  `Poli - Dokter | Hari Jam-Jam (Kuota N)`. Dokter dan poliklinik **diturunkan dari
  relasi jadwal**, bukan input pasien.
- Input pasien: `schedule_id`, `appointment_date`, `complaint` (opsional, maks 500).
- Dropdown hanya memuat jadwal aktif yang dokternya aktif **dan** polikliniknya aktif.
- Validasi server-side: jadwal wajib, format tanggal YYYY-MM-DD, tanggal nyata di
  kalender, tidak lampau, keluhan ≤ 500, jadwal/dokter/poliklinik aktif, dan hari
  tanggal harus sama dengan `day_of_week` jadwal.
- **Penyimpanan transaksional:** kunci `doctor_schedules` lalu `doctors` dengan
  `SELECT ... FOR UPDATE`, validasi ulang di dalam kunci, cek duplikat, cek kuota,
  hitung antrean, bentuk booking code, lalu INSERT — semuanya dalam satu transaksi.
- Status awal `terdaftar`. Konfirmasi menampilkan booking code dan nomor antrean.
- Belum ada redirect ke halaman detail (halaman detail belum dibuat).

### 4.9 Daftar/Detail/Riwayat/Batal Janji Temu Pasien

#### 4.9a Daftar janji temu pasien (Selesai dan teruji)
- Route: GET `/patient/appointments` (`src/app/patient/appointments/page.tsx`).
- Sumber data: `prisma.appointment.findMany()` dengan `where: { userId: user.id }` dari
  `requirePatient()`. Tidak ada jalur untuk melihat janji akun lain.
- Relasi: `polyclinic` (dari `appointments.polyclinic_id`, bukan dari dokter),
  `doctor.name`, dan `schedule.startTime`/`endTime`. `select` dibatasi pada kolom
  yang ditampilkan (tanpa `complaint`, `cancelReason`, atau data user lain).
- Urutan: `appointment_date DESC, queue_number DESC` — sama dengan
  `Appointment::forUser()` legacy.
- Tidak memfilter `isActive` pada dokter/poliklinik/jadwal: riwayat tetap tampil
  walau data terkait sudah dinonaktifkan.
- Tidak memisahkan janji mendatang dan riwayat; tanpa pagination; tanpa kolom keluhan.
- Kolom: kode booking, tanggal + nama hari, poliklinik/dokter, jam praktik,
  nomor antrean, status (badge Tailwind: biru `terdaftar`, hijau `selesai`,
  merah `batal`), dan **Aksi** berisi tautan `Detail`.
- Tautan Detail menuju `/patient/appointments/[id]` memakai `a.id` baris itu
  sendiri (`href={\`/patient/appointments/${a.id}\`}`), sehingga setiap baris
  membuka detail yang sesuai. Query, filter, urutan, dan kolom lain tidak berubah.
- Nama hari dihitung dari `appointment_date` (`dayOfWeekFromDate`), bukan dari
  `schedule.dayOfWeek`.
- Tanggal/jam dirender lewat `dbToDate()` + `formatDate()` dan `dbToTime()` agar
  tidak bergeser oleh timezone.
- Empty state: "Belum ada janji temu. Silakan daftar untuk memilih dokter dan jadwal."
  (`colSpan={7}` setelah kolom Aksi ditambahkan).
- Tombol `+ Daftar Janji Temu` menuju `/patient/appointments/create`.

#### 4.9b Detail janji temu pasien (Selesai dan teruji)
- Route: GET `/patient/appointments/[id]` (`src/app/patient/appointments/[id]/page.tsx`).
- `requirePatient()` dipanggil sebelum query; admin dan pengguna tanpa login dialihkan.
- ID divalidasi ketat dengan `/^\d+$/` (bukan `parseInt()` saja), lalu
  `Number.isSafeInteger` dan `> 0`. `abc`, `-1`, `1.5`, `12abc`, `0`, `1e3` → 404.
- Pengambilan data: `prisma.appointment.findFirst({ where: { id, userId: user.id } })`.
  Kepemilikan ikut di dalam query sehingga janji milik akun lain tidak pernah
  dimuat; hasil `null` → `notFound()` (bukan 403) agar keberadaan ID tidak dapat
  ditebak.
- Tidak memfilter `isActive` pada dokter/poliklinik/jadwal.
- Ditampilkan: kode booking, badge status, nama pasien dari `requirePatient().name`,
  poliklinik, dokter, hari + jam praktik, tanggal kunjungan, nomor antrean,
  keluhan (`-` bila kosong), tanggal & waktu pembuatan, serta alasan batal hanya
  bila `status === 'batal'` dan `cancelReason` tidak kosong.
- Hari dihitung dari `appointment_date` (`dayOfWeekFromDate`), konsisten dengan 4.9a.
- `cancelledAt` tidak ditampilkan; tidak ada ID internal yang dirender.
- Halaman 404 kustom: `src/app/patient/appointments/[id]/not-found.tsx`.
- Tombol pembatalan dirender hanya bila `status === 'terdaftar'` (lihat 4.9d).

#### 4.9c Pembatalan janji temu pasien (Server Action selesai dan teruji, UI belum)
- Server Action: `src/app/patient/appointments/[id]/actions.ts` → `appointmentCancelAction`.
- Guard `requirePatient()` dipanggil **di dalam** action; admin → `/admin/dashboard`,
  tanpa login → `/login`.
- ID divalidasi ketat (`/^\d+$/`, `Number.isSafeInteger`, `> 0`).
- Inti operasi adalah **satu UPDATE atomik** (compare-and-set), bukan baca-lalu-tulis:

  ```sql
  UPDATE appointments
     SET status = 'batal',
         cancel_reason = 'Dibatalkan oleh pasien',
         cancelled_at = NOW(),
         updated_at = NOW()
   WHERE id = ? AND user_id = ? AND status = 'terdaftar'
  ```

  Syarat `user_id` dan `status` ikut di `WHERE`, sehingga tidak ada jendela TOCTOU
  (legacy memeriksa dulu lalu menulis tanpa lock) dan janji akun lain tidak pernah
  tersentuh. Dua request bersamaan → tepat satu berhasil.
- `affectedRows = 0` ditindaklanjuti dengan membaca ulang baris milik user:
  tidak ada / bukan miliknya → `Janji temu tidak ditemukan.`;
  status bukan `terdaftar` → `Hanya janji dengan status Terdaftar yang dapat dibatalkan.`
- Alasan baku `Dibatalkan oleh pasien`, sama dengan default legacy.
- `cancelled_at`/`updated_at` memakai `NOW()` (waktu server DB), konsisten dengan PHP lama.
- Kuota tidak disesuaikan manual: `countQuotaUsed()` hanya menghitung
  `terdaftar`/`selesai`, jadi kuota otomatis kembali. `queue_number`, `booking_code`,
  dan relasi tidak diubah; baris tidak pernah dihapus.
- `revalidatePath()` untuk `/patient/appointments` dan `/patient/appointments/[id]`.
- Error tak terduga → pesan generik `Janji temu gagal dibatalkan. Silakan coba lagi.`
  ditambah `console.error`; pesan database mentah tidak pernah sampai ke pasien.

#### 4.9d Tombol pembatalan janji temu (Selesai dan teruji)
- Komponen: `src/components/patient/CancelAppointmentButton.tsx` (`'use client'`).
- Dipasang di halaman detail (`[id]/page.tsx`) dan **hanya** dirender sebagai form
  bila `appointment.status === 'terdaftar'`. Status `selesai`/`batal` tidak
  menampilkan tombol. Halaman daftar tidak memiliki tombol pembatalan.
- `useFormState(appointmentCancelAction, {})` + `useFormStatus()` pada tombol submit:
  selama `pending` label menjadi `Membatalkan...` dan tombol `disabled` sehingga
  klik berulang tidak mengirim permintaan kedua.
- Konfirmasi browser sebelum submit: `Batalkan janji temu ini? Kuota akan dikembalikan.`
  Bila ditolak, submit dibatalkan dan Server Action tidak dipanggil.
- `<input type="hidden" name="id">` berisi ID janji dari server, bukan dari URL klien.
- Pesan sukses/gagal berasal dari state Server Action (sudah bebas pesan DB mentah)
  dan ditampilkan sebagai banner di kartu detail.
- Komponen tetap ter-mount setelah sukses agar banner sukses tidak hilang saat
  `revalidatePath()` menyegarkan badge; tombolnya sendiri berhenti dirender.
- Setelah sukses: badge berubah menjadi `Batal`, baris `Alasan Batal` muncul,
  dan daftar menampilkan status terbaru. Tombol `Kembali` tetap ada.

### 4.10 Halaman Publik (Selesai dan teruji)
- GET `/` menampilkan beranda dengan CTA sesuai status login/role.

## 5. Kebutuhan Nonfungsional

- **Konsistensi route:** URL harus sama dengan `legacy/app/routes.php`.
- **Keamanan:** password di-hash bcrypt; session terenkripsi; validasi input server-side; guard role server-side; jangan simpan/ekspos kredensial.
- **Konfigurasi session:** `SESSION_SECRET` wajib ada, tidak boleh kosong/hanya spasi, dan minimal 32 karakter. Divalidasi saat modul session dimuat sehingga salah konfigurasi menggagalkan build/start lebih awal. Nilai secret tidak boleh dicetak ke log atau dokumentasi.
- **Invalidasi session setelah ganti password:** mengganti password harus memutus session pada perangkat lain, sementara perangkat yang dipakai mengganti tetap login. Diimplementasikan lewat sidik jari HMAC `password_hash` di dalam session (tanpa tabel session baru, tanpa perubahan schema). User yang belum mengganti password tidak boleh terganggu.
- **Integritas data:** gunakan aturan kuota/antrian/transaksi sesuai legacy; jangan reset DB.
- **Kualitas kode:** TypeScript lolos `tsc --noEmit`; build Next.js lolos.
- **Bahasa:** UI dan pesan error Bahasa Indonesia.
- **Penanganan error tak terduga:** `src/app/error.tsx` (level segmen) dan `src/app/global-error.tsx` (level root) menampilkan pesan umum Bahasa Indonesia dengan tombol "Coba Lagi" (`reset()`). Detail teknis, stack trace, dan pesan database **tidak** ditampilkan ke pengguna; error tetap dicatat di `console.error` dan log server. Boundary tidak boleh menangkap `redirect()`/`notFound()`.
- **Aksesibilitas dasar:** Perlu diverifikasi (belum ada audit khusus).

## 6. Aturan Bisnis

Sumber aturan: `legacy/app/Services/AppointmentService.php`, `legacy/app/Models/Appointment.php`, `legacy/app/routes.php`.

### 6.1 Pendaftaran Janji Temu
- Input: `schedule_id`, `appointment_date` (YYYY-MM-DD), `complaint` (opsional, maks 500).
- Tanggal tidak boleh di masa lalu.
- Jadwal harus ada dan aktif (`is_active`).
- Dokter jadwal harus ada dan aktif.
- Poliklinik jadwal harus konsisten dengan poliklinik dokter.
- Tanggal kunjungan harus cocok dengan `day_of_week` jadwal (1=Senin..7=Minggu).
- Pasien tidak boleh punya janji aktif untuk dokter + tanggal yang sama. **Status yang dianggap aktif: `terdaftar` dan `selesai`** (mengikuti `Appointment::hasActiveForUser`, bukan hanya `terdaftar`).
- Pembuatan janji dilakukan atomik (transaksi + lock baris jadwal).
- **Status implementasi:** seluruh validasi di atas sudah diterapkan di Server Action (Tahap 2). Penyimpanan/transaksi belum.

### 6.2 Nomor Antrean
- Dihitung per dokter per tanggal: `MAX(queue_number) + 1` dari **semua status** (termasuk batal) untuk menghindari bentrok unique constraint.
- Unik per (`doctor_id`, `appointment_date`, `queue_number`).
- Format booking code: `APT-YYYYMMDD-D{doctorId}-{queueNumber 4 digit}`.
- **Status implementasi:** helper `countQuotaUsed()`, `nextQueueNumber()`, dan `buildBookingCode()` sudah tersedia di `src/lib/appointments.ts` (read-only, teruji 12/12). Belum dipanggil dari alur penyimpanan.

### 6.3 Kuota
- Kuota diambil dari `doctor_schedules.quota`.
- Slot terpakai dihitung dari janji dengan status `terdaftar` **atau** `selesai` pada `schedule_id` + `appointment_date`.
- Status `batal` tidak memakai kuota (kuota kembali tersedia).
- Jika kuota penuh, pendaftaran ditolak.

### 6.4 Pembatalan
- Pasien hanya dapat membatalkan janji miliknya dengan status `terdaftar`.
- Status berubah menjadi `batal`, `cancel_reason` diisi (default pasien: "Dibatalkan oleh pasien"), `cancelled_at` diisi.

### 6.5 Perubahan Status oleh Admin
- Status yang diizinkan: `terdaftar`, `selesai`, `batal`.
- Perubahan dari `batal` ke `terdaftar`/`selesai` hanya boleh jika kuota masih tersedia.
- Jika diubah ke `batal` oleh admin, `cancel_reason` "Dibatalkan oleh admin".
- Jika diubah ke `terdaftar`/`selesai`, `cancel_reason` dan `cancelled_at` dikosongkan.

### 6.6 Validasi Jadwal Dokter
- `day_of_week` 1..7.
- `end_time` > `start_time`.
- `quota` > 0.
- Unik: (`doctor_id`, `day_of_week`, `start_time`, `end_time`).
- Penghapusan jadwal ditolak bila ada janji temu terkait.

## 7. Kebutuhan Database

Database: `klinik_db` (MySQL Laragon). Prisma schema: `prisma/schema.prisma` (sudah sinkron).

| Tabel | Kolom kunci | Catatan |
|---|---|---|
| `users` | id, name, email(unique), phone, password_hash, role(admin/patient), is_active | Role divalidasi di aplikasi |
| `polyclinics` | id, name(unique), description, is_active | |
| `doctors` | id, polyclinic_id(FK), name, str_number(unique nullable), specialization, phone, photo, is_active | FK ke polyclinics |
| `doctor_schedules` | id, doctor_id(FK), day_of_week(1-7), start_time, end_time, quota, is_active | Unik (doctor,day,start,end) |
| `appointments` | id, booking_code(unique), user_id, doctor_id, schedule_id, polyclinic_id, appointment_date, queue_number, complaint, status, cancel_reason, cancelled_at | Unik (doctor,date,queue) |

Relasi:
- Polyclinic 1-N Doctor
- Doctor 1-N DoctorSchedule
- User 1-N Appointment
- Doctor 1-N Appointment
- DoctorSchedule 1-N Appointment
- Polyclinic 1-N Appointment

Catatan: ENUM MySQL (`role`, `status`) dimodelkan sebagai `String` di Prisma; constraint CHECK divalidasi di aplikasi.

## 8. Daftar Status Penyelesaian Fitur

| Fitur | Status | Bukti/Catatan |
|---|---|---|
| Fondasi Next.js + Prisma + TS | Selesai dan teruji | `prisma validate/generate/db push`, `tsc --noEmit`, `npm run build` lolos |
| Auth: Login | Selesai dan teruji | HTTP 200, action 303, session cookie, redirect role |
| Auth: Register pasien | Selesai dan teruji | HTTP 200, action 303, user dibuat, session cookie |
| Auth: Logout | Selesai dan teruji | POST /logout redirect 303 |
| Auth: Ganti password | Selesai dan teruji | Cek password lama, hash bcrypt baru, session perangkat ini di-regenerasi; session perangkat lain otomatis gugur (sidik jari `password_hash`, Tahap 8F); 17/17 skenario multi-perangkat PASS ×3 |
| Guard/middleware role | Selesai dan teruji | Tanpa cookie → /login; pasien ke admin dashboard → redirect; status akun, role, dan sidik jari password diverifikasi ke DB tiap pemeriksaan (fail-closed, tanpa cache lintas request); 32/32 skenario HTTP PASS ×3 + 13/13 regresi 8F PASS ×3 |
| Halaman publik `/` | Selesai dan teruji | Build lolos, route terdaftar |
| Dashboard admin | Selesai dan teruji | `/admin/dashboard`: 4 kartu legacy (poli aktif, dokter aktif, pasien semua role patient, kunjungan hari ini non-batal) + rekap jadwal/janji + ringkasan status; query di `src/lib/dashboard.ts`; tanggal WIB; 25/25 skenario HTTP PASS ×3 |
| Halaman pasien `/patient/appointments` (daftar janji temu) | Selesai dan teruji | Tabel janji temu milik sendiri (`where userId`), urut `appointment_date DESC, queue_number DESC`, relasi poliklinik/dokter/jadwal, badge status Tailwind, empty state, tombol ke form create; 14/14 skenario HTTP PASS |
| CRUD Poliklinik admin | Selesai dan teruji | List/create/edit/delete, validasi unik, blokir hapus jika ada dokter; guard `requireAdmin()` di dalam kedua Server Action + penanganan `P2003`/`P2025`/error umum; 19/19 skenario HTTP PASS ×3 |
| CRUD Dokter admin | Selesai dan teruji | List/create/edit/delete, guard admin di page + action, validasi Zod, STR unik, blokir hapus jika ada jadwal/janji; 23/23 skenario HTTP PASS |
| CRUD Jadwal praktik admin | Selesai dan teruji | List/create/edit/delete, guard admin di page + action, validasi Zod, anti-bentrok sesi, blokir hapus jika ada janji temu; 27/27 skenario HTTP PASS |
| Dashboard rekap admin | Selesai dan teruji | `src/lib/dashboard.ts` + `src/app/admin/dashboard/page.tsx`: 4 statistik legacy, rekap jadwal/janji, ringkasan status, tanggal Asia/Jakarta; 25/25 skenario HTTP PASS ×3 |
| Daftar janji temu admin | Selesai dan teruji | Read-only: seluruh janji lintas pasien, filter tanggal+status (tidak valid → pesan + diabaikan), urutan `date DESC, queue ASC`, badge bersama, empty state; 19/19 skenario HTTP PASS |
| Ubah status janji temu admin | Selesai dan teruji | `appointmentStatusAction` (`src/app/admin/appointments/actions.ts`) + form per baris `StatusSelect`: `requireAdmin()` di action, validasi ID ketat + `appointmentStatusSchema`, transaksi dengan lock `FOR UPDATE` berurutan (appointments → doctor_schedules), cek kuota reaktivasi di dalam transaksi (`id <> ?`), `cancel_reason`/`cancelled_at` `NOW()` via DB, no-op sukses tanpa UPDATE, `revalidatePath`; 28/28 skenario HTTP PASS ×3 |
| Pasien: pendaftaran janji temu (form + simpan transaksional) | Selesai dan teruji | `/patient/appointments/create` + Server Action: validasi, lock `FOR UPDATE` (jadwal→dokter), duplikat, kuota, antrean, booking code, INSERT satu transaksi; 21/21 skenario HTTP PASS |
| Pasien: badge status bersama | Selesai dan teruji | `src/components/patient/AppointmentStatusBadge.tsx` dipakai daftar (`sm`) + detail (`md`); label dari `statusLabel()`, warna Tailwind lokal, fallback abu-abu untuk status tak dikenal; 9/9 skenario HTTP PASS |
| Pasien: daftar janji temu | Selesai dan teruji | `/patient/appointments` menampilkan janji milik sendiri (filter `userId`), urut tanggal+antrean DESC, badge status, kolom Aksi berisi tautan Detail per baris, empty state (`colSpan=7`); 14/14 + 10/10 skenario HTTP PASS |
| Pasien: detail janji temu | Selesai dan teruji | `/patient/appointments/[id]` dengan `findFirst({ id, userId })`, validasi ID ketat, 404 kustom; 14/14 skenario HTTP PASS |
| Pasien: cancel janji temu | Selesai dan teruji | `appointmentCancelAction` (satu UPDATE atomik `WHERE id/user_id/status`, `NOW()`), tombol `CancelAppointmentButton` di halaman detail hanya untuk status `terdaftar` dengan konfirmasi + pending state; kuota kembali otomatis, antrean tidak dipakai ulang; 16/16 (action) + 18/18 (UI) skenario HTTP PASS |
| Helper kuota/antrean/booking code (Next.js) | Selesai dan teruji | `src/lib/appointments.ts`: `countQuotaUsed`, `nextQueueNumber`, `buildBookingCode`; 12/12 skenario read-only PASS |
| Validasi kuota/antrian/transaksi janji temu (Next.js) | Belum dikerjakan | Aturan ada di legacy AppointmentService; helper sudah ada, penyimpanan transaksional belum |
| Pengujian end-to-end seluruh alur janji temu | Belum dikerjakan | - |
| Error boundary aplikasi | Selesai dan teruji | `src/app/error.tsx` (segmen, navbar tetap) + `src/app/global-error.tsx` (root, inline style, `<html>`/`<body>` sendiri); pesan umum Bahasa Indonesia, "Coba Lagi" → `reset()`, hanya `error.digest` sebagai kode laporan, error tetap di `console.error` + log server; `redirect()`/`notFound()` tidak tertangkap; 7/7 PASS ×3 (Chrome CDP, `next start`) + 6/6 global-error + 9/9 regresi per peran ×3 |
| Invalidasi session setelah ganti password | Selesai dan teruji | `src/lib/session-fingerprint.ts`: sidik jari HMAC-SHA256 dari `users.password_hash` disimpan di session (`passwordFingerprint`) dan diverifikasi guard tiap request; perangkat lain otomatis gugur, perangkat yang mengganti tetap login; tanpa perubahan schema; cookie pra-8F ditolak (fail-closed); 17/17 multidevice PASS ×3 + 13/13 regresi PASS ×3 |
| Pembaruan `docs/setup.md` untuk Next.js | Belum dikerjakan | Isi saat ini masih berbasis PHP/Laragon lama |

## 9. Informasi Perlu Diverifikasi

- Perilaku upload foto dokter (field `photo` ada di schema) — belum ada fitur upload di Next.js.
- Kebutuhan pagination/filter pada daftar janji temu admin/pasien.
- Format tampilan waktu (`start_time`/`end_time` bertipe `DateTime @db.Time(0)` di Prisma) saat dirender di UI.
- Apakah admin boleh mengakses area pasien (`/patient/appointments`) — saat ini guard pasien memaksa redirect admin ke dashboard.
- Penanganan CSRF token pada form Next.js (helper ada di `src/lib/csrf.ts`, namun pemakaian di form saat ini perlu diverifikasi).
- Konfigurasi `.env` production dan pengaturan `SESSION_SECRET`/`APP_BASE_URL` untuk deployment. Persyaratan `SESSION_SECRET` (wajib, ≥32 karakter, tanpa fallback) sudah divalidasi otomatis sejak Tahap 8D; yang belum: berkas `.env.example` sebagai templat resmi.
- `.gitignore` saat ini mengabaikan `.env` tetapi belum eksplisit mengabaikan `.env.local`.
