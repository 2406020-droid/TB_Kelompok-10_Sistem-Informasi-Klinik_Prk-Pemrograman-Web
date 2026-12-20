'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/guards'
import { appointmentStatusSchema, firstError } from '@/lib/validators'

/**
 * Hasil Server Action ubah status janji temu oleh admin.
 * Bentuknya sama dengan state form lain agar `useFormState` dapat memakainya.
 */
export type AppointmentStatusState = {
  error?: string
  success?: string
}

/**
 * Error aturan bisnis yang aman ditampilkan apa adanya kepada admin.
 * Membedakan penolakan bisnis (kuota penuh, data tidak ada) dari kegagalan
 * teknis (koneksi database putus) yang tidak boleh dibocorkan.
 */
class BusinessError extends Error {}

const NOT_FOUND_MESSAGE = 'Janji temu tidak ditemukan.'
const QUOTA_FULL_MESSAGE =
  'Kuota jadwal pada tanggal ini sudah penuh. Status tidak dapat diubah menjadi aktif.'
const GENERIC_UPDATE_ERROR =
  'Status janji temu gagal diubah. Silakan coba lagi.'

/** Alasan baku saat admin membatalkan, sama dengan `updateStatusByAdmin()` legacy. */
const ADMIN_CANCEL_REASON = 'Dibatalkan oleh admin'

/** Status sah — dipakai juga sebagai tipe sempit setelah validasi Zod. */
type AppointmentStatus = 'terdaftar' | 'selesai' | 'batal'

/**
 * Ubah status satu janji temu oleh admin.
 *
 * Port dari `legacy/app/Services/AppointmentService.php::updateStatusByAdmin()`:
 * perpindahan antar `terdaftar`/`selesai`/`batal` semuanya boleh (termasuk
 * reaktivasi), status sama dianggap no-op sukses, dan `booking_code`,
 * `queue_number`, serta relasi tidak pernah diubah.
 *
 * - `→ batal`: `cancel_reason = 'Dibatalkan oleh admin'`, `cancelled_at = NOW()`.
 * - `batal → terdaftar/selesai`: kuota diperiksa lebih dulu; hitungannya dari
 *   status `terdaftar`+`selesai` dengan baris sendiri dikecualikan (`id <> ?`).
 *
 * Penguncian: legacy mengandalkan `FOR UPDATE` pada JOIN sehingga jadwal ikut
 * terkunci. Di sini penguncian dibuat eksplisit dan berurutan — `appointments`
 * lalu `doctor_schedules` — dan tidak pernah mengunci `doctors` agar tidak
 * menimbulkan deadlock dengan modul lain. Pemeriksaan kuota dilakukan di dalam
 * transaksi yang sama setelah kedua baris terkunci, sehingga dua request yang
 * berebut slot terakhir tidak dapat sama-sama lolos.
 */
export async function appointmentStatusAction(
  _prev: AppointmentStatusState,
  formData: FormData,
): Promise<AppointmentStatusState> {
  // Guard wajib di level Server Action, bukan hanya di halaman.
  // Pasien dialihkan ke /patient/appointments, anonim ke /login.
  await requireAdmin()

  // Validasi ID: hanya digit, aman sebagai integer, dan > 0.
  const rawId = String(formData.get('id') ?? '').trim()
  if (!/^\d+$/.test(rawId)) {
    return { error: NOT_FOUND_MESSAGE }
  }
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id <= 0) {
    return { error: NOT_FOUND_MESSAGE }
  }

  // Validasi status memakai schema yang sudah ada.
  const parsed = appointmentStatusSchema.safeParse({
    status: String(formData.get('status') ?? '').trim(),
  })
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }
  const newStatus: AppointmentStatus = parsed.data.status

  try {
    const outcome = await prisma.$transaction(
      async (tx) => {
        // Kunci 1: baris janji temu. `FOR UPDATE` hanya pada tabel appointments
        // (tanpa JOIN) agar penguncian mudah dibaca dan tidak menyentuh tabel lain.
        const appointmentRows = await tx.$queryRaw<
          Array<{
            id: bigint | number
            schedule_id: bigint | number
            appointment_date: Date | string
            status: string
          }>
        >`
          SELECT id, schedule_id, appointment_date, status
          FROM appointments
          WHERE id = ${id}
          FOR UPDATE
        `

        const appointment = appointmentRows[0]
        if (!appointment) {
          throw new BusinessError(NOT_FOUND_MESSAGE)
        }

        const currentStatus = String(appointment.status)

        // No-op: status sama = sukses tanpa perubahan. Legacy commit lalu
        // return; tidak dianggap kesalahan.
        if (currentStatus === newStatus) {
          return { changed: false as const, currentStatus }
        }

        const scheduleId = Number(appointment.schedule_id)
        // `appointment_date` adalah kolom DATE; driver memberikannya sebagai
        // Date berlabel UTC. `toISOString()` menghasilkan 'YYYY-MM-DD' yang
        // sama persis dengan nilai tersimpan (lihat ARCHITECTURE §11.1/§11.9).
        const appointmentDate = new Date(appointment.appointment_date)
          .toISOString()
          .slice(0, 10)

        // Kunci 2: baris jadwal terkait. Kunci ini membuat hitungan kuota pada
        // jadwal+tanggal ini stabil sampai UPDATE selesai.
        const scheduleRows = await tx.$queryRaw<
          Array<{ id: bigint | number; quota: number }>
        >`
          SELECT id, quota
          FROM doctor_schedules
          WHERE id = ${scheduleId}
          FOR UPDATE
        `

        const schedule = scheduleRows[0]
        if (!schedule) {
          // Data tidak konsisten (FK harusnya mencegah). Perlakukan sebagai
          // kegagalan bisnis, bukan membocorkan error database.
          throw new BusinessError(NOT_FOUND_MESSAGE)
        }
        const quota = Number(schedule.quota)

        // Reaktivasi dari batal perlu cek kuota.
        const reactivating =
          currentStatus === 'batal' &&
          (newStatus === 'terdaftar' || newStatus === 'selesai')

        if (reactivating) {
          // Hitung pemakai kuota pada jadwal+tanggal yang sama, KECUALIKAN
          // baris yang sedang diubah (`id <> ?`) supaya tidak menghitung
          // dirinya sendiri yang masih berstatus batal.
          const usedRows = await tx.$queryRaw<Array<{ total: bigint | number }>>`
            SELECT COUNT(*) AS total
            FROM appointments
            WHERE schedule_id = ${scheduleId}
              AND appointment_date = ${appointmentDate}
              AND status IN ('terdaftar', 'selesai')
              AND id <> ${id}
          `
          const used = Number(usedRows[0]?.total ?? 0)
          if (used >= quota) {
            throw new BusinessError(QUOTA_FULL_MESSAGE)
          }
        }

        // Satu statement, parameterized. `NOW()` = waktu server database,
        // konsisten dengan legacy dan pembatalan oleh pasien.
        if (newStatus === 'batal') {
          await tx.$executeRaw`
            UPDATE appointments
               SET status = 'batal',
                   cancel_reason = ${ADMIN_CANCEL_REASON},
                   cancelled_at = NOW(),
                   updated_at = NOW()
             WHERE id = ${id}
          `
        } else {
          await tx.$executeRaw`
            UPDATE appointments
               SET status = ${newStatus},
                   cancel_reason = NULL,
                   cancelled_at = NULL,
                   updated_at = NOW()
             WHERE id = ${id}
          `
        }

        return { changed: true as const, currentStatus }
      },
      // Transaksi memegang lock baris; beri ruang lebih dari default 5 detik
      // agar request yang mengantre tidak putus di tengah jalan.
      { timeout: 15000, maxWait: 10000 },
    )

    // Segarkan cache halaman terkait. Halaman admin (daftar) selalu, dan
    // halaman pasien ikut disegarkan agar status barunya langsung terlihat.
    revalidatePath('/admin/appointments')
    revalidatePath('/patient/appointments')
    revalidatePath(`/patient/appointments/${id}`)

    if (!outcome.changed) {
      // No-op tetap dilaporkan sebagai sukses, dengan pesan yang jujur.
      return {
        success: 'Status janji temu tidak berubah (sudah berstatus tersebut).',
      }
    }

    return {
      success: `Status janji temu berhasil diubah menjadi "${statusLabelOf(newStatus)}".`,
    }
  } catch (e: unknown) {
    if (e instanceof BusinessError) {
      return { error: e.message }
    }

    // Deadlock / lock wait timeout saat dua admin mengubah bersamaan.
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2034' || e.code === 'P2028') {
        return {
          error:
            'Perubahan status sedang diproses oleh permintaan lain. Silakan coba lagi.',
        }
      }
    }

    // Jangan pernah menampilkan pesan error database mentah ke pengguna.
    console.error('[appointmentStatusAction] gagal mengubah status:', e)
    return { error: GENERIC_UPDATE_ERROR }
  }
}

/** Label status untuk pesan sukses, sama dengan `statusLabel()` legacy. */
function statusLabelOf(status: AppointmentStatus): string {
  switch (status) {
    case 'terdaftar':
      return 'Terdaftar'
    case 'selesai':
      return 'Selesai Diperiksa'
    case 'batal':
      return 'Batal'
  }
}
