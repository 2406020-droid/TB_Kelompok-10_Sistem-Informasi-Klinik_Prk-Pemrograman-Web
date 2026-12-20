/**
 * Helper perhitungan janji temu — port dari
 * `legacy/app/Models/Appointment.php` dan `legacy/app/Services/AppointmentService.php`.
 *
 * Semua fungsi di file ini bersifat baca-saja: tidak ada INSERT, UPDATE, DELETE,
 * transaksi, maupun `SELECT ... FOR UPDATE`.
 *
 * Catatan tipe MySQL DATE: kolom `appointments.appointment_date` dipetakan
 * Prisma sebagai DateTime pada tengah malam UTC, sehingga filter berbasis
 * `Date` berisiko bergeser oleh timezone (sama seperti kolom TIME pada modul
 * jadwal). Karena itu seluruh query di sini memakai raw SQL parameterized
 * dengan literal `'YYYY-MM-DD'`.
 */

import type { PrismaClient } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { isValidDateOnly } from '@/lib/utils'

/**
 * Klien minimum yang dibutuhkan helper di file ini.
 *
 * Dipakai agar fungsi yang sama dapat dijalankan dengan `prisma` global
 * (baca-saja) maupun dengan `tx` dari `prisma.$transaction` (di dalam
 * transaksi penyimpanan). Tanpa ini, query helper akan berjalan di luar
 * transaksi sehingga tidak melihat baris yang sudah dikunci.
 */
export type QueryClient = Pick<PrismaClient, '$queryRaw'>

/** Pilih klien transaksi bila diberikan, jika tidak gunakan klien global. */
function db(client?: QueryClient): QueryClient {
  return client ?? prisma
}

/**
 * Pastikan tanggal berbentuk `YYYY-MM-DD` dan benar-benar ada di kalender.
 * Melempar error sebelum query dijalankan agar input tidak pernah dipakai
 * untuk membentuk SQL yang tidak diharapkan.
 */
function assertDateOnly(appointmentDate: string): void {
  if (!isValidDateOnly(appointmentDate)) {
    throw new Error(`Tanggal tidak valid: ${appointmentDate}`)
  }
}

/**
 * Jumlah janji temu yang memakai kuota pada satu jadwal + tanggal.
 *
 * Setara dengan `Appointment::countActiveForSchedule()`: hanya status
 * `terdaftar` dan `selesai` yang dihitung, `batal` tidak.
 */
export async function countQuotaUsed(
  scheduleId: number,
  appointmentDate: string,
  client?: QueryClient,
): Promise<number> {
  assertDateOnly(appointmentDate)

  const rows = await db(client).$queryRaw<Array<{ total: bigint | number }>>`
    SELECT COUNT(*) AS total
    FROM appointments
    WHERE schedule_id = ${scheduleId}
      AND appointment_date = ${appointmentDate}
      AND status IN ('terdaftar', 'selesai')
  `

  // COUNT(*) MySQL dikembalikan driver sebagai BigInt.
  return Number(rows[0]?.total ?? 0)
}

/**
 * Nomor antrean berikutnya untuk satu dokter + tanggal.
 *
 * Setara dengan `Appointment::nextQueueNumber()`: `MAX(queue_number) + 1`
 * dihitung dari semua status (termasuk `batal`) agar nomor yang pernah dipakai
 * tidak diterbitkan ulang dan tidak melanggar
 * `UNIQUE (doctor_id, appointment_date, queue_number)`.
 *
 * Mengembalikan 1 bila belum ada janji temu sama sekali.
 */
export async function nextQueueNumber(
  doctorId: number,
  appointmentDate: string,
  client?: QueryClient,
): Promise<number> {
  assertDateOnly(appointmentDate)

  const rows = await db(client).$queryRaw<Array<{ next_queue: bigint | number | null }>>`
    SELECT COALESCE(MAX(queue_number), 0) + 1 AS next_queue
    FROM appointments
    WHERE doctor_id = ${doctorId}
      AND appointment_date = ${appointmentDate}
  `

  return Number(rows[0]?.next_queue ?? 1)
}

/**
 * Bentuk kode booking: `APT-YYYYMMDD-D{doctorId}-{queue 4 digit}`,
 * mis. `APT-20261221-D1-0003`. Murni pembentukan string, tidak menyimpan apa pun.
 */
export function buildBookingCode(
  doctorId: number,
  appointmentDate: string,
  queueNumber: number,
): string {
  assertDateOnly(appointmentDate)

  const compactDate = appointmentDate.replace(/-/g, '')
  const queue = String(queueNumber).padStart(4, '0')

  return `APT-${compactDate}-D${doctorId}-${queue}`
}
