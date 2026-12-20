'use server'

import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { regenerateSession } from '@/lib/session'
import { registerSchema, firstError } from '@/lib/validators'
import { passwordFingerprint } from '@/lib/session-fingerprint'

export type RegisterState = {
  error?: string
}

/**
 * Proses registrasi pasien.
 * Aturan PHP yang dipertahankan:
 * - Email wajib unik (P2002)
 * - Password di-hash dengan bcrypt (kompatibel dengan hash $2y$ lama)
 * - Role selalu "patient"
 * - User langsung login (regenerasi session)
 */
export async function registerAction(
  _prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const raw = {
    name: String(formData.get('name') ?? '').trim(),
    email: String(formData.get('email') ?? '').trim(),
    phone: String(formData.get('phone') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
    password_confirmation: String(formData.get('password_confirmation') ?? ''),
  }

  const parsed = registerSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  })
  if (existing) {
    return { error: 'Email sudah terdaftar.' }
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12)

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      passwordHash,
      role: 'patient',
      isActive: true,
    },
  })

  await regenerateSession({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    role: 'patient',
    passwordFingerprint: passwordFingerprint(user.passwordHash),
  })

  redirect('/patient/appointments')
}
