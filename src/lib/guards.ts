import { cache } from 'react'
import { redirect } from 'next/navigation'
import { prisma } from './prisma'
import { getSession, type SessionData } from './session'
import { sessionFingerprintMatches } from './session-fingerprint'

/**
 * Penjaga route server-side: memastikan user login, akunnya aktif, dan
 * role-nya sesuai. Dipakai di page/layout server component maupun Server
 * Action.
 *
 * Cookie hanya menjadi penanda identitas (userId). Status akun, role, dan
 * sidik jari `password_hash` selalu diverifikasi ulang ke database, sehingga
 * akun nonaktif atau password yang sudah diganti langsung kehilangan akses
 * tanpa menunggu TTL session habis.
 */

export type AuthUser = {
  id: number
  name: string
  email: string
  role: 'admin' | 'patient'
}

/** Normalisasi nilai role apa pun dari session/DB ke union yang dikenal aplikasi. */
function normalizeRole(value: unknown): 'admin' | 'patient' {
  return value === 'admin' ? 'admin' : 'patient'
}

/**
 * Ambil identitas user dari database berdasarkan userId pada session.
 *
 * Mengembalikan `null` bila session tidak memuat userId, user tidak ada atau
 * nonaktif, sidik jari password tidak cocok, atau database gagal diakses
 * (fail-closed).
 *
 * **Role efektif = irisan role session dan role database.** Admin yang di
 * database diturunkan menjadi `patient` langsung kehilangan akses, sedangkan
 * pasien yang dinaikkan menjadi `admin` tidak otomatis mendapat akses sampai
 * login ulang — tidak ada eskalasi hak lewat cookie lama.
 *
 * Hasil di-`cache()` per request agar page dan action pada satu request hanya
 * menghasilkan satu query. Cache tidak bertahan lintas request, sehingga akun
 * yang dinonaktifkan langsung kehilangan akses pada pemeriksaan berikutnya.
 */
const resolveSessionUser = cache(
  async (
    userId: number | undefined,
    sessionRole: 'admin' | 'patient',
    sessionFingerprint: string | undefined,
  ): Promise<AuthUser | null> => {
    if (userId === undefined || userId === null) return null

    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          passwordHash: true,
        },
      })

      // Tidak ditemukan atau nonaktif → tidak boleh melanjutkan akses.
      if (!user || !user.isActive) return null

      // Password sudah diganti setelah session ini diterbitkan → tolak.
      // `passwordHash` hanya dipakai untuk menghitung sidik jari dan tidak
      // pernah dikembalikan ke pemanggil.
      if (!sessionFingerprintMatches(sessionFingerprint, user.passwordHash)) {
        return null
      }

      const dbRole = normalizeRole(user.role)

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        // Butuh admin di kedua sumber; selain itu diperlakukan sebagai pasien.
        role: sessionRole === 'admin' && dbRole === 'admin' ? 'admin' : 'patient',
      }
    } catch (e: unknown) {
      // Fail-closed: jangan pernah memberi akses berdasarkan session lama
      // ketika database bermasalah. Detail hanya masuk log server.
      console.error('[guards] gagal memverifikasi status akun:', e)
      return null
    }
  },
)

/**
 * Ambil session. iron-session mengembalikan session kosong bila cookie tidak
 * dapat dibuka (rusak/kunci berbeda), sehingga kasus itu sudah aman tanpa
 * `try/catch`. `try/catch` sengaja dihindari di sini agar sinyal *dynamic
 * rendering* Next.js (dipicu oleh `cookies()`) tidak ikut tertelan.
 */
async function readSession(): Promise<SessionData> {
  const session = await getSession()
  return session as SessionData
}

/**
 * Wajib login DAN akun masih aktif. Jika tidak: redirect `/login`.
 *
 * Catatan: `redirect()` bekerja dengan melempar sinyal khusus Next.js, sehingga
 * dipanggil di luar blok `try/catch` agar tidak tertangkap sebagai error.
 */
export async function requireUser(): Promise<AuthUser> {
  const session = await readSession()
  const user = await resolveSessionUser(
    session.userId,
    normalizeRole(session.role),
    session.passwordFingerprint,
  )

  if (!user) {
    redirect('/login')
  }

  return user
}

/** Wajib admin (role terbaru dari database). Jika bukan: redirect `/patient/appointments`. */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireUser()
  if (user.role !== 'admin') {
    redirect('/patient/appointments')
  }
  return user
}

/** Wajib pasien (role terbaru dari database). Jika bukan: redirect `/admin/dashboard`. */
export async function requirePatient(): Promise<AuthUser> {
  const user = await requireUser()
  if (user.role !== 'patient') {
    redirect('/admin/dashboard')
  }
  return user
}

/**
 * Identitas user aktif untuk kebutuhan tampilan (navbar), tanpa redirect.
 * Dipakai layout agar akun nonaktif/tidak ditemukan otomatis tampil sebagai
 * tamu. Bernilai `null` bila belum login, akun nonaktif/tidak ditemukan,
 * atau database gagal diakses.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await readSession()
  return resolveSessionUser(
    session.userId,
    normalizeRole(session.role),
    session.passwordFingerprint,
  )
}
