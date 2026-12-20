'use server'

import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { regenerateSession } from '@/lib/session'
import { passwordFingerprint } from '@/lib/session-fingerprint'
import { loginSchema, firstError } from '@/lib/validators'

export type LoginState = {
  error?: string
}

/**
 * Proses login.
 * Mempertahankan aturan PHP:
 * - Validasi email & password wajib
 * - Cek user aktif
 * - password_verify → bcrypt.compare
 * - Regenerasi session saat login (session fixation)
 * - Redirect admin → /admin/dashboard, patient → /patient/appointments
 */
export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const raw = {
    email: String(formData.get('email') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
  }

  const parsed = loginSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  })

  if (!user || !user.isActive) {
    return { error: 'Email atau password salah, atau akun nonaktif.' }
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash)
  if (!valid) {
    return { error: 'Email atau password salah, atau akun nonaktif.' }
  }

  await regenerateSession({
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    role: user.role as 'admin' | 'patient',
    // Sidik jari password saat ini: dipakai guard untuk mendeteksi password
    // yang diganti dari perangkat lain.
    passwordFingerprint: passwordFingerprint(user.passwordHash),
  })

  if (user.role === 'admin') {
    redirect('/admin/dashboard')
  }
  redirect('/patient/appointments')
}