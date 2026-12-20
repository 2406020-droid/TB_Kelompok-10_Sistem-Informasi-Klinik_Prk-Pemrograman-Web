'use server'

import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { changePasswordSchema, firstError } from '@/lib/validators'
import { getSession, regenerateSession } from '@/lib/session'
import { passwordFingerprint, sessionFingerprintMatches } from '@/lib/session-fingerprint'

export type ChangePasswordState = {
  error?: string
}

/**
 * Ganti password untuk user yang sudah login.
 * - Validasi password lama melalui bcrypt compare
 * - Password baru di-hash bcrypt
 * - Session pada perangkat ini di-regenerasi dengan sidik jari password BARU
 * - Session perangkat lain (sidik jari password lama) otomatis ditolak guard
 */
export async function changePasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await getSession()
  const userId = session.userId
  if (!userId) {
    return { error: 'Anda harus login terlebih dahulu.' }
  }

  const raw = {
    current_password: String(formData.get('current_password') ?? '').trim(),
    new_password: String(formData.get('new_password') ?? '').trim(),
    new_password_confirmation: String(formData.get('new_password_confirmation') ?? '').trim(),
  }

  const parsed = changePasswordSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: firstError(parsed.error) }
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  })

  if (!user || !user.isActive) {
    return { error: 'Akun tidak ditemukan atau nonaktif.' }
  }

  // Session yang diterbitkan sebelum password diganti (perangkat lain) tidak
  // boleh dipakai untuk mengganti password lagi. Ini juga menutup kemungkinan
  // action dipanggil langsung dengan cookie lama.
  if (!sessionFingerprintMatches(session.passwordFingerprint, user.passwordHash)) {
    return { error: 'Sesi Anda sudah tidak berlaku. Silakan login kembali.' }
  }

  const valid = await bcrypt.compare(parsed.data.current_password, user.passwordHash)
  if (!valid) {
    return { error: 'Password lama salah.' }
  }

  const newPasswordHash = await bcrypt.hash(parsed.data.new_password, 12)

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newPasswordHash },
  })

  // Regenerasi session perangkat ini dengan sidik jari password BARU, supaya
  // pengguna tetap login di perangkat yang sedang dipakai, sementara session
  // perangkat lain (yang masih memegang sidik jari lama) otomatis gugur.
  await regenerateSession({
    userId: userId,
    userName: user.name,
    userEmail: user.email,
    role: user.role as 'admin' | 'patient',
    passwordFingerprint: passwordFingerprint(newPasswordHash),
  })

  redirect('/password?success=1')
}
