import { getIronSession, IronSession, SessionOptions } from 'iron-session'
import { cookies } from 'next/headers'
import { sessionSecret } from './session-secret'

/**
 * Session kustom berbasis iron-session (cookie terenkripsi dan ditandatangani),
 * menggantikan PHP `$_SESSION` dengan pendekatan yang aman untuk Next.js.
 *
 * `sessionSecret` sudah divalidasi saat modul `./session-secret` dimuat: wajib
 * ada, tidak kosong, dan minimal 32 karakter. Tidak ada nilai fallback —
 * konfigurasi yang salah menggagalkan aplikasi lebih awal.
 */
export const sessionOptions: SessionOptions = {
  password: sessionSecret,
  cookieName: 'klinik_session',
  ttl: 60 * 60 * 24, // 24 jam
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  },
}

export interface SessionData {
  userId?: number
  userName?: string
  userEmail?: string
  role?: 'admin' | 'patient'
  csrfToken?: string
  /**
   * Sidik jari `password_hash` saat session diterbitkan.
   * Perangkat lain yang memegang cookie lama tidak memiliki nilai ini yang
   * cocok setelah password diganti, sehingga otomatis kehilangan akses.
   */
  passwordFingerprint?: string
}

/** Ambil session dari cookie (hanya di server). */
export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies()
  return getIronSession<SessionData>(cookieStore, sessionOptions)
}

/**
 * Rotasi session saat login (mencegah session fixation).
 * Data lama dihapus, lalu data user baru disimpan ke seal cookie baru.
 */
export async function regenerateSession(data: SessionData): Promise<void> {
  // Hancurkan session lama (cookie dikosongkan).
  const oldSession = await getSession()
  oldSession.destroy()

  // Ambil session baru dari cookie store yang sudah dikosongkan,
  // lalu tulis data user baru ke cookie yang baru.
  const freshSession = await getSession()
  Object.assign(freshSession, data)
  await freshSession.save()
}