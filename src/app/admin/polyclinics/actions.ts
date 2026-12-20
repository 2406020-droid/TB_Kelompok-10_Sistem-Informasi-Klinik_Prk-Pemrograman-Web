'use server'

import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/guards'
import { firstError } from '@/lib/validators'
import { z } from 'zod'

export type PolyclinicFormState = {
  error?: string
  success?: string
}

/** Schema validasi input poliklinik (sesuai PHP legacy + Prisma). */
const polyclinicSchema = z.object({
  name: z.string().min(1, 'Nama poliklinik wajib diisi').max(100, 'Nama poliklinik maksimal 100 karakter'),
  description: z.string().max(1000, 'Deskripsi maksimal 1000 karakter').optional().or(z.literal('')),
  is_active: z.coerce.boolean().optional(),
})

/** GET semua poliklinik. */
export async function fetchPolyclinics() {
  return await prisma.polyclinic.findMany({
    orderBy: { name: 'asc' },
  })
}

/**
 * POST create/update polyclinic.
 * Aktifkan redirect ke halaman daftar setelah sukses (mirip PHP header redirect).
 */
export async function polyclinicAction(
  _prev: PolyclinicFormState,
  formData: FormData,
): Promise<PolyclinicFormState> {
  // Guard wajib di level Server Action, bukan hanya di halaman.
  // Pasien dialihkan ke /patient/appointments, anonim ke /login.
  await requireAdmin()

  const raw = {
    name: String(formData.get('name') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
    is_active: formData.get('is_active') ?? false,
  }

  const parsed = polyclinicSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }

  const id = formData.get('id') as string | null
  const isUpdate = id !== null && id !== ''

  const existing = await prisma.polyclinic.findFirst({
    where: { name: parsed.data.name },
  })
  if (isUpdate && existing && existing.id !== parseInt(id)) {
    return { error: 'Nama poliklinik sudah digunakan. Pilih nama lain.' }
  }
  if (!isUpdate && existing) {
    return { error: 'Nama poliklinik sudah digunakan. Pilih nama lain.' }
  }

  if (isUpdate) {
    await prisma.polyclinic.update({
      where: { id: parseInt(id) },
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        isActive: parsed.data.is_active,
      },
    })
  } else {
    await prisma.polyclinic.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description || null,
        isActive: parsed.data.is_active !== false,
      },
    })
  }

  redirect('/admin/polyclinics')
}

/**
 * POST delete polyclinic — cek relasi dokter terlebih dahulu.
 *
 * Aturan bisnis legacy dipertahankan: poliklinik yang masih memiliki dokter
 * tidak boleh dihapus, hanya boleh dinonaktifkan. Pemeriksaan dilakukan di
 * aplikasi agar pesannya jelas, lalu kegagalan database tetap ditangkap
 * sebagai lapisan kedua (mis. balapan dengan request lain).
 */
export async function polyclinicDelete(
  _prev: PolyclinicFormState,
  formData: FormData,
): Promise<PolyclinicFormState> {
  // Guard wajib di level Server Action, bukan hanya di halaman.
  await requireAdmin()

  // Validasi ID ketat: `parseInt('12abc')` menghasilkan 12, jadi pola diperiksa
  // lebih dulu sebelum konversi (pola yang sama dengan modul dokter/jadwal).
  const idRaw = String(formData.get('id') ?? '').trim()
  const id = parseInt(idRaw, 10)
  if (!idRaw || !/^\d+$/.test(idRaw) || Number.isNaN(id) || id <= 0) {
    return { error: 'ID poliklinik tidak valid.' }
  }

  const doctorCount = await prisma.doctor.count({
    where: { polyclinicId: id },
  })
  if (doctorCount > 0) {
    const word = doctorCount === 1 ? '1 dokter' : `${doctorCount} dokter`
    return {
      error: `Poliklinik tidak dapat dihapus karena masih digunakan oleh ${word}. Nonaktifkan melalui menu Edit.`,
    }
  }

  try {
    await prisma.polyclinic.delete({
      where: { id },
    })
  } catch (e: unknown) {
    if (typeof e === 'object' && e !== null && 'code' in e) {
      const code = (e as { code: string }).code
      // Masih ada relasi yang mengacu (mis. janji temu) — jangan hapus paksa.
      if (code === 'P2003') {
        return {
          error:
            'Poliklinik tidak dapat dihapus karena masih memiliki data terkait. Nonaktifkan melalui menu Edit.',
        }
      }
      // Baris sudah tidak ada (dihapus request lain di antara cek dan delete).
      if (code === 'P2025') {
        return { error: 'Poliklinik tidak ditemukan.' }
      }
    }

    // Jangan pernah menampilkan pesan error database mentah ke pengguna.
    console.error('[polyclinicDelete] gagal menghapus poliklinik:', e)
    return { error: 'Poliklinik gagal dihapus. Silakan coba lagi.' }
  }

  redirect('/admin/polyclinics')
}

