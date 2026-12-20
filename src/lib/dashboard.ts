/**
 * Query statistik dashboard admin — port dari
 * `legacy/app/Controllers/Admin/DashboardController.php::index()`.
 *
 * File ini sengaja baca-saja: tanpa INSERT/UPDATE/DELETE, transaksi, maupun
 * `SELECT ... FOR UPDATE`. Aturan rinci tiap angka ada di komentar query
 * masing-masing di bawah, mengacu pada SPEC §4.6.
 */

import { prisma } from '@/lib/prisma'

/** Zona waktu acuan dashboard, sesuai `APP_TIMEZONE` proyek. */
const DASHBOARD_TIMEZONE = 'Asia/Jakarta'

export type AppointmentStatusCounts = {
  terdaftar: number
  selesai: number
  batal: number
}

export type DashboardStats = {
  /** Jumlah poliklinik aktif. */
  polyclinics: number
  /** Jumlah dokter aktif. */
  doctors: number
  /** Jumlah akun ber-role patient, termasuk yang nonaktif. */
  patients: number
  /** Jumlah jadwal praktik (seluruh baris). */
  schedules: number
  /** Jumlah seluruh janji temu (semua status, semua tanggal). */
  appointments: number
  /** Kunjungan hari ini: tanggal Asia/Jakarta, status selain `batal`. */
  todayVisits: number
  /** Jumlah janji temu per status. */
  statusCounts: AppointmentStatusCounts
  /** Tanggal kalender Asia/Jakarta yang dipakai statistik "hari ini". */
  todayDate: string
}

/**
 * Tanggal kalender hari ini menurut zona waktu `Asia/Jakarta` dalam `YYYY-MM-DD`.
 *
 * Kenapa tidak memakai `new Date().getFullYear()` dkk.: getter lokal mengikuti
 * zona waktu proses Node (bisa UTC di server/container), sehingga antara pukul
 * 00:00–06:59 WIB tanggalnya bisa tertinggal satu hari. `Intl.DateTimeFormat`
 * dengan `timeZone` eksplisit selalu menghasilkan tanggal WIB, apa pun zona
 * mesinnya.
 *
 * Ini adalah **penyesuaian** dari legacy yang memakai `CURDATE()` MySQL:
 * `CURDATE()` mengikuti zona sesi database (zona OS), bukan `APP_TIMEZONE`.
 * Di sini zona acuannya dibuat eksplisit ke `Asia/Jakarta` agar hasil tidak
 * bergantung pada konfigurasi mesin.
 */
export function jakartaDateOnly(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: DASHBOARD_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)

  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${pick('year')}-${pick('month')}-${pick('day')}`
}

/** Ambil seluruh statistik dashboard dalam satu putaran query paralel. */
export async function fetchDashboardStats(): Promise<DashboardStats> {
  const todayDate = jakartaDateOnly()

  const [
    polyclinics,
    doctors,
    patients,
    schedules,
    appointments,
    todayRows,
    statusRows,
  ] = await Promise.all([
    // Poliklinik aktif.
    prisma.polyclinic.count({ where: { isActive: true } }),
    // Dokter aktif; status polikliniknya tidak ikut diperiksa, sama seperti legacy.
    prisma.doctor.count({ where: { isActive: true } }),
    // Pasien terdaftar; akun nonaktif tetap dihitung (tanpa filter is_active).
    prisma.user.count({ where: { role: 'patient' } }),
    // Rekap jumlah jadwal praktik.
    prisma.doctorSchedule.count(),
    // Rekap jumlah janji temu.
    prisma.appointment.count(),
    // Kunjungan hari ini, dibandingkan sebagai literal 'YYYY-MM-DD' dan bukan
    // objek Date, agar kolom @db.Date tidak bergeser oleh timezone.
    prisma.$queryRaw<Array<{ total: bigint | number }>>`
      SELECT COUNT(*) AS total
      FROM appointments
      WHERE appointment_date = ${todayDate}
        AND status <> 'batal'
    `,
    // Ringkasan status, dikelompokkan di database.
    prisma.appointment.groupBy({ by: ['status'], _count: { _all: true } }),
  ])

  // COUNT(*) MySQL dikembalikan driver sebagai BigInt → ubah ke Number.
  const todayVisits = Number(todayRows[0]?.total ?? 0)

  const statusCounts: AppointmentStatusCounts = { terdaftar: 0, selesai: 0, batal: 0 }
  for (const row of statusRows) {
    const total = Number(row._count._all)
    if (row.status === 'terdaftar') statusCounts.terdaftar = total
    else if (row.status === 'selesai') statusCounts.selesai = total
    else if (row.status === 'batal') statusCounts.batal = total
  }

  return {
    polyclinics,
    doctors,
    patients,
    schedules,
    appointments,
    todayVisits,
    statusCounts,
    todayDate,
  }
}
