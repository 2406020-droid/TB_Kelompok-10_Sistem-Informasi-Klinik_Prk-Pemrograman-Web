# ARCHITECTURE.md — Arsitektur Teknis Sistem Informasi Klinik

Dokumen ini menjelaskan arsitektur aktual proyek, struktur folder, alur data, dan cara menjalankan/pengujiannya.

## 1. Gambaran Arsitektur

Aplikasi menggunakan **Next.js 14 App Router** dengan pendekatan server-first:

- **UI/Route**: React Server Components di `src/app/*` (dan Client Components seperlunya untuk form interaktif).
- **Backend logic**: Server Actions (`actions.ts`) dan Route Handler (`route.ts`) untuk mutasi/proses server.
- **Data access**: Prisma Client (`src/lib/prisma.ts`) ke MySQL `klinik_db`.
- **Session/Auth**: iron-session cookie terenkripsi + guard role server-side.
- **Validasi**: Zod schema di `src/lib/validators.ts`.

Kode PHP lama disimpan di `legacy/` sebagai referensi aturan bisnis dan route; tidak dijalankan oleh Next.js.

## 2. Stack Teknologi dan Fungsinya

| Teknologi | Versi (package.json) | Fungsi |
|---|---:|---|
| Next.js | 14.2.35 | Framework App Router, routing, SSR/RSC, build |
| React / React DOM | 18.3.1 | UI |
| TypeScript | ^5.5.2 | Type safety |
| Prisma Client | ^6.19.3 | ORM akses MySQL |
| Prisma CLI | ^6.19.3 | validate/generate/db push |
| iron-session | ^9.1.1 | Session cookie terenkripsi |
| bcryptjs | ^3.0.3 | Hash/verifikasi password (kompatibel `$2y$`) |
| Zod | ^4.6.7 | Validasi input |
| Tailwind CSS | ^3.4.17 | Styling |
| MySQL (Laragon) | - | Database `klinik_db` |

## 3. Struktur Folder Aktual

Struktur tingkat atas (aktual):

```text
.
├── .env / .env.local          # Konfigurasi environment (jangan tulis rahasia di dokumen)
├── .gitignore
├── docs/
│   └── setup.md               # Dokumen setup lama (basis PHP)
├── legacy/                    # Kode PHP lama (referensi, tidak dihapus)
│   ├── app/                   # Controllers/Models/Services/Middleware/Core PHP
│   ├── database/              # schema.sql, seed.sql
│   ├── scripts/               # script utilitas PHP lama
│   ├── storage/
│   └── views/
├── prisma/
│   └── schema.prisma          # Skema Prisma (5 tabel)
├── public/
├── src/
│   ├── app/                   # Next.js App Router (route + pages + actions)
│   ├── components/            # Komponen UI/form
│   ├── lib/                   # Prisma, session, guards, validators, utils, csrf, appointments
│   └── middleware.ts          # Proteksi route berbasis cookie
├── package.json
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

### 3.1 Tanggung Jawab Folder

- `src/app/`: definisi route (folder = segmen URL), halaman (`page.tsx`), layout (`layout.tsx`), server action (`actions.ts`), route handler (`route.ts`).
- `src/components/`: komponen presentasi/form yang dipakai halaman (mis. form auth, form poliklinik).
- `src/lib/`: utilitas server-side bersama (Prisma singleton, session, guard, validasi, helper tanggal/status, CSRF).
- `prisma/`: skema database Prisma.
- `legacy/`: sumber referensi migrasi. Aturan bisnis janji temu ada di `legacy/app/Services/AppointmentService.php`; route canonical ada di `legacy/app/routes.php`.
- `docs/`: dokumentasi setup lama.
- `public/`: aset statis.

## 4. Arsitektur Next.js App Router

### 4.1 Route yang Sudah Ada (Next.js)

| Route | File | Jenis | Status |
|---|---|---|---|
| `/` | `src/app/page.tsx` | Page | Selesai dan teruji |
| `/login` | `src/app/login/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji |
| `/register` | `src/app/register/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji |
| `/logout` | `src/app/logout/route.ts` | Route Handler (GET/POST) | Selesai dan teruji |
| `/password` | `src/app/password/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji |
| `/admin/dashboard` | `src/app/admin/dashboard/page.tsx` + `src/lib/dashboard.ts` | Page (guard admin) + modul query statistik | Selesai dan teruji (rekap statistik) |
| `/admin/polyclinics` | `src/app/admin/polyclinics/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji |
| `/admin/polyclinics/create` | `src/app/admin/polyclinics/create/page.tsx` | Page | Selesai dan teruji |
| `/admin/polyclinics/[id]/edit` | `src/app/admin/polyclinics/[id]/edit/page.tsx` | Page | Selesai dan teruji |
| `/admin/doctors` | `src/app/admin/doctors/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji |
| `/admin/doctors/create` | `src/app/admin/doctors/create/page.tsx` | Page + Server Action | Selesai dan teruji |
| `/admin/doctors/[id]/edit` | `src/app/admin/doctors/[id]/edit/page.tsx` | Page + Server Action | Selesai dan teruji |
| `/admin/schedules` | `src/app/admin/schedules/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji |
| `/admin/schedules/create` | `src/app/admin/schedules/create/page.tsx` | Page + Server Action | Selesai dan teruji |
| `/admin/schedules/[id]/edit` | `src/app/admin/schedules/[id]/edit/page.tsx` | Page + Server Action | Selesai dan teruji |
| `/admin/appointments` | `src/app/admin/appointments/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji (daftar, filter, ubah status) |
| `/patient/appointments` | `src/app/patient/appointments/page.tsx` | Page (guard pasien) | Selesai dan teruji (daftar janji temu milik sendiri) |
| `/patient/appointments/create` | `src/app/patient/appointments/create/page.tsx` + `actions.ts` | Page + Server Action | Selesai dan teruji (form + simpan transaksional) |
| `/patient/appointments/[id]` | `src/app/patient/appointments/[id]/page.tsx` + `not-found.tsx` | Page (guard pasien) | Selesai dan teruji (detail milik sendiri) |

### 4.2 Route Target (Belum Ada di Next.js, Wajib Sesuai Legacy)

Berdasarkan `legacy/app/routes.php`:
- POST `/patient/appointments` (penyimpanan janji temu — sudah ditangani Server Action di `/patient/appointments/create`)
- POST `/admin/appointments/{id}/status` (sudah ditangani Server Action `appointmentStatusAction` di `/admin/appointments`)

Catatan: seluruh route legacy di atas kini sudah terwakili di Next.js (Server Action), termasuk GET `/admin/appointments` dan ubah status janji temu oleh admin (Tahap 7C).

## 5. Server Actions dan Route Handlers

- **Server Actions** digunakan untuk form/mutasi data (login, register, ganti password, CRUD poliklinik). File `actions.ts` ditandai `'use server'`.
- **Route Handler** digunakan untuk `/logout` (`src/app/logout/route.ts`) agar bisa menerima GET dan POST dan melakukan redirect 303.
- Pola umum action:
  1. Ambil/normalisasi `FormData`.
  2. Validasi dengan Zod (`safeParse`, `firstError`).
  3. Cek session/guard bila perlu.
  4. Query/mutasi via Prisma.
  5. Return state error atau `redirect()`.
- **Khusus action admin**, urutannya: `await requireAdmin()` → normalisasi/validasi → mutasi.
  Guard diletakkan paling awal agar request yang tidak berhak tidak pernah menyentuh
  validasi maupun database.

## 6. Session, Autentikasi, dan Otorisasi

### 6.1 Session (`src/lib/session.ts`)
- Menggunakan `iron-session` dengan cookie `klinik_session`.
- Data session: `userId`, `userName`, `userEmail`, `role`, `csrfToken`,
  `passwordFingerprint` (sejak Tahap 8F).
- TTL 24 jam; `httpOnly`, `sameSite: 'lax'`, `secure` di production.
- `regenerateSession()` menghapus session lama lalu menyimpan identitas user baru (dipakai saat login/register/ganti password).
- **`passwordFingerprint`** adalah sidik jari HMAC dari `users.password_hash` (lihat §6.3).
  Nilainya ditulis ulang setiap kali session diterbitkan (login, registrasi, ganti
  password). Session yang tidak memuat field ini — termasuk cookie yang terbit sebelum
  Tahap 8F — ditolak guard.

#### Validasi `SESSION_SECRET` (Tahap 8D — temuan Sedang-1 selesai)
- Modul `src/lib/session-secret.ts` mengekspor `sessionSecret`, yang divalidasi
  **saat modul pertama kali dimuat** (bukan saat request session pertama). Karena
  `session.ts` mengimpornya di level atas, konfigurasi yang salah menggagalkan
  `next build` maupun `next start` lebih awal.
- Aturan: wajib ada; tidak boleh kosong atau hanya spasi; minimal **32 karakter**
  (batas minimum iron-session). Tidak ada fallback/default/hardcoded, dan secret
  **tidak pernah** dicetak ke terminal, log, atau dokumentasi.
- Pelanggaran melempar `SessionConfigError` dengan pesan yang menyebut nama variabel
  dan panjang minimum — **tanpa** menampilkan nilainya.
- `resolveSessionSecret()` dipisah dari pembacaan `process.env` agar dapat diuji
  langsung; nilai yang dipakai tetap nilai asli (tidak di-`trim`) supaya kunci
  enkripsi identik dengan sebelumnya dan cookie yang sudah terbit tetap valid.
- Tidak ada pembuatan secret otomatis: mengganti secret akan membatalkan seluruh
  session yang ada, jadi itu tetap keputusan operator.
- Berkas `.env.example` belum ada di repo; variabel ini didokumentasikan di sini dan
  pada `SPEC.md` §9.

### 6.2 Middleware (`src/middleware.ts`)
- Mengecek keberadaan cookie `klinik_session` untuk path `/patient/*`, `/admin/*`, `/password/*`.
- Jika cookie tidak ada: redirect ke `/login`.
- Ini pemeriksaan awal; **bukan** validasi role penuh.

### 6.3 Guard (`src/lib/guards.ts`)
- `requireUser()`: wajib login **dan akun masih aktif**, jika tidak redirect `/login`.
- `requireAdmin()`: wajib role admin, jika bukan redirect `/patient/appointments`.
- `requirePatient()`: wajib role patient, jika bukan redirect `/admin/dashboard`.
- `getCurrentUser()`: identitas user aktif tanpa redirect (dipakai layout, halaman
  beranda, dan halaman login); `null` bila belum login/nonaktif/tidak ada.
- **Guard wajib dipanggil di dalam Server Action, bukan hanya di page/middleware.**
  Mutation admin (`doctors`, `schedules`, dan `polyclinics` sejak Tahap 8B) memanggil
  `await requireAdmin()` sebagai pernyataan pertama sebelum validasi/mutasi, sehingga
  pemanggilan action langsung dengan sesi pasien/anonim tetap ditolak.

#### Verifikasi status akun (Tahap 8C — temuan Tinggi-1 selesai)
Sebelum 8C, `requireUser()` hanya membaca isi cookie terenkripsi. Akibatnya akun yang
dinonaktifkan (atau dihapus) tetap bisa memakai sesi lama sampai TTL 24 jam habis.

Sesudah 8C, setiap pemeriksaan guard melakukan satu query ke tabel `users`:

| Kondisi | Perilaku |
|---|---|
| Tanpa cookie / session kosong | redirect `/login` |
| Cookie tidak dapat dibuka (rusak/kunci beda) | iron-session mengembalikan session kosong → `/login` |
| `userId` tidak ada di tabel `users` | `/login` |
| `is_active = 0` | `/login` (termasuk halaman `/password`) |
| Role DB `patient`, role session `admin` | turun hak seketika → `/patient/appointments` |
| Role DB `admin`, role session `patient` | tetap diperlakukan pasien (butuh login ulang) |
| Sidik jari password tidak cocok (Tahap 8F) | `/login` |
| Database error/timeout | **fail-closed** → `/login`, detail hanya ke log server |

Detail implementasi:
- `normalizeRole()` memetakan nilai role apa pun ke `'admin' | 'patient'`.
- **Role efektif = irisan** role session dan role DB. Penurunan hak berlaku seketika,
  sedangkan kenaikan hak tidak pernah otomatis — konsisten dengan alur resmi
  (login/registrasi/ganti password yang menulis ulang session).
- Hasil query dibungkus `cache()` React sehingga satu request hanya sekali query,
  dan cache itu **tidak** bertahan lintas request (tidak ada cache status akun).
- `redirect()` selalu dipanggil di luar `try/catch` agar sinyal khusus Next.js tidak
  tertangkap; `try/catch` hanya membungkus query database.
- Tabel `users` di-query melalui Prisma singleton dengan `select` minimal
  (`id`, `name`, `email`, `role`, `isActive`, `passwordHash`). `passwordHash` hanya
  dipakai untuk menghitung sidik jari dan tidak pernah diteruskan ke pemanggil.

#### Invalidasi session setelah ganti password (Tahap 8F — temuan Sedang selesai)
Sebelum 8F, `regenerateSession()` hanya merotasi cookie pada perangkat yang dipakai
mengganti password. Cookie perangkat lain tetap memuat `userId` yang sah dan tetap lolos
guard sampai TTL 24 jam habis — artinya `password` baru tidak memutus sesi yang sudah
beredar.

Solusi: **sidik jari HMAC dari `password_hash`** yang disimpan di dalam session
(`src/lib/session-fingerprint.ts`):

- Saat login/registrasi, session menyimpan `passwordFingerprint = HMAC-SHA256(SESSION_SECRET, password_hash)`.
- Setiap pemeriksaan guard menghitung ulang sidik jari dari `password_hash` di database
  dan membandingkannya dengan `timingSafeEqual`.
- Karena `password_hash` berubah setiap kali password diganti, semua session yang
  diterbitkan sebelumnya otomatis tidak cocok → ditolak tanpa menunggu TTL.
- Saat ganti password, session perangkat yang dipakai **di-regenerasi** dengan sidik jari
  dari hash **baru**, sehingga pengguna tidak ter-logout dari perangkat itu.

Poin penting:
- **Tidak ada perubahan schema.** `users.password_hash` sudah berubah pada setiap
  pergantian password, jadi ia berfungsi sebagai penanda versi session. Tidak ada tabel
  session baru, tidak ada kolom `session_version`, dan tidak ada migrasi data.
- **Tidak ada rotasi password otomatis** dan tidak ada nilai yang dicetak ke log.
- **HMAC, bukan hash biasa.** `password_hash` adalah materi sensitif; memasukkannya
  (walau dalam bentuk hash) ke cookie akan memberi penyerang bahan uji tebakan password
  offline. HMAC dengan `SESSION_SECRET` menghasilkan nilai yang tidak dapat dihitung
  ulang dari cookie, tetapi tetap dapat diverifikasi server.
- **Cookie lama tanpa sidik jari ditolak** (fail-closed). Konsekuensinya: seluruh session
  yang terbit sebelum deploy 8F berakhir dan pengguna perlu login sekali lagi. Ini
  disengaja — meloloskan cookie tanpa sidik jari akan membuat invalidation ini bisa
  dilewati.
- `changePasswordAction` juga menolak permintaan bila sidik jari session tidak cocok,
  sehingga cookie perangkat lama tidak bisa dipakai memanggil action itu secara langsung.

### 6.4 Alur Login
1. User submit form login.
2. `loginAction` validasi input.
3. Cari user by email; tolak jika tidak ada/tidak aktif.
4. Verifikasi password dengan `bcrypt.compare`.
5. Regenerasi session dan simpan identitas + role + `passwordFingerprint` dari hash saat ini.
6. Redirect ke dashboard sesuai role.

## 7. Prisma dan Koneksi MySQL

- Prisma Client singleton: `src/lib/prisma.ts` (mencegah koneksi baru saat hot reload dev).
- Skema: `prisma/schema.prisma` memetakan 5 tabel ke model `User`, `Polyclinic`, `Doctor`, `DoctorSchedule`, `Appointment`.
- Pemetaan nama kolom snake_case via `@map`; tabel via `@@map`.
- `role` dan `status` disimpan sebagai `String` di Prisma (ENUM MySQL divalidasi di aplikasi).
- `startTime`/`endTime` bertipe `DateTime @db.Time(0)`; `appointmentDate` `@db.Date`.
- Koneksi DB diambil dari `DATABASE_URL` (environment). Konfigurasi DB tidak boleh diubah oleh agent.
- **Aturan hapus dokter:** `doctor_schedules.doctor_id` memakai `ON DELETE CASCADE`, sedangkan `appointments.doctor_id` memakai `ON DELETE RESTRICT`. Karena CASCADE tidak terlihat oleh Prisma, `doctorDelete()` menghitung `schedules` dan `appointments` lebih dulu dan menolak penghapusan bila salah satunya > 0 — sesuai pesan legacy PHP. Tanpa pemeriksaan ini, menghapus dokter akan menghapus jadwalnya secara diam-diam.
- **Aturan hapus jadwal:** `appointments.schedule_id` memakai `ON DELETE RESTRICT`. `scheduleDelete()` tetap menghitung `appointments` lebih dulu agar pesan error jelas dan tidak bergantung pada kode error database. Janji temu tidak pernah dihapus.

### 7.1 Jebakan konversi kolom TIME (penting untuk modul jadwal & janji temu)

Prisma memetakan kolom MySQL `TIME` (`start_time`, `end_time`) sebagai `DateTime`. Nilai tersimpan sebagai tanggal epoch `1970-01-01` dengan jam apa adanya di UTC:

```text
MySQL TIME '08:00:00'  ->  Prisma Date 1970-01-01T08:00:00.000Z
```

Konsekuensi yang sudah diverifikasi di proyek ini:

- Menulis `new Date(1970, 0, 1, 8, 0)` (jam lokal) akan menggeser nilai sebesar offset timezone server (WIB +7 menjadi `01:00`). **Gunakan `Date.UTC`** — helper `timeToDb()` / `dbToTime()` di `src/lib/utils.ts`.
- **Filter `Date` pada kolom TIME tidak dapat diandalkan.** `where: { startTime: someDate }` maupun `{ startTime: { lt, gt } }` dapat menghasilkan hasil salah, dan `deleteMany({ where: { startTime: date } })` dapat tidak menghapus apa pun tanpa error. Untuk perbandingan/pencarian waktu, gunakan `$queryRawUnsafe` dengan parameter literal `'HH:MM:SS'` (contoh: pengecekan jadwal bentrok di `src/app/admin/schedules/actions.ts`).
- `formatTime()` dari string mentah juga tidak berlaku untuk nilai `Date`; gunakan `dbToTime()`.

## 8. Relasi Data (5 Tabel)

```text
users (1) ----< appointments >---- (1) doctors >---- (1) polyclinics
                    ^                   ^
                    |                   |
          doctor_schedules (N) >--------+
          (milik doctor)
```

- `polyclinics` 1-N `doctors`
- `doctors` 1-N `doctor_schedules`
- `users` 1-N `appointments`
- `doctors` 1-N `appointments`
- `doctor_schedules` 1-N `appointments`
- `polyclinics` 1-N `appointments`

## 9. Alur Frontend → Backend → DB

Contoh alur CRUD Poliklinik:
1. Halaman server (`page.tsx`) memanggil guard `requireAdmin()`.
2. Data daftar diambil via Prisma (`fetchPolyclinics()`).
3. Form client (`PolyclinicForm.tsx`) submit ke Server Action (`polyclinicAction`).
4. Action validasi Zod + cek unik nama di DB.
5. Prisma `create/update/delete` ke MySQL.
6. Action `redirect('/admin/polyclinics')` setelah sukses.

## 10. Struktur Validasi

- Pusat schema: `src/lib/validators.ts`.
- Helper validasi tanggal tingkat lanjut: `src/lib/utils.ts` (`parseDateOnly`, `isValidDateOnly`, `dateToDb`, `dbToDate`, `dayOfWeekFromDate`).
- Helper perhitungan janji temu (read-only): `src/lib/appointments.ts` (`countQuotaUsed`, `nextQueueNumber`, `buildBookingCode`).
- Helper: `firstError(err)` mengambil `err.issues[0].message`.
- Schema tersedia: `loginSchema`, `registerSchema`, `changePasswordSchema`, `polyclinicSchema`, `doctorSchema`, `scheduleSchema`, `appointmentSchema`, `appointmentStatusSchema`.
- Catatan status: `scheduleSchema` sudah diperketat (format `HH:MM`, kuota 1-500, jam selesai > jam mulai) dan dipakai oleh CRUD Jadwal Praktik. `appointmentSchema` dipakai halaman pendaftaran pasien dan menolak tanggal mustahil lewat `isValidDateOnly`; `appointmentStatusSchema` dipakai Server Action ubah status admin (Tahap 7C).
- `scheduleAction` di `src/app/admin/schedules/actions.ts` memakai `scheduleSchema` dari file ini, sehingga aturan validasi tetap terpusat.

## 11. Alur Bisnis Janji Temu (Target, Berdasar Legacy)

Status: **Selesai dan teruji**. Penyimpanan transaksional sudah aktif (Tahap 4).
Urutan lengkap mengikuti `legacy/app/Services/AppointmentService.php`:

1. Validasi input (schedule, tanggal YYYY-MM-DD, tidak masa lalu, keluhan maks 500). ✅
2. Pastikan jadwal/dokter aktif dan data konsisten. ✅
3. Pastikan tanggal cocok dengan `day_of_week` jadwal. ✅
4. Pastikan pasien tidak punya janji aktif untuk dokter+tanggal sama. ✅ (di dalam transaksi)
5. Dalam transaksi: lock jadwal + dokter (`FOR UPDATE`), hitung kuota terpakai (`terdaftar`+`selesai`), tolak jika penuh. ✅
6. Hitung antrean `MAX(queue_number)+1` untuk dokter+tanggal (semua status), buat booking code, insert appointment status `terdaftar`. ✅
7. Pembatalan pasien: hanya milik sendiri dan status `terdaftar` → set `batal`. ⏳
8. Ubah status admin: validasi transisi; reaktivasi dari batal harus cek kuota. ⏳

### 11.0 Helper perhitungan (`src/lib/appointments.ts`)

Semua query memakai raw SQL **parameterized** dengan literal `'YYYY-MM-DD'`
(tagged template `$queryRaw`), tidak menyambung input ke SQL.

Ketiga fungsi menerima parameter opsional `client?: QueryClient`. Bila `client`
diberikan (yaitu `tx` dari `prisma.$transaction`), query berjalan **di dalam**
transaksi sehingga melihat baris yang sudah terkunci; bila tidak, dipakai klien
`prisma` global (dipakai pada pengujian read-only Tahap 3). Tidak ada duplikasi
logika: satu implementasi untuk dua konteks.

| Fungsi | Perilaku |
|---|---|
| `countQuotaUsed(scheduleId, date, client?)` | `COUNT(*)` untuk `schedule_id` + `appointment_date` dengan `status IN ('terdaftar','selesai')`. Setara `Appointment::countActiveForSchedule()`. |
| `nextQueueNumber(doctorId, date, client?)` | `COALESCE(MAX(queue_number), 0) + 1` untuk `doctor_id` + `appointment_date`, **semua status** (termasuk `batal`). Setara `Appointment::nextQueueNumber()`. |
| `buildBookingCode(doctorId, date, queue)` | String `APT-YYYYMMDD-D{doctorId}-{queue 4 digit}`. Murni format, tanpa I/O. |

Detail teknis:

- Setiap fungsi memanggil `assertDateOnly()` lebih dulu (`isValidDateOnly`) sehingga
  tanggal mustahil seperti `2026-02-31` ditolak **sebelum** query dijalankan.
- `COUNT(*)` dan `MAX()` dikembalikan driver MySQL sebagai `BigInt`; hasil dikonversi
  dengan `Number(...)` agar perhitungan tetap benar.
- Tanggal pada `appointments.appointment_date` dibandingkan sebagai literal string,
  bukan objek `Date`, untuk menghindari pergeseran timezone (lihat §11.1).
- Tidak ada penambahan aturan bisnis baru: status kuota dan cakupan antrean persis
  mengikuti legacy.

### 11.1 Konvensi tanggal (`@db.Date`) — aturan wajib

Kolom MySQL `DATE` dipetakan Prisma sebagai `DateTime` pada tengah malam **UTC**
(`2026-12-21T00:00:00.000Z`). Aturan yang dipakai modul janji temu:

- Bentuk tanggal **selalu** dengan `Date.UTC` — helper `parseDateOnly()` / `dateToDb()`
  di `src/lib/utils.ts`. `new Date(y, m, d)` menggeser nilai sebesar offset timezone
  (WIB +7 → tersimpan tanggal mundur sehari).
- Baca kembali dengan `dbToDate()` (`toISOString().slice(0,10)`), bukan getter lokal.
- Tentukan hari dengan `dayOfWeekFromDate()` yang memakai `getUTCDay()`.
- `formatDate()` kini juga memakai getter UTC sehingga output stabil di zona mana pun.
- `parseDateOnly()` mengembalikan `null` untuk tanggal mustahil (`2026-02-31`),
  sehingga `appointmentSchema` menolaknya sebelum menyentuh database.
- Perbandingan "tanggal lampau" dilakukan secara leksikografis pada string
  `YYYY-MM-DD` (`appointment_date < today()`), aman karena formatnya tetap.

### 11.2 Query daftar janji temu pasien

`src/app/patient/appointments/page.tsx` sengaja memakai Prisma `findMany` biasa
(bukan raw SQL) karena tidak ada perbandingan literal tanggal maupun agregasi:

```ts
const user = await requirePatient()
const appointments = await prisma.appointment.findMany({
  where: { userId: user.id },
  orderBy: [{ appointmentDate: 'desc' }, { queueNumber: 'desc' }],
  select: {
    bookingCode: true, appointmentDate: true, queueNumber: true, status: true,
    polyclinic: { select: { name: true } },
    doctor: { select: { name: true } },
    schedule: { select: { startTime: true, endTime: true } },
  },
})
```

Poin penting:

- **Kepemilikan** dijaga oleh `userId` dari `requirePatient()`; guard hanya
  memastikan role, bukan kepemilikan baris.
- **Poliklinik** diambil dari relasi `polyclinic` (`appointments.polyclinic_id`),
  bukan `doctor.polyclinic`, agar tetap sesuai poliklinik saat pendaftaran.
- **Tanpa filter `isActive`** pada `doctor`/`polyclinic`/`schedule`: riwayat harus
  tetap tampil meski datanya dinonaktifkan (berbeda dengan `fetchActiveSchedules()`
  yang memang hanya untuk pendaftaran).
- **Hari** dihitung dari `appointment_date` lewat `dayOfWeekFromDate()`, sehingga
  konsisten walau `schedule.day_of_week` pernah diubah admin.
- **Warna badge** dikelola `src/components/patient/AppointmentStatusBadge.tsx`
  (lihat §11.4), bukan dari `statusBadgeClass()` di utils yang mengembalikan nama
  kelas CSS legacy yang tidak ada di Tailwind.
- **Tautan Detail** memakai `id` yang sudah ikut di-`select`, sehingga tiap baris
  menuju `/patient/appointments/[id]` miliknya sendiri tanpa query tambahan.
  Menambah kolom Aksi menuntut `colSpan` empty state ikut menjadi 7.
- Index `(userId, appointmentDate)` pada schema sudah menopang query ini.

### 11.3 Halaman detail janji temu pasien

`src/app/patient/appointments/[id]/page.tsx` mengikuti pola `[id]` yang sudah
dipakai modul admin (`await guard` → validasi id → `notFound()` → query → render).

```ts
const user = await requirePatient()
if (!/^\d+$/.test(params.id)) notFound()      // parseInt('12abc') = 12, jadi pola dulu
const id = Number(params.id)
if (!Number.isSafeInteger(id) || id <= 0) notFound()

const a = await prisma.appointment.findFirst({
  where: { id, userId: user.id },             // kepemilikan di dalam query
  select: { /* kolom tampilan + relasi bernama */ },
})
if (!a) notFound()                            // 404, bukan 403
```

Poin penting:

- **ID bukan rahasia.** Keamanan berasal dari syarat `userId`, bukan dari
  ketidaktahuan penyerang atas ID. Karena itu `booking_code` tidak dipakai sebagai
  identifier route (formatnya deterministik dan mudah ditebak).
- **404 untuk semua kegagalan** (ID tidak valid, tidak ada, atau milik akun lain)
  agar respons tidak membocorkan keberadaan sebuah ID.
- `findFirst` + `userId` dipilih agar tidak ada langkah "lupa memeriksa pemilik"
  yang mungkin terlewat saat refactor.
- **404 kustom** disediakan di `[id]/not-found.tsx` karena `notFound()` tanpa file
  itu akan menampilkan halaman bawaan Next.js berbahasa Inggris.
- Pada mode `next dev`, halaman 404 dikirim sebagai payload RSC sehingga frasa
  kustom tidak muncul di markup `<body>`; verifikasi HTTP harus mencari frasa pada
  HTML mentah.
- **Error boundary tidak menutupi 404.** `notFound()` adalah sinyal khusus Next.js,
  bukan error biasa, sehingga `src/app/error.tsx` tidak menangkapnya. Dibuktikan
  pada Tahap 8E: `/patient/appointments/999999` tetap 404 dengan halaman kustom.

### 11.4 Komponen badge status bersama

`src/components/patient/AppointmentStatusBadge.tsx` dipakai oleh halaman daftar
(`size="sm"`) dan halaman detail (`size="md"`). Komponen hanya menerima `status`
(string) supaya status apa pun tidak pernah membuat halaman gagal:

```tsx
<AppointmentStatusBadge status={a.status} />          // daftar: px-2 py-0.5 rounded text-xs
<AppointmentStatusBadge status={a.status} size="md" /> // detail: px-3 py-1 rounded text-sm
```

- Label diambil dari `statusLabel()` di `@/lib/utils`, sehingga pemetaan label
  hanya ada di satu tempat (`terdaftar` → "Terdaftar", `selesai` → "Selesai
  Diperiksa", `batal` → "Batal").
- Warna dipetakan **lokal di komponen** ke utilitas Tailwind
  (`bg-blue-100 text-blue-800`, `bg-green-100 text-green-800`,
  `bg-red-100 text-red-800`). `statusBadgeClass()` di utils sengaja tidak dipakai
  karena mengembalikan nama kelas CSS legacy (`badge-terdaftar`, dst.) yang tidak
  terdefinisi di Tailwind.
- Status di luar ketiganya → `bg-gray-100 text-gray-700` dan label apa adanya
  (fallback `statusLabel`), tanpa `throw`.
- Menambah status baru cukup di `statusLabel()` + peta warna komponen; halaman
  daftar/detail tidak perlu disentuh.

### 11.6 Pembatalan janji temu pasien

`src/app/patient/appointments/[id]/actions.ts` berisi `appointmentCancelAction`.
Berbeda dari legacy yang membaca lalu menulis, seluruh syarat keamanan dipindahkan
ke satu `UPDATE` atomik:

```ts
const affected = await prisma.$executeRaw`
  UPDATE appointments
     SET status = 'batal',
         cancel_reason = ${CANCEL_REASON},
         cancelled_at = NOW(),
         updated_at = NOW()
   WHERE id = ${id}
     AND user_id = ${user.id}
     AND status = 'terdaftar'
`
```

Poin penting:

- **Tidak ada TOCTOU.** Legacy memanggil `find()` lalu `cancel()` pada dua statement
  terpisah; dua request bersamaan bisa sama-sama lolos pemeriksaan. Di sini yang
  kedua mendapat `affectedRows = 0` sehingga hanya satu pembatalan yang terjadi.
- **`user_id` ada di `WHERE`, bukan hanya di query pembacaan.** Ini yang mencegah
  IDOR: menebak ID janji milik pasien lain tidak berpengaruh apa pun.
- **`status = 'terdaftar'` ada di `WHERE`.** Janji `selesai`/`batal` tidak pernah
  tersentuh, sehingga pembatalan ganda bersifat idempoten (ditolak, bukan error 500).
- **`affectedRows = 0` bukan akhir cerita.** Pembacaan ulang baris milik user
  memisahkan dua sebab kegagalan: baris tidak ada/bukan miliknya (`Janji temu tidak
  ditemukan.`) dan status tidak memenuhi syarat (`Hanya janji dengan status Terdaftar
  yang dapat dibatalkan.`). Keduanya `BusinessError`, bukan kebocoran pesan Prisma.
- **`NOW()` dipakai, bukan `new Date()`.** Legacy mengisi `cancelled_at` dengan
  `NOW()` (waktu server DB). Memakai `new Date()` dari Node akan menulis UTC pada
  kolom DATETIME yang sama, sehingga bisa berselisih 7 jam dengan baris lama.
- **Kuota tidak diubah manual.** `countQuotaUsed()` menyaring
  `status IN ('terdaftar','selesai')`, jadi baris `batal` otomatis tidak dihitung.
- **Nomor antrean tetap "terpakai".** `nextQueueNumber()` memakai `MAX(queue_number)`
  atas SEMUA status, sehingga nomor yang dibatalkan tidak diterbitkan ulang dan
  `UNIQUE (doctor_id, appointment_date, queue_number)` tetap aman.
- **Baris tidak pernah dihapus**; hanya `status`, `cancel_reason`, `cancelled_at`,
  dan `updated_at` yang berubah.
- `revalidatePath()` dipanggil untuk daftar dan detail agar cache tidak menyajikan
  status lama setelah pembatalan.

### 11.7 Tombol pembatalan di halaman detail

`src/components/patient/CancelAppointmentButton.tsx` (Client Component) memanggil
`appointmentCancelAction` lewat `useFormState`; tombol submit terpisah memakai
`useFormStatus()` untuk `disabled={pending}`.

Hal yang menentukan bentuk komponennya:

- **Komponen selalu di-mount, tombolnya yang bersyarat.** Kalau seluruh komponen
  hanya dirender saat `status === 'terdaftar'`, `revalidatePath()` akan mengubah
  status menjadi `batal` dan React langsung melepas komponen — pesan sukses
  (`state.success`) ikut hilang sebelum sempat terbaca. Jadi halaman selalu
  merender komponen dengan prop `cancellable`, dan komponen menyembunyikan form
  saat `!cancellable || state.success`. Bila tidak ada tombol/pesan, ia
  mengembalikan `null` sehingga tata letak tidak berubah.
- **ID dari server, bukan dari URL klien.** `<input type="hidden" name="id">`
  diisi `a.id` hasil query yang sudah difilter `userId`. Server Action tetap
  memvalidasi ulang dan menyertakan `user_id` di `WHERE`, jadi memalsukan input
  tidak membuka jalur baru.
- **Konfirmasi di sisi klien saja.** `window.confirm()` mencegah submit yang
  tidak disengaja; ia bukan pengaman. Otorisasi tetap milik Server Action.
- **`useFormStatus()` harus berada di komponen anak** dari elemen `<form>`;
  memanggilnya di komponen yang sama dengan `<form>` selalu menghasilkan
  `pending = false`. Karena itu `SubmitButton` dipisah.
- **Tidak ada pesan error baru.** Banner hanya menampilkan `state.error` /
  `state.success` dari action, yang sudah memetakan kegagalan Prisma menjadi
  pesan generik.

### 11.8 Daftar dan ubah status janji temu admin

`src/app/admin/appointments/page.tsx` meniru `Admin\AppointmentController::index()`
dan `Appointment::all()` legacy. Halaman ini menampilkan daftar sekaligus
menjadi inang Server Action ubah status.

- **Filter divalidasi berlapis.** Controller legacy hanya memeriksa regex
  `^\d{4}-\d{2}-\d{2}$`. Regex itu meloloskan `2026-02-31`, yang bila diteruskan ke
  MySQL akan menjadi error — bertentangan dengan syarat "filter tidak valid tidak
  boleh membuat halaman error". Karena itu halaman ini menambahkan
  `isValidDateOnly()` (memeriksa tanggal nyata di kalender) setelah pemeriksaan pola.
- **Filter tidak valid = pesan + daftar penuh**, bukan 400/500. Nilai dibuang
  (`date = ''`), pesan dikumpulkan di array `errors`, dan query berjalan tanpa filter.
- **Urutan sengaja berbeda dari daftar pasien.** Admin: `appointmentDate DESC`,
  `queueNumber ASC` (legacy `ORDER BY a.appointment_date DESC, a.queue_number ASC`).
  Pasien: `DESC, DESC`. Menyalin urutan pasien ke sini akan salah tanpa terlihat.
- **Form filter memakai `method="get"`**, bukan Server Action, karena hanya membaca.
  Yang memakai Server Action adalah form ubah status per baris (`StatusSelect`).
- `isActive` pada dokter/poliklinik/jadwal tidak difilter, sama seperti daftar pasien,
  supaya riwayat tetap terbaca setelah data master dinonaktifkan.

**Server Action ubah status (`appointmentStatusAction`)**

Port `legacy/app/Services/AppointmentService.php::updateStatusByAdmin()`.

- `requireAdmin()` dipanggil **di dalam** action, bukan hanya di halaman. Guard di
  level page saja tidak cukup karena endpoint action dapat dipanggil langsung.
- ID divalidasi berlapis: regex `^\d+$`, lalu `Number.isSafeInteger`, lalu `> 0`.
  Semua kegagalan → `Janji temu tidak ditemukan.` Status divalidasi
  `appointmentStatusSchema`. Input di-`trim()` sebelum divalidasi, sehingga
  `"  selesai  "` sah — perilaku ini disengaja dan diuji (C4b).
- **Transaksi + penguncian berurutan:** `SELECT ... FROM appointments WHERE id = ?
  FOR UPDATE` (kunci 1), lalu `SELECT ... FROM doctor_schedules WHERE id = ?
  FOR UPDATE` (kunci 2). Legacy mengunci hasil JOIN sekaligus; di sini dipisah agar
  urutannya eksplisit. Transaksi ini **tidak pernah** mengunci `doctors`, sehingga
  tidak membentuk siklus dengan jalur pendaftaran pasien (jadwal → dokter).
- **Pemeriksaan kuota ada di dalam transaksi yang sama**, setelah kedua baris
  terkunci. Dua request bersamaan yang berebut slot terakhir jadi terserialisasi:
  request kedua menunggu commit pertama, lalu melihat hitungan terbaru. Diuji
  dengan 4 request paralel pada `quota = 1` → tepat 1 sukses (B4).
- Kuota menghitung status `terdaftar` + `selesai` pada `schedule_id` dan
  `appointment_date` yang sama, dengan `id <> ?` agar baris yang sedang diubah
  tidak menghitung dirinya sendiri.
- **No-op** (`status` lama = `status` baru) mengembalikan sukses tanpa UPDATE, jadi
  `updated_at` tetap. Pada status `batal`, no-op juga tidak menimpa `cancel_reason`.
- `cancelled_at` dan `updated_at` memakai `NOW()` milik database, bukan waktu Node,
  konsisten dengan pembatalan pasien (6B.1).
- `revalidatePath()` dipanggil untuk `/admin/appointments`, `/patient/appointments`,
  dan `/patient/appointments/{id}`.
- Error bisnis (`BusinessError`) ditampilkan apa adanya; `P2034`/`P2028`
  (deadlock/lock wait) dipetakan ke pesan "sedang diproses"; error lain hanya
  di-log dan diganti pesan generik agar detail database tidak bocor.
- `appointment_date` diformat `new Date(...).toISOString().slice(0,10)` agar menjadi
  literal `'YYYY-MM-DD'` yang aman dibandingkan dengan kolom DATE (lihat §11.1/§11.9).

### 11.9 Format kolom DATETIME (`created_at`, `cancelled_at`)

`formatDateTime()` di `src/lib/utils.ts` memakai **getter UTC**, bukan lokal.
Alasannya berbeda dari `@db.Date`: kolom MySQL `DATETIME` tidak menyimpan zona
waktu, dan driver mengembalikannya sebagai `Date` berlabel UTC dengan jam yang
sama seperti tersimpan. Getter lokal akan menambah offset server (WIB +7) dan
menampilkan jam yang lebih maju — terverifikasi: `2026-12-12 21:47:06` di MySQL
tampil `04:47` bila memakai getter lokal, dan `21:47` bila memakai getter UTC.

### 11.10 Dashboard rekap admin (`src/lib/dashboard.ts`)

Port `legacy/app/Controllers/Admin/DashboardController.php::index()` +
`legacy/views/admin/dashboard.php`.

- **Query statistik dipisah dari halaman**, mengikuti preseden `src/lib/appointments.ts`.
  `fetchDashboardStats()` hanya membaca (tanpa transaksi, tanpa `FOR UPDATE`), sehingga
  angka dapat dibandingkan langsung dengan query SQL pembanding saat pengujian.
- **Empat statistik legacy dipertahankan apa adanya**, termasuk keanehannya:
  `patients` memakai `role = 'patient'` **tanpa** filter `is_active` (pasien nonaktif tetap
  dihitung), dan `doctors` **tidak** memeriksa status polikliniknya. Menambahkan filter
  "yang terlihat lebih benar" akan mengubah angka legacy.
- **Tambahan SPEC §4.6** hanya tiga hal yang memang tertulis: jumlah jadwal praktik,
  jumlah janji temu, dan ringkasan status (`groupBy('status')`). Status asing diabaikan —
  hanya `terdaftar`/`selesai`/`batal` yang dirender.
- **Tanggal "hari ini" tidak memakai `CURDATE()`.** Legacy bergantung pada zona sesi MySQL
  (zona OS). Di sini `jakartaDateOnly()` memakai `Intl.DateTimeFormat` dengan
  `timeZone: 'Asia/Jakarta'` eksplisit dan `formatToParts`, lalu hasilnya dibandingkan
  sebagai **literal `'YYYY-MM-DD'`** lewat template Prisma (`appointment_date = ${todayDate}`)
  sehingga nilainya di-bind sebagai parameter, bukan disisipkan ke SQL.
  - Getter lokal (`getFullYear()` dkk.) sengaja tidak dipakai: di mesin/container berzona
    UTC, pukul 00:00–06:59 WIB akan menghasilkan tanggal kemarin.
  - Objek `Date` tidak pernah dibandingkan dengan kolom `@db.Date` (lihat §11.1) agar tidak
    bergeser satu hari akibat konversi zona waktu driver.
  - Perilaku batas hari diuji pada `16:59:59Z` → tanggal lama dan `17:00:00Z` → tanggal baru,
    termasuk pergantian bulan dan tahun.
- `COUNT(*)` dari `$queryRaw` kembali sebagai `BigInt`, jadi selalu dibungkus `Number(...)`.
- Halaman tetap **dinamis** karena `requireAdmin()` membaca cookie sesi; build menandainya
  `ƒ` dan perubahan data langsung terlihat tanpa `revalidatePath()` (diuji G1).

### 11.11 Error Boundary (`src/app/error.tsx`, `src/app/global-error.tsx`)

Dua file baru pada Tahap 8E. Keduanya **hanya mengatur tampilan**; tidak ada logika
bisnis, auth, atau session yang berubah.

- **`src/app/error.tsx` (level segmen).** Menangkap error yang dilempar di dalam segmen
  halaman di bawah root layout, sehingga navbar/footer tetap tampil. Konsekuensi praktisnya:
  pengguna tidak kehilangan navigasi saat satu halaman gagal.
- **`src/app/global-error.tsx` (level root).** Hanya aktif bila root layout sendiri gagal.
  Karena layout belum dirender, file ini menyediakan `<html>`/`<body>` sendiri dan memakai
  **inline style** (tidak bergantung pada Tailwind yang diimpor layout).
- **Keduanya `'use client'`** dan menerima `{ error, reset }` sesuai kontrak Next.js.
  Tombol "Coba Lagi" memanggil `reset()` — mekanisme resmi Next.js untuk merender ulang
  segmen tanpa reload penuh. Tombol sekunder memakai `<a href="/">` biasa (bukan
  `useRouter`) agar tidak menambah dependensi router di dalam boundary.
- **Yang ditampilkan hanya pesan umum Bahasa Indonesia.** Tidak ada `error.message`,
  `error.stack`, nama tabel, pesan Prisma, atau path file. Yang dirender hanya
  `error.digest` sebagai "Kode laporan" — digest adalah hash buram yang juga tercatat di
  log server, sehingga keluhan pengguna bisa dicocokkan tanpa membocorkan detail.
- **Error tidak ditelan.** `useEffect` memanggil `console.error` beserta objek error.
  Di sisi server Next.js tetap mencetak stack trace lengkap ke log server (terbukti pada
  uji 8E), jadi masalah teknis tetap terlihat oleh operator.
- **Tidak ada `try/catch` baru** di mana pun dalam tahap ini, sehingga `redirect()` dan
  `notFound()` tidak tertangkap. Keduanya adalah sinyal khusus Next.js, bukan error biasa;
  boundary ini tidak pernah menerimanya. Dibuktikan lewat pengujian (lihat §13.4).

## 12. Hubungan `legacy/` dengan Implementasi Next.js

- `legacy/app/routes.php` = sumber kebenaran daftar URL.
- `legacy/app/Services/*` dan `legacy/app/Models/*` = sumber aturan bisnis/data.
- `legacy/database/schema.sql` & `seed.sql` = referensi struktur/data awal.
- `legacy/views/*` = referensi alur UI lama.
- Folder `legacy/` **tidak boleh dihapus** selama migrasi berjalan.

## 13. Cara Menjalankan dan Menguji

### 13.1 Prasyarat
- Node.js/npm terpasang.
- MySQL Laragon berjalan dengan database `klinik_db`.
- File `.env` berisi `DATABASE_URL` yang valid.

### 13.2 Menjalankan

```bash
npm install
npx prisma generate
npm run dev
```

Akses: `http://localhost:3000`.

### 13.3 Pemeriksaan Teknis

```bash
npx prisma validate
npx prisma generate
npx tsc --noEmit
npm run build
```

### 13.4 Pengujian Manual yang Sudah Terbukti (Sesi Sebelumnya)
- Login/register halaman merespons 200.
- Register + login menghasilkan redirect 303 dan session cookie.
- Guard: tanpa cookie ke route terlindungi → redirect `/login`; pasien akses admin dashboard → redirect `/patient/appointments`.
- CRUD Poliklinik dapat diakses admin dan data seed tampil.
- CRUD Dokter: 23/23 skenario HTTP PASS (dua run berturut-turut).
- CRUD Jadwal Praktik: 27/27 skenario HTTP PASS (tiga run berturut-turut), termasuk uji anti-bentrok jadwal dan uji keamanan Server Action.
- Pendaftaran janji temu pasien (form + validasi): 24/24 skenario HTTP PASS (tiga run berturut-turut), termasuk guard peran, penyaringan jadwal/dokter/poliklinik nonaktif, tanggal mustahil (`2026-02-31`), tanggal lampau, dan kepastian **tidak ada INSERT** (jumlah `appointments` tetap 2).
- Helper kuota/antrean/booking code: 12/12 skenario read-only PASS (tiga run berturut-turut). Termasuk status `selesai` dihitung kuota, `batal` tidak, `batal` tetap memakai nomor antrean, nomor dimulai dari 1, format `APT-20261221-D1-0003`, dan verifikasi sidik jari tabel `appointments` identik sebelum/sesudah (2 baris, tidak berubah).
- Penyimpanan janji temu transaksional: 21/21 skenario HTTP PASS (tiga run berturut-turut). Mencakup guard peran/tanpa-login, penolakan jadwal/dokter/poliklinik nonaktif, hari tidak cocok, tanggal lampau, duplikat, kuota penuh, urutan antrean lintas jadwal dokter sama, rollback saat INSERT gagal (jumlah baris tidak berubah, pesan aman), dua request paralel tidak menghasilkan antrean ganda, empat request paralel terhadap kuota 3 menghasilkan tepat 3 sukses, dan sidik jari dua baris seed identik sebelum/sesudah.
- Daftar janji temu pasien: 14/14 skenario HTTP PASS (tiga run berturut-turut). Mencakup isolasi kepemilikan antar akun, janji lampau tetap tampil, tampilan tetap muncul saat dokter/poliklinik/jadwal dinonaktifkan, ketiga status dengan badge berbeda, tanggal+dari-hari+durasi jam benar, empty state, target tombol pendaftaran, urutan `tanggal DESC, antrean DESC`, guard tanpa-login dan admin, serta pemulihan seed (sidik jari janji temu dan status aktif dokter/poliklinik/jadwal identik).
- Detail janji temu pasien: 14/14 skenario HTTP PASS (tiga run berturut-turut). Mencakup pemilik dapat membuka, janji akun lain → 404 dengan pesan identik seperti ID tak dikenal, tujuh bentuk ID tidak valid (`abc`, `-1`, `1.5`, `12abc`, `0`, `1e3`, `%201`) semuanya 404, ketiga status dengan badge berbeda, alasan batal hanya muncul saat `batal` + alasan terisi, data terkait nonaktif tetap tampil, `formatDateTime` sesuai nilai tersimpan tanpa pergeseran +7 jam, admin → `/admin/dashboard`, tanpa login → `/login`, dan seed utuh.

- Badge status bersama: 9/9 skenario HTTP PASS (tiga run berturut-turut) untuk label/warna ketiga status di daftar (`sm`) dan detail (`md`), ukuran kelas yang tepat di tiap halaman, guard/kepemilikan/validasi ID tidak berubah, isolasi daftar antar akun, serta seed utuh. Fallback status tak dikenal diverifikasi terpisah dengan route sementara: nilai asing menghasilkan `bg-gray-100 text-gray-700` dan label apa adanya tanpa error.

- Tautan Detail pada daftar: 10/10 skenario HTTP PASS (tiga run berturut-turut). Mencakup keberadaan satu tautan per baris, kecocokan `id` tautan dengan barisnya (tidak tertukar), tautan membuka detail yang benar untuk status `terdaftar`/`selesai`/`batal`, isolasi daftar antar akun, 404 untuk detail akun lain dan lima bentuk ID tidak valid, redirect admin/anonim, kerusakan tampilan (7 kolom header, badge, jam praktik, urutan DESC) tidak terjadi, empty state `colSpan=7` tanpa tautan, dan seed utuh.
- Server Action pembatalan: 16/16 skenario HTTP PASS (tiga run berturut-turut). Mencakup perubahan `terdaftar`→`batal`, `cancel_reason` terisi, `cancelled_at`/`updated_at` bergerak, data lain (booking code, antrean, relasi) tidak berubah, penolakan `selesai` dan `batal`, penolakan akun lain, tujuh bentuk ID tidak valid, admin → `/admin/dashboard`, anonim → `/login`, kuota terpakai berkurang, nomor antrean tidak diterbitkan ulang (pendaftaran baru mendapat `MAX+1`), dua request paralel menghasilkan tepat satu sukses, tidak ada pesan Prisma/SQLSTATE yang bocor, dan seed utuh.
- Daftar janji temu admin (Tahap 7B): 19/19 skenario HTTP PASS (tiga run berturut-turut). Mencakup admin dapat membuka, pasien → `/patient/appointments` dan anonim → `/login`, seluruh janji lintas pasien tampil (termasuk seed), filter tanggal, filter ketiga status sesuai hitungan DB, kombinasi tanggal+status, filter tanggal mustahil (`2026-13-45`, `06-10-2027`) dan status asing (`hilang`, upaya injeksi `' OR 1=1 --`) ditolak dengan pesan lalu diabaikan tanpa error, urutan `date DESC` + `queue ASC` (dua baris tanggal sama membuktikan `ASC`), kolom relasi pasien/poli/dokter/tanggal/jam/antrean/status benar, badge bersama dipakai, form filter `method="get"`, seed tidak berubah, dan fixture bersih di akhir. (Saat itu belum ada form `$ACTION`; form itu baru muncul di Tahap 7C.)
- Ubah status janji temu admin (Tahap 7C): 28/28 skenario HTTP PASS (tiga run berturut-turut). Mencakup enam transisi sah (`terdaftar`↔`selesai`/`batal`, termasuk `selesai`→`terdaftar`) dan dua no-op (status sama tidak menyentuh `updated_at`; no-op `batal` tidak menimpa alasan lama), `cancel_reason` tetap `Dibatalkan oleh admin` + `cancelled_at`/`updated_at` bergerak via `NOW()`, reaktivasi saat kuota tersedia berhasil, saat kuota penuh ditolak dengan pesan kuota, baris yang diubah tidak ikut dihitung (`quota = 1` tetap lolos), empat request paralel pada `quota = 1` menghasilkan tepat satu sukses dan tidak pernah melebihi kuota, pasien ditolak (303 ke `/patient/appointments`), anonim ditolak (307 ke `/login`), tujuh bentuk ID tidak valid ditolak tanpa 500, enam bentuk status palsu ditolak tanpa mengubah data, spasi tepi dinormalkan lalu divalidasi, ID tak dikenal menghasilkan `Janji temu tidak ditemukan.`, booking code/antrean/relasi pasien-dokter-jadwal-poli tidak berubah, `cancel_reason`/`cancelled_at` sesuai status akhir, tidak ada baris terhapus, tidak ada pesan Prisma/SQLSTATE bocor, dan seed (2 janji, 5 user, 3 dokter, 7 jadwal, 3 poli) identik sebelum/sesudah.
- Tombol pembatalan di halaman detail: 18/18 skenario HTTP PASS (tiga run berturut-turut). Mencakup tombol hanya muncul untuk `terdaftar` dan tidak untuk `selesai`/`batal`, tidak ada tombol di daftar, pembatalan lewat form halaman detail berhasil (status, `cancel_reason`, `cancelled_at`), badge berubah menjadi Batal, baris `Alasan Batal` tampil, daftar menampilkan status terbaru, tombol `Kembali` dan detail lain utuh, kegagalan menampilkan pesan aturan bisnis / "tidak ditemukan" tanpa kebocoran Prisma, `useFormStatus` + `disabled={pending}` terpasang, dua request paralel tetap satu sukses, pemilik lain 404, admin → `/admin/dashboard`, anonim → `/login`, dan seed utuh.
- Dashboard rekap admin (Tahap 7E): 25/25 skenario HTTP PASS (tiga run berturut-turut). Mencakup enam kartu + tiga baris ringkasan status tampil dan seluruh angkanya sama dengan query SQL pembanding; kondisi tanpa data hari ini menampilkan `0`; poliklinik/dokter nonaktif tidak dihitung sementara dokter aktif di poli nonaktif tetap dihitung dan pasien nonaktif tetap dihitung; hari ini hanya menghitung `terdaftar`+`selesai` (kemarin/besok dan `batal` tidak); lima instan batas hari WIB (`16:59:59Z` vs `17:00:00Z`, termasuk pergantian bulan/tahun); sumber kode memakai `timeZone` eksplisit tanpa getter lokal dan tanpa objek `Date` pada perbandingan `appointment_date`; pasien → `/patient/appointments` dan anonim → `/login`; halaman dinamis (angka berubah tanpa revalidate); tidak ada pesan Prisma/SQLSTATE bocor; fixture bersih dan seed identik (2 janji, 5 user, 3 dokter, 7 jadwal, 3 poli).
- Keamanan CRUD poliklinik (Tahap 8B): 19/19 skenario HTTP PASS (tiga run berturut-turut). Mencakup admin tetap dapat create/edit/delete; pasien ditolak aksi create (303 → `/patient/appointments`, jumlah baris tidak berubah); cookie `klinik_session` palsu (lolos middleware, sesi tidak sah) tetap ditolak oleh `requireAdmin()` di dalam action create/delete (303 → `/login`, baris sasaran utuh); tanpa cookie sama sekali → middleware 307 `/login`; hapus poliklinik tanpa relasi berhasil; hapus poliklinik yang masih punya dokter ditolak dengan pesan aturan bisnis dan baris tetap ada; ID tidak ditemukan → `Poliklinik tidak ditemukan.`; sembilan bentuk ID tidak valid (`''`, `abc`, `-1`, `1.5`, `12abc`, `0`, `%201`, `1e3`, spasi saja) ditolak tanpa 500; spasi tepi dinormalkan lalu divalidasi; tiga respons error tidak memuat `Prisma`/`SQLSTATE`/`P200x`/stack trace; fixture poliklinik, dokter, dan akun uji bersih di akhir; sidik jari 3 baris poliklinik seed identik dan jumlah tabel kembali ke baseline (3 poli, 3 dokter, 7 jadwal, 2 janji, 5 user).
- Verifikasi status akun pada guard (Tahap 8C): 32/32 skenario HTTP PASS (tiga run berturut-turut). Mencakup tanpa session → `/login`; cookie palsu → `/login`; akun aktif dengan session valid → 200; **akun dinonaktifkan setelah cookie terbit → dashboard dan `/password` sama-sama 307 `/login`, navbar tampil sebagai tamu, login ulang ditolak, dan akses pulih begitu akun diaktifkan lagi** (bukti tidak ada cache lintas request); akun dihapus dari DB → `/login` walau cookie masih ada; admin yang role DB-nya diubah menjadi `patient` langsung kehilangan akses halaman admin **dan** ditolak saat memanggil Server Action admin (303 `/patient/appointments`, jumlah baris tidak berubah); pasien yang role DB-nya diubah menjadi `admin` **tidak** otomatis mendapat akses admin, baru berlaku setelah login ulang (mekanisme resmi), dan hilang lagi saat role dikembalikan; pasien ditolak di kelima halaman admin sekaligus; admin diarahkan keluar dari area pasien; regresi penuh: registrasi, ganti password (password lama salah ditolak + sukses + login dengan password baru), logout, CRUD poliklinik/dokter/jadwal, pendaftaran + daftar + detail + pembatalan janji temu pasien, serta ubah status janji temu admin; tidak ada kebocoran `Prisma`/`SQLSTATE`/stack trace pada respons guard; tidak ada redirect berulang; fixture dan akun uji bersih serta sidik jari seed identik (3 poli, 3 dokter, 7 jadwal, 2 janji, 5 user).
- Validasi `SESSION_SECRET` (Tahap 8D): 8/8 skenario unit PASS. Enam kondisi wajib — tersedia & valid (dipakai apa adanya), tidak tersedia (`SessionConfigError` saat modul dimuat), kosong, hanya spasi, kurang dari 32 karakter (pesan menyebut panjang aktual, bukan nilainya), tepat 32 karakter (diterima) — ditambah pemeriksaan bahwa nilai secret tidak muncul di pesan error/stack untuk empat skenario gagal dan tidak ada nilai fallback saat secret hilang. Bukti tambahan: `npm run build` tanpa berkas `.env.local` **gagal** dengan `SessionConfigError: Konfigurasi SESSION_SECRET tidak ditemukan...` (fail-fast saat build), `.env.local` dipulihkan dengan hash SHA-256 identik, dan build normal lolos tanpa satu pun kemunculan nilai secret di log. Regresi HTTP dengan konfigurasi valid: 9/9 PASS ×3 — login admin/pasien, session terbaca ulang (unseal), tanpa cookie & cookie rusak ditolak, guard peran, registrasi + regenerasi session, ganti password + login dengan password baru, logout, serta akun uji bersih (5 user).
- Error boundary (Tahap 8E): **7/7 PASS ×3** untuk `error.tsx` diuji pada **build produksi** (`next start`) memakai Chrome headless via CDP sehingga eksekusi klien nyata, bukan hanya markup SSR. Mencakup boundary tampil untuk error server component (`/tmp-error-probe` yang sengaja `throw`), judul "Terjadi kesalahan" + tombol "Coba Lagi" + "Kembali ke Beranda", navbar root layout tetap dirender (membuktikan ini boundary level segmen), tujuh penanda kebocoran (`BOOM-8E-CANARY`, `PrismaClient`, `SQLSTATE`, `node_modules`, `.next/server`, frame stack) **tidak satu pun muncul** di DOM, `error.digest` tampil sebagai "Kode laporan" (bukan pesan error), `console.error` tetap terpanggil (error tidak ditelan), klik "Coba Lagi" menambah entri log dan merender ulang segmen (bukti `reset()` benar-benar dieksekusi), dan `/login` tetap normal. **6/6 PASS** untuk `global-error.tsx`, dipicu dengan cookie uji sementara yang membuat root layout `throw`: tampil "Aplikasi gagal dimuat", menyediakan `<html>`/`<body>` sendiri, tanpa navbar (tidak bergantung root layout), tanpa kebocoran detail, `reset()` berjalan, dan aplikasi kembali normal setelah cookie pemicu dihapus. Regresi halaman per peran pada build bersih: **9/9 PASS ×3** — login admin, dashboard admin, login pasien + daftar, detail janji temu, `notFound()` tetap 404 kustom (bukan boundary), anonim → `/login`, guard peran dua arah, beranda & login normal, serta fixture bersih dengan seed identik. Route probe dan pemicu sementara **sudah dihapus**; `src/app/layout.tsx` dipulihkan dengan hash SHA-256 identik dan build akhir kembali ke 18 route.
- Invalidasi session setelah ganti password (Tahap 8F): **17/17 skenario PASS ×3** pada build produksi. Metode multi-perangkat memakai dua jar cookie independen (A dan B) yang masing-masing login terpisah dan menerima seal cookie berbeda — setara dua browser karena iron-session tidak menyimpan state di server. Mencakup: login akun sama di A dan B; keduanya 200 sebelum perubahan; ganti password dari A berhasil (303 `/password?success=1`); **A tetap 200** (session di-regenerasi dengan sidik jari hash baru); **B ditolak di tiga jalur sekaligus** — daftar 307 `/login`, `/password` 307 `/login`, detail janji 307 `/login`; B mendarat di `/login` 200 **tanpa redirect loop**; cookie B juga ditolak di area admin; login dengan password **lama ditolak** dan password **baru berhasil**; logout tetap berfungsi setelah ganti password; **akun lain tidak terpengaruh** (dua session tetap 200, `password_hash` akun lain byte-identik sebelum/sesudah); aturan yang sama berlaku untuk **admin** (perangkat A tetap 200, perangkat B gugur ke `/login`); Server Action ganti password tanpa session ditolak middleware (307 `/login`); cookie B yang sudah gugur tidak bisa memakai Server Action dengan token aksi sah (password baru tetap berlaku, password palsu tidak pernah aktif); user yang belum pernah ganti password tetap normal; fixture bersih dengan seed identik.
- Regresi penuh Tahap 8F: **13/13 PASS ×3**. Mencakup cookie lama tanpa `passwordFingerprint` (seal sah yang dibuat manual untuk `userId` nyata) **ditolak** → membuktikan fail-closed; login admin; dashboard admin; seluruh halaman admin (`polyclinics`, `doctors`, `schedules`, `appointments`) + `/password` 200; registrasi (session baru otomatis membawa sidik jari); guard peran dua arah; daftar & form janji temu pasien; pembuatan janji temu (pesan sukses + baris DB baru); detail + pembatalan janji temu (status `batal`, `cancel_reason` terisi); ubah status janji temu oleh admin; logout; anonim → `/login`; serta fixture bersih dan seed kembali ke baseline (3 poli, 3 dokter, 7 jadwal, 2 janji, 5 user) dengan status janji seed dipulihkan.

### 13.5 Catatan Pengujian
- Jangan klaim fitur belum diuji sebagai "teruji".
- Untuk Server Action via HTTP, perlu mengambil token/action identifier dari HTML form dan mengirim POST multipart dengan header `Origin` yang sesuai.
- Halaman admin memiliki **dua** form (`/logout` di navbar dan form halaman). Saat mengambil metadata `$ACTION_*` untuk pengujian, pilih form yang benar-benar mengandung `$ACTION` — jika tidak, Next.js membalas `Failed to find Server Action` (gejala ini pernah disalahartikan sebagai kerusakan aplikasi).
- **Isi field kredensial harus menimpa, bukan menambah.** Form `/login` yang dirender memuat input tersembunyi bernilai kosong; bila nilai dari skrip uji ditambahkan setelahnya tanpa deduplikasi nama, server menerima `email`/`password` kosong lebih dulu dan membalas `Email wajib diisi`. Kumpulkan field per nama (Map) lalu kirim sekali.
- **Teks konfirmasi `window.confirm()` tidak ada di HTML server-render** karena hidup di bundel klien. Verifikasi dari sumber komponen, atau dari perilaku nyata di browser; jangan menyimpulkan tombol rusak dari ketiadaannya di HTML.
- React menyisipkan komentar `<!-- -->` di antara text node. Normalisasi HTML sebelum mencocokkan teks seperti `08:00 - 12:00` pada tabel.
- Saat membandingkan/mencari kolom TIME, gunakan SQL (`TIME_FORMAT`, literal `'HH:MM:SS'`) — lihat bagian 7.1.
- **Pastikan dulu instance database yang benar.** Di mesin ini ada dua server MySQL: Laragon MySQL 8 (`C:\laragon\data\mysql-8`, isinya kosong) dan XAMPP MariaDB 10.4 (`C:\xampp\mysql\data`, berisi `klinik_db` proyek). Keduanya memakai port 3306, sehingga menyalakan yang salah membuat pengujian berjalan di atas data yang berbeda tanpa error apa pun. Periksa `SELECT VERSION(), @@datadir` sebelum menjalankan suite.
- Dev server: jalankan `npm run dev` (port 3000). Jika port bentrok, hentikan proses lama terlebih dahulu.

## 14. Risiko/Keterbatasan Diketahui

- Seluruh route legacy kini terwakili di Next.js. Daftar janji temu admin, ubah
  statusnya, dan dashboard rekap selesai (Tahap 7B/7C/7E). Yang belum: pagination
  dan pencarian.
- **Dashboard memakai `Asia/Jakarta`, bukan `CURDATE()`.** Ini penyesuaian yang
  disengaja dari legacy. Pada mesin ini keduanya menghasilkan tanggal yang sama
  (zona OS = UTC+7), tetapi bila aplikasi dipasang di server berzona lain, angka
  "Kunjungan Hari Ini" akan mengikuti WIB, bukan zona server. Perilaku ini dipilih
  agar konsisten dengan `APP_TIMEZONE` proyek dan invarian terhadap mesin.
- `docs/setup.md` masih berbasis PHP dan belum diperbarui untuk workflow Next.js.
- **Status akun kini diverifikasi ke database di setiap pemeriksaan guard (Tahap 8C).**
  Konsekuensinya: satu query `users` tambahan per request terlindungi, dan aplikasi
  memerlukan database yang hidup untuk semua route ber-guard. Bila database mati,
  pengguna diarahkan ke `/login` (fail-closed) — bukan diberi akses berdasarkan
  cookie lama. Konsekuensi lain: kenaikan role di database **tidak** langsung berlaku
  bagi sesi yang sedang aktif; pengguna harus login ulang. Ini disengaja agar cookie
  lama tidak bisa menjadi jalur eskalasi hak istimewa.
- Middleware hanya memeriksa keberadaan cookie, sehingga akun nonaktif masih bisa
  melewati middleware; penolakan sesungguhnya terjadi di guard server-side.
  Route yang **tidak** memakai guard (mis. beranda `/`) akan tampil seperti halaman
  tamu bagi akun nonaktif, bukan menampilkan data akun.
- `.gitignore` mengabaikan `.env` tetapi belum eksplisit menyertakan `.env.local` (perlu diverifikasi kebijakan repo).
- **`SESSION_SECRET` kini divalidasi saat modul dimuat (Tahap 8D).** Konsekuensi:
  konfigurasi yang salah membuat `next build`/`next start` gagal dengan
  `SessionConfigError` — ini disengaja (fail-fast), bukan regresi. Rotasi secret
  tetap manual; mengganti nilainya akan membatalkan semua session yang sedang aktif.
- Berkas `.env.example` belum tersedia, sehingga variabel wajib (`SESSION_SECRET`,
  `DATABASE_URL`, `APP_BASE_URL`) belum punya templat resmi. Dokumentasi hanya
  menyebut nama dan persyaratannya, tidak pernah nilainya.
- Penanganan CSRF pada form aktual perlu diverifikasi konsistensinya dengan helper `src/lib/csrf.ts`.
- **Error boundary menyembunyikan detail dari pengguna, bukan dari operator (Tahap 8E).**
  Stack trace tetap dicetak Next.js ke log server dan `console.error` di boundary mencatat
  error beserta `digest`; yang tidak tampil adalah pesan internal di UI. Konsekuensi:
  diagnosis insiden tetap bergantung pada akses log server dan kecocokan kode laporan.
- **Boundary tidak mencegah error, hanya memperbaiki tampilannya.** Halaman yang gagal
  tetap gagal saat "Coba Lagi" ditekan bila penyebabnya persisten (mis. database mati).
  Ini perilaku yang benar, tetapi bukan pengganti penanganan error di sumbernya.
- **`global-error.tsx` memakai inline style.** Bila tema berubah, gaya halaman ini harus
  diperbarui manual karena ia tidak boleh bergantung pada CSS root layout.
- **`.next/types` bisa menyimpan tipe rute yang sudah dihapus.** Setelah menghapus route
  uji, `tsc --noEmit` sempat gagal sampai `next build` meregenerasi direktori tersebut —
  urutkan build sebelum pemeriksaan tipe saat menghapus route.
- **Invalidasi session 8F bergantung pada `password_hash`** (`src/lib/session-fingerprint.ts`).
  Konsekuensi yang perlu diketahui:
  - Siapa pun yang mengubah `users.password_hash` di luar alur resmi (mis. import SQL
    atau seed ulang) akan memutus **semua** session user tersebut. Ini sesuai harapan,
    tetapi perlu diingat saat operasi pemeliharaan data.
  - Password yang "di-set ulang" lewat SQL dengan hash identik byte-per-byte tidak akan
    memutus session (hash tidak berubah). Untuk pemulihan akun, set hash baru.
  - Session yang terbit **sebelum** deploy 8F tidak memuat sidik jari dan langsung
    ditolak. Pengguna perlu login sekali lagi setelah deploy; ini disengaja.
  - `SESSION_SECRET` kini juga menjadi kunci HMAC sidik jari. Mengganti secret
    membatalkan seluruh session — sama seperti sebelumnya, tetapi sekarang alasannya
    ada dua (kunci enkripsi cookie **dan** kunci sidik jari).
- **Biaya per request tidak bertambah.** Kolom `password_hash` diambil pada query `users`
  yang memang sudah dijalankan guard sejak 8C, jadi tidak ada query tambahan — hanya
  perhitungan HMAC-SHA256 di memori.
- Logika transaksi/lock antrean sudah diporting ke Next.js (Tahap 4) dan terbukti
  tidak menghasilkan antrean ganda pada uji paralel. **Cakupan lock:** kunci pertama
  dilakukan pada baris `doctor_schedules` (jadwal terpilih); kunci kedua adalah query
  `JOIN doctors` + `polyclinics` dengan `SELECT ... FOR UPDATE`, yang **turut mengunci
  baris dokter dan baris poliklinik terkait**. Dengan demikian pendaftaran untuk dokter
  yang sama terserialisasi termasuk lintas jadwal pada tanggal yang sama, dan status
  aktif dokter maupun poliklinik tidak dapat diubah selama transaksi pendaftaran masih
  memegang lock — perubahan oleh admin akan **menunggu** sampai transaksi pendaftaran
  selesai, bukan langsung mengubah baris yang sedang terkunci. Konsekuensi lain:
  pendaftaran dokter yang sama pada tanggal **berbeda** juga ikut mengantre (sedikit
  lebih lambat, tetapi aman).
- Isolasi transaksi memakai default MySQL (REPEATABLE READ). Perlindungan utama
  adalah lock baris di atas, bukan tingkat isolasi.
- Kuota pada dropdown masih menampilkan kuota **total**, belum sisa kuota per tanggal (sama seperti legacy).
- Anti-bentrok jadwal divalidasi di level aplikasi (bukan constraint database), sehingga dua request bersamaan secara teori masih bisa lolos bersamaan. Risiko rendah karena hanya admin yang menulis jadwal.
- Belum ada pagination/filter pada daftar jadwal maupun daftar dokter.
