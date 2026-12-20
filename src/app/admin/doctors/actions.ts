'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/guards'
import { firstError } from '@/lib/validators'

export type DoctorFormState = {
  error?: string
  success?: string
}

/** Schema validasi input dokter (mengikuti legacy DoctorController). */
const doctorSchema = z.object({
  polyclinic_id: z.coerce.number().int().min(1, 'Poliklinik wajib dipilih.'),
  name: z.string().min(1, 'Nama dokter wajib diisi.').max(100, 'Nama dokter maksimal 100 karakter.'),
  str_number: z.string().max(50, 'Nomor STR maksimal 50 karakter.').optional().or(z.literal('')),
  specialization: z.string().max(100, 'Spesialisasi maksimal 100 karakter.').optional().or(z.literal('')),
  phone: z.string().max(20, 'No. HP maksimal 20 karakter.').optional().or(z.literal('')),
  is_active: z.coerce.boolean().optional(),
})

/** Semua dokter beserta nama polikliniknya, diurutkan berdasarkan nama. */
export async function fetchDoctors() {
  await requireAdmin()
  return await prisma.doctor.findMany({
    orderBy: { name: 'asc' },
    include: { polyclinic: { select: { name: true } } },
  })
}

/**
 * Poliklinik aktif untuk pilihan pada form dokter dan jadwal.
 * Mengikuti `Polyclinic::active()` legacy: hanya `is_active = 1`.
 */
export async function fetchActivePolyclinics() {
  await requireAdmin()
  return await prisma.polyclinic.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })
}

export async function doctorAction(
  _prev: DoctorFormState,
  formData: FormData,
): Promise<DoctorFormState> {
  await requireAdmin()

  const raw = {
    polyclinic_id: formData.get('polyclinic_id') ?? '',
    name: String(formData.get('name') ?? '').trim(),
    str_number: String(formData.get('str_number') ?? '').trim(),
    specialization: String(formData.get('specialization') ?? '').trim(),
    phone: String(formData.get('phone') ?? '').trim(),
    is_active: formData.get('is_active') ?? false,
  }

  const parsed = doctorSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }

  const id = formData.get('id') as string | null
  const isUpdate = id !== null && id !== ''
  const doctorId = isUpdate ? parseInt(id, 10) : null
  if (isUpdate && (doctorId === null || Number.isNaN(doctorId))) {
    return { error: 'ID dokter tidak valid.' }
  }

  // Pastikan poliklinik ada.
  const polyclinic = await prisma.polyclinic.findUnique({
    where: { id: parsed.data.polyclinic_id },
    select: { id: true },
  })
  if (!polyclinic) {
    return { error: 'Poliklinik tidak ditemukan.' }
  }

  // Cek keunikan nomor STR (nullable unique).
  const strNumber = parsed.data.str_number || null
  if (strNumber) {
    const existingStr = await prisma.doctor.findFirst({
      where: { strNumber },
      select: { id: true },
    })
    if (existingStr && (!isUpdate || existingStr.id !== doctorId)) {
      return { error: 'Nomor STR sudah digunakan oleh dokter lain.' }
    }
  }

  const data = {
    polyclinicId: parsed.data.polyclinic_id,
    name: parsed.data.name,
    strNumber,
    specialization: parsed.data.specialization || null,
    phone: parsed.data.phone || null,
    isActive: parsed.data.is_active === true,
  }

  try {
    if (isUpdate && doctorId !== null) {
      await prisma.doctor.update({
        where: { id: doctorId },
        data,
      })
    } else {
      await prisma.doctor.create({
        data,
      })
    }
  } catch (e: unknown) {
    // Jaga-jaga race condition unique constraint (STR).
    if (typeof e === 'object' && e !== null && 'code' in e && (e as { code: string }).code === 'P2002') {
      return { error: 'Nomor STR sudah digunakan oleh dokter lain.' }
    }
    throw e
  }

  redirect('/admin/doctors')
}

/** Hapus dokter — ditolak jika masih punya jadwal atau janji temu (FK). */
export async function doctorDelete(
  _prev: DoctorFormState,
  formData: FormData,
): Promise<DoctorFormState> {
  await requireAdmin()

  const idRaw = String(formData.get('id') ?? '')
  const id = parseInt(idRaw, 10)
  if (!idRaw || Number.isNaN(id)) return { error: 'ID dokter tidak valid.' }

  // Relasi doctor_schedules memakai ON DELETE CASCADE di database.
  // Aturan bisnis legacy melarang hapus dokter yang masih punya jadwal,
  // jadi jadwal harus diperiksa dulu agar tidak ikut terhapus diam-diam.
  const doctor = await prisma.doctor.findUnique({
    where: { id },
    select: { _count: { select: { schedules: true, appointments: true } } },
  })
  if (!doctor) return { error: 'Dokter tidak ditemukan.' }

  if (doctor._count.schedules > 0 || doctor._count.appointments > 0) {
    return {
      error: 'Dokter tidak dapat dihapus karena masih memiliki jadwal atau janji temu. Nonaktifkan saja.',
    }
  }

  try {
    await prisma.doctor.delete({ where: { id } })
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e && (e as { code: string }).code === 'P2003') {
      return {
        error: 'Dokter tidak dapat dihapus karena masih memiliki jadwal atau janji temu. Nonaktifkan saja.',
      }
    }
    // Record not found
    if (typeof e === 'object' && e !== null && 'code' in e && (e as { code: string }).code === 'P2025') {
      return { error: 'Dokter tidak ditemukan.' }
    }
    throw e
  }

  redirect('/admin/doctors')
}
