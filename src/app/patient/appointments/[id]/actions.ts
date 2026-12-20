'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requirePatient } from '@/lib/guards'

/**
 * Hasil Server Action pembatalan janji temu.
 *
 * Bentuknya sengaja sama dengan `AppointmentFormState` agar dapat dipakai
 * langsung oleh `useFormState` pada tombol pembatalan.
 */
export type AppointmentCancelState = {
  error?: string
  success?: string
}

/**
 * Error aturan bisnis yang aman ditampilkan apa adanya kepada pasien.
 * Dipakai untuk membedakan penolakan bisnis (mis. status sudah `batal`)
 * dari kegagalan teknis (mis. koneksi database terputus).
 */
class BusinessError extends Error {}

const NOT_FOUND_MESSAGE = 'Janji temu tidak ditemukan.'
const NOT_CANCELLABLE_MESSAGE =
  'Hanya janji dengan status Terdaftar yang dapat dibatalkan.'
const GENERIC_CANCEL_ERROR =
  'Janji temu gagal dibatalkan. Silakan coba lagi.'

/** Alasan baku, sama dengan default `AppointmentService::cancelByPatient()` legacy. */
const CANCEL_REASON = 'Dibatalkan oleh pasien'

/**
 * Batalkan satu janji temu milik pasien yang sedang login.
 *
 * Alur mengikuti `legacy/app/Services/AppointmentService.php::cancelByPatient()`:
 * pemilik + status `terdaftar` diperiksa, lalu status diubah menjadi `batal`.
 *
 * Bedanya, seluruh pemeriksaan dipindahkan ke dalam satu `UPDATE`
 * (compare-and-set) sehingga tidak ada jendela TOCTOU seperti legacy yang
 * membaca dulu lalu menulis tanpa lock. Syarat `user_id` dan
 * `status = 'terdaftar'` ikut di klausa `WHERE`, sehingga janji milik akun lain
 * maupun janji `selesai`/`batal` tidak pernah tersentuh, dan dua request
 * bersamaan hanya menghasilkan satu perubahan.
 *
 * Kuota tidak perlu disesuaikan manual: `countQuotaUsed()` hanya menghitung
 * `terdaftar`/`selesai`, sedangkan `nextQueueNumber()` memakai `MAX()` atas
 * semua status agar nomor antrean yang dibatalkan tidak terbit ulang.
 */
export async function appointmentCancelAction(
  _prev: AppointmentCancelState,
  formData: FormData,
): Promise<AppointmentCancelState> {
  // Guard wajib di level Server Action, bukan hanya di halaman.
  // Admin dialihkan ke dashboard, pengguna tanpa login ke /login.
  const user = await requirePatient()

  const rawId = String(formData.get('id') ?? '').trim()

  // Validasi ketat: hanya digit. `parseInt('12abc')` menghasilkan 12, jadi
  // pola diperiksa lebih dulu sebelum konversi.
  if (!/^\d+$/.test(rawId)) {
    return { error: NOT_FOUND_MESSAGE }
  }

  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: NOT_FOUND_MESSAGE }
  }

  try {
    // Satu UPDATE atomik — semua syarat keamanan ada di klausa WHERE.
    // Query parameterized (tagged template Prisma), bukan string concatenation.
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

    if (affected === 0) {
      // Tidak ada baris berubah. Bedakan "tidak ada/bukan miliknya" dari
      // "status tidak memenuhi syarat" dengan membaca ulang baris milik user.
      const rows = await prisma.$queryRaw<Array<{ status: string }>>`
        SELECT status
          FROM appointments
         WHERE id = ${id}
           AND user_id = ${user.id}
         LIMIT 1
      `

      const current = rows[0]
      if (!current) {
        throw new BusinessError(NOT_FOUND_MESSAGE)
      }
      throw new BusinessError(NOT_CANCELLABLE_MESSAGE)
    }

    // Segarkan daftar dan halaman detail agar status terbaru langsung tampil.
    revalidatePath('/patient/appointments')
    revalidatePath(`/patient/appointments/${id}`)

    return {
      success: 'Janji temu berhasil dibatalkan. Kuota telah dikembalikan.',
    }
  } catch (e: unknown) {
    if (e instanceof BusinessError) {
      return { error: e.message }
    }

    // Jangan pernah menampilkan pesan error database mentah ke pasien.
    console.error('[appointmentCancelAction] gagal membatalkan janji temu:', e)
    return { error: GENERIC_CANCEL_ERROR }
  }
}
