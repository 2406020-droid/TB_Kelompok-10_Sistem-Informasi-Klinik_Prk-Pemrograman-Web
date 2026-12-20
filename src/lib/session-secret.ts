/**
 * Validasi konfigurasi `SESSION_SECRET`.
 *
 * Modul ini dievaluasi saat pertama kali diimpor sehingga konfigurasi yang
 * salah menggagalkan aplikasi lebih awal, bukan menghasilkan session yang
 * diam-diam tidak aman. Syaratnya: wajib ada, tidak kosong, dan minimal 32
 * karakter. Tidak ada nilai fallback, agar session yang sudah terbit tidak
 * mendadak tidak valid. Nilai secret tidak pernah dicetak ke terminal, log,
 * maupun pesan error.
 */

/** Nama variabel lingkungan yang divalidasi. */
export const SESSION_SECRET_ENV = 'SESSION_SECRET'

/** Panjang minimum yang diwajibkan iron-session untuk password-nya. */
export const SESSION_SECRET_MIN_LENGTH = 32

/** Error konfigurasi yang pesannya aman ditampilkan (tanpa nilai secret). */
export class SessionConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SessionConfigError'
  }
}

/**
 * Validasi nilai mentah `SESSION_SECRET` dan kembalikan nilai yang siap dipakai.
 *
 * Dipisah dari pembacaan `process.env` agar dapat diuji langsung dengan
 * berbagai nilai tanpa menyentuh konfigurasi proyek.
 *
 * Catatan: nilai yang dikembalikan adalah nilai **asli** (tidak di-`trim`),
 * supaya kunci enkripsi tetap identik dengan sebelum validasi ini ditambahkan
 * dan cookie session yang sudah terbit tidak tiba-tiba tidak terbaca.
 * Pemeriksaan panjang dilakukan pada bentuk setelah `trim` agar secret yang
 * "dipenuhi" dengan spasi tidak lolos.
 */
export function resolveSessionSecret(raw: string | undefined): string {
  if (raw === undefined) {
    throw new SessionConfigError(
      `Konfigurasi ${SESSION_SECRET_ENV} tidak ditemukan. ` +
        `Tambahkan ${SESSION_SECRET_ENV} minimal ${SESSION_SECRET_MIN_LENGTH} karakter ` +
        `pada berkas environment (mis. .env.local) lalu jalankan ulang aplikasi.`,
    )
  }

  const trimmed = raw.trim()

  if (trimmed === '') {
    throw new SessionConfigError(
      `Konfigurasi ${SESSION_SECRET_ENV} kosong. ` +
        `Isi dengan nilai acak minimal ${SESSION_SECRET_MIN_LENGTH} karakter pada berkas environment, ` +
        `lalu jalankan ulang aplikasi.`,
    )
  }

  if (trimmed.length < SESSION_SECRET_MIN_LENGTH) {
    // Hanya panjang yang dilaporkan — bukan isi secret-nya.
    throw new SessionConfigError(
      `Konfigurasi ${SESSION_SECRET_ENV} terlalu pendek (${trimmed.length} karakter). ` +
        `Diperlukan minimal ${SESSION_SECRET_MIN_LENGTH} karakter; gunakan nilai acak yang lebih panjang ` +
        `lalu jalankan ulang aplikasi.`,
    )
  }

  return raw
}

/**
 * Secret tervalidasi. Validasi berjalan saat modul ini pertama kali dimuat.
 * Jika konfigurasi salah, `SessionConfigError` dilempar di sini — bukan saat
 * request session pertama diterima.
 */
export const sessionSecret: string = resolveSessionSecret(process.env.SESSION_SECRET)
