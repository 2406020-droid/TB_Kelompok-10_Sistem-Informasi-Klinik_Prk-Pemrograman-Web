/**
 * Helper tanggal, waktu, dan status — padanan TypeScript dari
 * `legacy/app/Helpers/date.php` dan `legacy/app/Helpers/functions.php`.
 * Logika sengaja dipertahankan agar konsisten dengan aturan bisnis aplikasi.
 */

// ===== Tanggal & Hari =====

const DAYS: Record<number, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
}

const MONTHS: string[] = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

/**
 * Konversi nomor hari (1=Senin..7=Minggu) ke nama Indonesia.
 */
export function dayName(dayOfWeek: number): string {
  return DAYS[dayOfWeek] ?? '-'
}

/**
 * Parse string tanggal YYYY-MM-DD menjadi Date pada tengah malam UTC.
 *
 * Penting: kolom MySQL DATE dipetakan Prisma sebagai DateTime pada
 * `YYYY-MM-DDT00:00:00.000Z`. Membentuk tanggal dengan `new Date(y, m, d)`
 * (jam lokal) akan menggeser nilai sebesar offset timezone — mis. WIB +7
 * menyimpan tanggal mundur satu hari. Karena itu selalu pakai `Date.UTC`.
 *
 * Mengembalikan `null` bila format salah ATAU tanggalnya tidak nyata
 * (mis. `2026-02-31`, `2026-13-01`) — regex saja tidak cukup.
 */
export function parseDateOnly(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  const date = new Date(Date.UTC(year, month - 1, day))

  // Date.UTC membalikkan tanggal mustahil (31 Feb -> 3 Mar), jadi bandingkan.
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }

  return date
}

/** Apakah string adalah tanggal YYYY-MM-DD yang benar-benar ada di kalender. */
export function isValidDateOnly(value: string): boolean {
  return parseDateOnly(value) !== null
}

/**
 * 'YYYY-MM-DD' -> Date UTC tengah malam, untuk disimpan ke kolom DATE.
 * Melempar error bila tanggal tidak valid (pemanggil wajib sudah validasi).
 */
export function dateToDb(value: string): Date {
  const date = parseDateOnly(value)
  if (date === null) {
    throw new Error(`Tanggal tidak valid: ${value}`)
  }
  return date
}

/**
 * Date dari kolom DATE -> 'YYYY-MM-DD'.
 * Memakai getter UTC agar tidak bergeser oleh timezone server.
 */
export function dbToDate(value: Date): string {
  return value.toISOString().slice(0, 10)
}

/**
 * Ambil nomor hari (1=Senin..7=Minggu) dari string tanggal YYYY-MM-DD.
 * Konvensi mengikuti PHP date('N').
 *
 * Memakai `getUTCDay()` karena tanggal dibentuk pada tengah malam UTC;
 * `getDay()` (lokal) akan menggeser hari pada zona timezone negatif.
 */
export function dayOfWeekFromDate(date: string): number {
  const parsed = parseDateOnly(date)
  if (parsed === null) return 0
  const day = parsed.getUTCDay() // 0=Minggu..6=Sabtu
  return day === 0 ? 7 : day
}

/**
 * Format tanggal YYYY-MM-DD ke format Indonesia panjang.
 */
export function formatDate(date: string): string {
  const parsed = parseDateOnly(date)
  if (parsed === null) return date
  return `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`
}

/**
 * Format kolom MySQL DATETIME (`created_at`, `cancelled_at`) menjadi
 * tanggal + jam Bahasa Indonesia, mis. `14 Desember 2026, 10:35`.
 *
 * Kolom DATETIME tidak menyimpan zona waktu. Driver MySQL mengembalikannya
 * sebagai `Date` dengan jam yang sama tetapi berlabel UTC, sehingga getter
 * UTC menghasilkan kembali nilai tersimpan apa adanya. Memakai getter lokal
 * akan menambah offset server (WIB +7) dan menampilkan jam yang lebih maju —
 * pola yang sama dengan `dbToDate()` / `dbToTime()`.
 */
export function formatDateTime(value: Date | null | undefined): string {
  if (!value) return '-'
  const d = String(value.getUTCDate()).padStart(2, '0')
  const month = MONTHS[value.getUTCMonth()]
  const y = value.getUTCFullYear()
  const hh = String(value.getUTCHours()).padStart(2, '0')
  const mm = String(value.getUTCMinutes()).padStart(2, '0')
  return `${d} ${month} ${y}, ${hh}:${mm}`
}

/**
 * Tanggal hari ini dalam format YYYY-MM-DD (timezone lokal server).
 * Setara dengan `date('Y-m-d')` pada PHP legacy.
 */
export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ===== Status Janji Temu =====

type AppointmentStatus = 'terdaftar' | 'selesai' | 'batal'

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  terdaftar: 'Terdaftar',
  selesai: 'Selesai Diperiksa',
  batal: 'Batal',
}

const STATUS_BADGE_CLASS: Record<AppointmentStatus, string> = {
  terdaftar: 'badge-terdaftar',
  selesai: 'badge-selesai',
  batal: 'badge-batal',
}

export function statusLabel(status: string): string {
  return STATUS_LABELS[status as AppointmentStatus] ?? status
}

export function statusBadgeClass(status: string): string {
  return STATUS_BADGE_CLASS[status as AppointmentStatus] ?? 'badge'
}

// ===== Format waktu HH:MM (dari TIME) =====

/**
 * Potong string jam (HH:MM:SS atau HH:MM) menjadi HH:MM untuk tampilan.
 */
export function formatTime(time: string): string {
  return time.slice(0, 5)
}

// ===== Konversi kolom TIME (start_time / end_time) =====

/**
 * 'HH:MM' -> Date UTC epoch untuk disimpan ke kolom TIME.
 *
 * Prisma memetakan kolom MySQL TIME menjadi Date pada tanggal epoch
 * (1970-01-01) dengan jam tersimpan apa adanya di UTC, mis.
 * TIME '08:00:00' -> 1970-01-01T08:00:00.000Z. Karena itu konversi wajib
 * memakai UTC; jam lokal akan menggeser nilai sebesar offset server (WIB +7
 * menjadi 01:00).
 */
export function timeToDb(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map((v) => parseInt(v, 10))
  return new Date(Date.UTC(1970, 0, 1, h || 0, m || 0, 0))
}

/** Date dari kolom TIME -> 'HH:MM' untuk ditampilkan / diisi ke input time. */
export function dbToTime(value: Date): string {
  const h = String(value.getUTCHours()).padStart(2, '0')
  const m = String(value.getUTCMinutes()).padStart(2, '0')
  return `${h}:${m}`
}
