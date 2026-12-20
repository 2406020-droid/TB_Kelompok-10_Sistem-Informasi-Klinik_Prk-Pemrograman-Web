'use server'

import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requirePatient } from '@/lib/guards'
import { appointmentSchema, firstError } from '@/lib/validators'
import { dayName, dayOfWeekFromDate, dateToDb, dbToTime, today } from '@/lib/utils'
import { buildBookingCode, countQuotaUsed, nextQueueNumber } from '@/lib/appointments'

export type AppointmentFormState = {
  error?: string
  success?: string
}

/** Satu pilihan pada dropdown jadwal praktik. */
export type ScheduleOption = {
  id: number
  label: string
  dayOfWeek: number
  dayName: string
}

/**
 * Daftar jadwal praktik yang boleh dipilih pasien.
 *
 * Mengikuti legacy `DoctorSchedule::active()`: hanya jadwal aktif yang
 * dokternya aktif DAN polikliniknya aktif. Urutan juga sama:
 * hari, jam mulai, lalu nama dokter.
 */
export async function fetchActiveSchedules(): Promise<ScheduleOption[]> {
  await requirePatient()

  const schedules = await prisma.doctorSchedule.findMany({
    where: {
      isActive: true,
      doctor: { isActive: true, polyclinic: { isActive: true } },
    },
    orderBy: [
      { dayOfWeek: 'asc' },
      { startTime: 'asc' },
      { doctor: { name: 'asc' } },
    ],
    select: {
      id: true,
      dayOfWeek: true,
      startTime: true,
      endTime: true,
      quota: true,
      doctor: { select: { name: true, polyclinic: { select: { name: true } } } },
    },
  })

  return schedules.map((s) => {
    const start = dbToTime(s.startTime)
    const end = dbToTime(s.endTime)
    const day = dayName(s.dayOfWeek)

    return {
      id: s.id,
      // Label gabungan seperti legacy: "Poli - Dokter | Hari Jam-Jam (Kuota N)"
      label: `${s.doctor.polyclinic.name} - ${s.doctor.name} | ${day} ${start}-${end} (Kuota ${s.quota})`,
      dayOfWeek: s.dayOfWeek,
      dayName: day,
    }
  })
}

/**
 * Error aturan bisnis yang aman ditampilkan apa adanya kepada pasien.
 * Dipakai untuk membedakan penolakan bisnis (mis. kuota penuh) dari
 * kegagalan teknis (mis. koneksi database terputus).
 */
class BusinessError extends Error {}

const DUPLICATE_MESSAGE =
  'Anda sudah memiliki janji aktif untuk dokter ini pada tanggal tersebut.'
const QUOTA_FULL_MESSAGE =
  'Kuota jadwal pada tanggal ini sudah penuh. Silakan pilih jadwal/tanggal lain.'
const QUEUE_CONFLICT_MESSAGE =
  'Nomor antrean bentrok karena pendaftaran bersamaan. Silakan coba lagi.'
const GENERIC_SAVE_ERROR =
  'Janji temu gagal disimpan. Silakan coba lagi.'

/**
 * Deteksi apakah kegagalan berasal dari constraint antrean
 * (`uq_appointments_doctor_date_queue`). Prisma kadang menyertakan
 * `meta.target`, kadang tidak; bila tidak dapat dipastikan, pemanggil memakai
 * pesan konflik umum.
 */
function isQueueConflict(e: Prisma.PrismaClientKnownRequestError): boolean | null {
  if (e.code !== 'P2002') return null

  const target = e.meta?.target
  const parts = Array.isArray(target)
    ? target.map((t) => String(t))
    : target
      ? [String(target)]
      : []

  if (!parts.length) return null

  const joined = parts.join(',').toLowerCase()
  const hasQueueParts =
    joined.includes('queue_number') ||
    joined.includes('queue') ||
    (joined.includes('doctor') && joined.includes('date'))

  // Bila yang disebut hanya booking_code, ini bukan konflik antrean.
  if (!hasQueueParts && joined.includes('booking_code')) return false
  return hasQueueParts ? true : null
}

/**
 * Simpan pendaftaran janji temu.
 *
 * Alur mengikuti `legacy/app/Services/AppointmentService.php::create()`:
 * validasi input → transaksi → kunci baris → validasi ulang data jadwal dan
 * relasinya → cek duplikat → cek kuota → hitung antrean → INSERT.
 *
 * Catatan penguncian: antrean berderet per (`doctor_id`, `appointment_date`),
 * bukan per jadwal. Karena itu baris dokter ikut dikunci agar dua jadwal
 * berbeda milik dokter yang sama pada tanggal yang sama tetap terserialisasi.
 * Urutan kunci selalu `doctor_schedules` lebih dulu, lalu `doctors`.
 */
export async function appointmentCreateAction(
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  // Guard wajib di level Server Action, bukan hanya di halaman.
  const user = await requirePatient()

  const raw = {
    schedule_id: formData.get('schedule_id') ?? '',
    appointment_date: String(formData.get('appointment_date') ?? '').trim(),
    complaint: String(formData.get('complaint') ?? '').trim(),
  }

  // Validasi bentuk input.
  const parsed = appointmentSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }

  const { schedule_id, appointment_date } = parsed.data
  const complaint = parsed.data.complaint?.trim() ? parsed.data.complaint.trim() : null

  // Tanggal tidak boleh di masa lalu. Perbandingan string aman karena keduanya
  // berformat YYYY-MM-DD (urutan leksikografis = kronologis).
  if (appointment_date < today()) {
    return { error: 'Tanggal kunjungan tidak boleh di masa lalu.' }
  }

  // Nomor hari dari tanggal, dihitung sekali dan dipakai ulang di transaksi.
  const dayFromDate = dayOfWeekFromDate(appointment_date)
  if (dayFromDate === 0) {
    return { error: 'Tanggal kunjungan tidak valid.' }
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        // Kunci 1: baris jadwal yang dipilih. Membaca doctor_id dari baris yang
        // SUDAH terkunci agar perubahan jadwal oleh admin di antara pembacaan
        // awal dan penguncian tidak membuat kita memakai data dokter yang lama.
        const scheduleRows = await tx.$queryRaw<
          Array<{
            id: bigint | number
            doctor_id: bigint | number
            day_of_week: number
            quota: number
            is_active: number | boolean
          }>
        >`
          SELECT id, doctor_id, day_of_week, quota, is_active
          FROM doctor_schedules
          WHERE id = ${schedule_id}
          FOR UPDATE
        `

        const locked = scheduleRows[0]
        if (!locked) {
          throw new BusinessError('Jadwal praktik tidak ditemukan.')
        }
        if (Number(locked.is_active) !== 1) {
          throw new BusinessError('Jadwal praktik ini sedang tidak aktif.')
        }

        const doctorId = Number(locked.doctor_id)
        const quota = Number(locked.quota)

        // Kunci 2: baris dokter. Menyerialkan seluruh pendaftaran dokter ini
        // pada tanggal apa pun, termasuk lintas jadwal, karena antrean berderet
        // per dokter+tanggal.
        const doctorRows = await tx.$queryRaw<
          Array<{
            id: bigint | number
            polyclinic_id: bigint | number
            is_active: number | boolean
            polyclinic_active: number | boolean
          }>
        >`
          SELECT d.id, d.polyclinic_id, d.is_active, p.is_active AS polyclinic_active
          FROM doctors d
          JOIN polyclinics p ON p.id = d.polyclinic_id
          WHERE d.id = ${doctorId}
          FOR UPDATE
        `

        const doctor = doctorRows[0]
        if (!doctor) {
          throw new BusinessError('Dokter tidak ditemukan atau sedang tidak aktif.')
        }
        if (Number(doctor.is_active) !== 1) {
          throw new BusinessError('Dokter tidak ditemukan atau sedang tidak aktif.')
        }
        if (Number(doctor.polyclinic_active) !== 1) {
          throw new BusinessError('Poliklinik dokter tersebut sedang tidak aktif.')
        }

        const polyclinicId = Number(doctor.polyclinic_id)

        // Validasi ulang terhadap data yang sudah dikunci.
        if (Number(locked.day_of_week) !== dayFromDate) {
          throw new BusinessError(
            'Tanggal kunjungan tidak sesuai hari praktik. Jadwal ini hanya berlaku pada hari ' +
              `${dayName(Number(locked.day_of_week))}.`,
          )
        }

        // Cek duplikat: satu janji aktif per dokter + tanggal. Status
        // 'terdaftar' dan 'selesai' dianggap aktif (legacy
        // `Appointment::hasActiveForUser`). Dijalankan DI DALAM transaksi agar
        // dua request bersamaan tidak sama-sama lolos.
        const duplicateRows = await tx.$queryRaw<Array<{ total: bigint | number }>>`
          SELECT COUNT(*) AS total
          FROM appointments
          WHERE user_id = ${user.id}
            AND doctor_id = ${doctorId}
            AND appointment_date = ${appointment_date}
            AND status IN ('terdaftar', 'selesai')
        `
        if (Number(duplicateRows[0]?.total ?? 0) > 0) {
          throw new BusinessError(DUPLICATE_MESSAGE)
        }

        // Cek kuota dijalankan di dalam transaksi.
        const used = await countQuotaUsed(schedule_id, appointment_date, tx)
        if (used >= quota) {
          throw new BusinessError(QUOTA_FULL_MESSAGE)
        }

        // Nomor antrean berikutnya (dihitung dari semua status, termasuk batal).
        const queueNumber = await nextQueueNumber(doctorId, appointment_date, tx)

        const bookingCode = buildBookingCode(doctorId, appointment_date, queueNumber)

        await tx.appointment.create({
          data: {
            bookingCode,
            userId: user.id,
            doctorId,
            scheduleId: schedule_id,
            polyclinicId,
            // Kolom DATE wajib dibentuk dengan Date.UTC (lihat §11.1).
            appointmentDate: dateToDb(appointment_date),
            queueNumber,
            complaint,
            status: 'terdaftar',
          },
          select: { id: true },
        })

        return { bookingCode, queueNumber }
      },
      // Transaksi memegang lock baris; beri ruang lebih dari default 5 detik
      // agar request yang mengantre tidak putus di tengah jalan.
      { timeout: 15000, maxWait: 10000 },
    )

    return {
      success:
        `Janji temu berhasil dibuat. Kode booking: ${result.bookingCode}. ` +
        `Nomor antrean Anda: #${result.queueNumber}.`,
    }
  } catch (e: unknown) {
    if (e instanceof BusinessError) {
      return { error: e.message }
    }

    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      // Unique constraint: booking_code atau (doctor_id, date, queue_number).
      if (e.code === 'P2002') {
        const queueConflict = isQueueConflict(e)
        // Hanya sebut "antrean" bila penyebabnya dapat dipastikan.
        return { error: queueConflict === false ? GENERIC_SAVE_ERROR : QUEUE_CONFLICT_MESSAGE }
      }
      // Deadlock / lock wait timeout saat pendaftaran bersamaan.
      if (e.code === 'P2034' || e.code === 'P2028') {
        return { error: QUEUE_CONFLICT_MESSAGE }
      }
    }

    // Jangan pernah menampilkan pesan error database mentah ke pasien.
    console.error('[appointmentCreateAction] gagal menyimpan janji temu:', e)
    return { error: GENERIC_SAVE_ERROR }
  }
}
