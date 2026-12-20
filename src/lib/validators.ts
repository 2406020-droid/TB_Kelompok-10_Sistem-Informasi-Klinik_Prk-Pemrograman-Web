import { z } from 'zod'
import { isValidDateOnly } from './utils'

/**
 * Skema validasi input — mempertahankan aturan bisnis dari PHP asli.
 * Semua pesan error dalam Bahasa Indonesia.
 */

/** Ambil pesan error pertama dari ZodError (Zod 4 pakai `issues`). */
export function firstError(err: z.ZodError): string {
  return err.issues[0]?.message ?? 'Data tidak valid.'
}

// ===== Autentikasi =====

export const loginSchema = z.object({
  email: z.string().min(1, 'Email wajib diisi').email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})

export const registerSchema = z
  .object({
    name: z.string().min(1, 'Nama lengkap wajib diisi').max(100, 'Nama lengkap maksimal 100 karakter'),
    email: z.string().min(1, 'Email wajib diisi').max(150, 'Email maksimal 150 karakter').email('Format email tidak valid'),
    phone: z.string().max(20, 'No. HP maksimal 20 karakter').optional().or(z.literal('')),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    password_confirmation: z.string().min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'Konfirmasi password tidak cocok',
    path: ['password_confirmation'],
  })

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Password lama wajib diisi'),
    new_password: z.string().min(8, 'Password baru minimal 8 karakter'),
    new_password_confirmation: z.string().min(1, 'Konfirmasi password baru wajib diisi'),
  })
  .refine((data) => data.new_password === data.new_password_confirmation, {
    message: 'Konfirmasi password baru tidak cocok',
    path: ['new_password_confirmation'],
  })

// ===== Poliklinik (Admin) =====

export const polyclinicSchema = z.object({
  name: z.string().min(1, 'Nama poliklinik wajib diisi').max(100, 'Nama poliklinik maksimal 100 karakter'),
  description: z.string().max(1000, 'Deskripsi maksimal 1000 karakter').optional().or(z.literal('')),
  is_active: z.coerce.number().min(0).max(1).optional(),
})

// ===== Dokter (Admin) =====

export const doctorSchema = z.object({
  polyclinic_id: z.coerce.number().min(1, 'Poliklinik wajib dipilih'),
  name: z.string().min(1, 'Nama dokter wajib diisi').max(100, 'Nama dokter maksimal 100 karakter'),
  str_number: z.string().max(50, 'Nomor STR maksimal 50 karakter').optional().or(z.literal('')),
  specialization: z.string().max(100, 'Spesialisasi maksimal 100 karakter').optional().or(z.literal('')),
  phone: z.string().max(20, 'No. HP maksimal 20 karakter').optional().or(z.literal('')),
  is_active: z.coerce.number().min(0).max(1).optional(),
})

// ===== Jadwal Praktik (Admin) =====

export const scheduleSchema = z
  .object({
    doctor_id: z.coerce.number().min(1, 'Dokter wajib dipilih'),
    day_of_week: z.coerce.number().min(1, 'Hari wajib dipilih').max(7, 'Hari tidak valid'),
    start_time: z
      .string()
      .min(1, 'Jam mulai wajib diisi')
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam mulai tidak valid (HH:MM)'),
    end_time: z
      .string()
      .min(1, 'Jam selesai wajib diisi')
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam selesai tidak valid (HH:MM)'),
    quota: z.coerce
      .number()
      .int('Kuota harus bilangan bulat')
      .min(1, 'Kuota minimal 1')
      .max(500, 'Kuota maksimal 500'),
    is_active: z.coerce.number().min(0).max(1).optional(),
  })
  .refine((data) => data.end_time > data.start_time, {
    message: 'Jam selesai harus setelah jam mulai',
    path: ['end_time'],
  })

// ===== Janji Temu (Pasien) =====

export const appointmentSchema = z.object({
  schedule_id: z.coerce.number().min(1, 'Jadwal praktik wajib dipilih'),
  appointment_date: z
    .string()
    .min(1, 'Tanggal kunjungan wajib diisi')
    .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), 'Format tanggal tidak valid (YYYY-MM-DD)')
    // Regex saja tidak cukup: 2026-02-31 atau 2026-13-01 lolos pola
    // tetapi bukan tanggal nyata di kalender.
    .refine((v) => isValidDateOnly(v), 'Tanggal kunjungan tidak valid'),
  complaint: z
    .string()
    .trim()
    .max(500, 'Keluhan maksimal 500 karakter')
    .optional()
    .or(z.literal('')),
})

// ===== Status Janji Temu (Admin) =====

export const appointmentStatusSchema = z.object({
  status: z.enum(['terdaftar', 'selesai', 'batal'], {
    message: 'Status tidak valid',
  }),
})