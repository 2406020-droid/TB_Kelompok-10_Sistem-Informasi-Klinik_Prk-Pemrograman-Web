import { createHmac, timingSafeEqual } from 'crypto'
import { sessionSecret } from './session-secret'

/**
 * Penanda versi session berbasis `users.password_hash`.
 *
 * `regenerateSession()` hanya merotasi cookie di perangkat yang dipakai. Cookie
 * perangkat lain tetap memuat `userId` sah dan lolos guard sampai TTL habis
 * walau password sudah diganti. Karena itu sidik jari HMAC dari `password_hash`
 * disimpan di session saat login dan dihitung ulang setiap pemeriksaan guard:
 * begitu password berubah, semua session lama otomatis tidak cocok dan ditolak
 * tanpa tabel session baru maupun perubahan schema.
 *
 * HMAC dipakai, bukan hash biasa, karena `password_hash` bersifat sensitif:
 * nilai yang dapat dihitung ulang dari cookie akan membocorkan materi untuk
 * menebak password secara offline. Dengan `SESSION_SECRET`, sidik jari hanya
 * bisa diverifikasi server. Nilainya tidak pernah dicetak ke log atau error.
 */

/** Nama field session yang menyimpan sidik jari. */
export const SESSION_FINGERPRINT_FIELD = 'pwd'

/** Hitung sidik jari dari `password_hash` yang tersimpan di database. */
export function passwordFingerprint(passwordHash: string): string {
  return createHmac('sha256', sessionSecret)
    .update(passwordHash, 'utf8')
    .digest('base64url')
}

/**
 * Bandingkan sidik jari dari session dengan sidik jari hash di database.
 *
 * `undefined`/kosong pada session **tidak** dianggap cocok: cookie yang
 * diterbitkan sebelum fitur ini ada (atau cookie yang dipalsukan sebagian)
 * harus ditolak, bukan diloloskan. Ini konsisten dengan prinsip fail-closed
 * yang dipakai guard.
 *
 * Perbandingan memakai `timingSafeEqual` agar panjang/isi tidak bocor lewat
 * waktu respons.
 */
export function sessionFingerprintMatches(
  sessionFingerprint: string | undefined,
  currentPasswordHash: string,
): boolean {
  if (typeof sessionFingerprint !== 'string' || sessionFingerprint === '') {
    return false
  }

  const expected = passwordFingerprint(currentPasswordHash)
  const a = Buffer.from(sessionFingerprint, 'utf8')
  const b = Buffer.from(expected, 'utf8')

  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}
