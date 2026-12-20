'use server'

import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/guards'
import { firstError, scheduleSchema } from '@/lib/validators'
import { timeToDb } from '@/lib/utils'

export type ScheduleFormState = {
  error?: string
  success?: string
}

/**
 * GET daftar jadwal lengkap dengan dokter + poliklinik.
 * Urutan mengikuti legacy DoctorSchedule::all().
 */
export async function fetchSchedules() {
  await requireAdmin()
  return await prisma.doctorSchedule.findMany({
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }, { doctor: { name: 'asc' } }],
    include: {
      doctor: { select: { name: true, polyclinic: { select: { name: true } } } },
      _count: { select: { appointments: true } },
    },
  })
}

/**
 * Dokter aktif beserta poliklinik aktif — sama dengan Doctor::active() di legacy.
 * Hanya dokter + poliklinik aktif yang boleh dipilih untuk jadwal baru.
 */
export async function fetchActiveDoctors() {
  await requireAdmin()
  return await prisma.doctor.findMany({
    where: { isActive: true, polyclinic: { isActive: true } },
    orderBy: [{ polyclinic: { name: 'asc' } }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      polyclinic: { select: { name: true } },
    },
  })
}

/**
 * Simpan (create/update) jadwal praktik.
 *
 * Aturan bisnis yang dipertahankan dari legacy ScheduleController:
 * - dokter wajib ada & aktif
 * - hari 1..7, jam selesai > jam mulai, kuota >= 1
 * - kombinasi (dokter, hari, jam mulai, jam selesai) unik
 */
export async function scheduleAction(
  _prev: ScheduleFormState,
  formData: FormData,
): Promise<ScheduleFormState> {
  await requireAdmin()

  const raw = {
    doctor_id: formData.get('doctor_id') ?? '',
    day_of_week: formData.get('day_of_week') ?? '',
    start_time: String(formData.get('start_time') ?? '').trim(),
    end_time: String(formData.get('end_time') ?? '').trim(),
    quota: formData.get('quota') ?? '',
    is_active: formData.get('is_active') ?? false,
  }

  const parsed = scheduleSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }

  const id = formData.get('id') as string | null
  const isUpdate = id !== null && id !== ''
  const scheduleId = isUpdate ? parseInt(id, 10) : null
  if (isUpdate && (scheduleId === null || Number.isNaN(scheduleId))) {
    return { error: 'ID jadwal tidak valid.' }
  }

  // Dokter harus ada dan aktif.
  const doctor = await prisma.doctor.findUnique({
    where: { id: parsed.data.doctor_id },
    select: { id: true, isActive: true, polyclinic: { select: { isActive: true } } },
  })
  if (!doctor) {
    return { error: 'Dokter tidak ditemukan.' }
  }
  if (!doctor.isActive) {
    return { error: 'Dokter tidak aktif. Pilih dokter lain atau aktifkan dokternya terlebih dahulu.' }
  }
  if (!doctor.polyclinic.isActive) {
    return { error: 'Poliklinik dokter tersebut nonaktif. Jadwal tidak dapat disimpan.' }
  }

  const startTime = timeToDb(parsed.data.start_time)
  const endTime = timeToDb(parsed.data.end_time)

  // Cegah jadwal bentrok: sesi dokter yang tumpang tindih pada hari yang sama.
  // Dua sesi dianggap bentrok bila start < sesiLain.end DAN end > sesiLain.start.
  //
  // CATATAN: kolom start_time/end_time bertipe MySQL TIME yang dipetakan Prisma
  // sebagai DateTime. Filter `Date` pada kolom TIME tidak dapat diandalkan
  // (nilai dibandingkan dengan konversi timezone lokal, sehingga bisa salah),
  // jadi perbandingan dilakukan lewat SQL dengan literal 'HH:MM:SS'.
  const overlapRows = await prisma.$queryRawUnsafe<Array<{ id: number; start_label: string; end_label: string }>>(
    `SELECT id,
            TIME_FORMAT(start_time, '%H:%i') AS start_label,
            TIME_FORMAT(end_time, '%H:%i') AS end_label
     FROM doctor_schedules
     WHERE doctor_id = ?
       AND day_of_week = ?
       AND start_time < ?
       AND end_time > ?
       AND id <> ?
     ORDER BY start_time ASC
     LIMIT 1`,
    parsed.data.doctor_id,
    parsed.data.day_of_week,
    `${parsed.data.end_time}:00`,
    `${parsed.data.start_time}:00`,
    isUpdate && scheduleId !== null ? scheduleId : 0,
  )
  const overlapping = overlapRows[0]
  if (overlapping) {
    return {
      error: `Jadwal bentrok dengan sesi dokter yang sudah ada pada jam ${overlapping.start_label}-${overlapping.end_label} di hari yang sama.`,
    }
  }

  const data = {
    doctorId: parsed.data.doctor_id,
    dayOfWeek: parsed.data.day_of_week,
    startTime,
    endTime,
    quota: parsed.data.quota,
    isActive: parsed.data.is_active === 1,
  }

  try {
    if (isUpdate && scheduleId !== null) {
      await prisma.doctorSchedule.update({ where: { id: scheduleId }, data })
    } else {
      await prisma.doctorSchedule.create({ data })
    }
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e) {
      const code = (e as { code: string }).code
      // Unique komposit (doctor_id, day_of_week, start_time, end_time).
      if (code === 'P2002') {
        return { error: 'Jadwal dengan dokter, hari, dan jam yang sama sudah ada.' }
      }
      // Foreign key dokter tidak valid.
      if (code === 'P2003') {
        return { error: 'Dokter tidak valid.' }
      }
      if (code === 'P2025') {
        return { error: 'Jadwal tidak ditemukan.' }
      }
    }
    throw e
  }

  redirect('/admin/schedules')
}

/**
 * Hapus jadwal praktik.
 *
 * FK appointments.schedule_id memakai ON DELETE RESTRICT, tetapi pemeriksaan
 * dilakukan eksplisit di aplikasi agar pesan jelas dan perilaku tidak
 * bergantung pada kode error database. Janji temu tidak pernah dihapus.
 */
export async function scheduleDelete(
  _prev: ScheduleFormState,
  formData: FormData,
): Promise<ScheduleFormState> {
  await requireAdmin()

  const idRaw = String(formData.get('id') ?? '')
  const id = parseInt(idRaw, 10)
  if (!idRaw || Number.isNaN(id)) return { error: 'ID jadwal tidak valid.' }

  const schedule = await prisma.doctorSchedule.findUnique({
    where: { id },
    select: { id: true, _count: { select: { appointments: true } } },
  })
  if (!schedule) return { error: 'Jadwal tidak ditemukan.' }

  if (schedule._count.appointments > 0) {
    const n = schedule._count.appointments
    const word = n === 1 ? '1 janji temu' : `${n} janji temu`
    return {
      error: `Jadwal tidak dapat dihapus karena masih memiliki ${word}. Nonaktifkan saja.`,
    }
  }

  try {
    await prisma.doctorSchedule.delete({ where: { id } })
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e) {
      const code = (e as { code: string }).code
      if (code === 'P2003') {
        return { error: 'Jadwal tidak dapat dihapus karena masih memiliki janji temu. Nonaktifkan saja.' }
      }
      if (code === 'P2025') {
        return { error: 'Jadwal tidak ditemukan.' }
      }
    }
    throw e
  }

  redirect('/admin/schedules')
}
