import Link from 'next/link'

/**
 * Halaman 404 untuk detail janji temu pasien.
 *
 * Dipakai ketika ID tidak valid, janji temu tidak ada, atau janji tersebut
 * milik akun lain. Ketiga kondisi sengaja tidak dibedakan agar keberadaan
 * sebuah ID tidak dapat ditebak.
 */
export default function AppointmentNotFound() {
  return (
    <div className="space-y-4 max-w-3xl">
      <Link href="/patient/appointments" className="text-blue-700 hover:underline text-sm">
        &larr; Kembali
      </Link>

      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-900">Janji temu tidak ditemukan.</h1>
        <p className="text-gray-600 mt-2">
          Data janji temu yang Anda cari tidak tersedia atau bukan milik akun Anda.
        </p>
        <Link
          href="/patient/appointments"
          className="inline-block mt-6 px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium"
        >
          Kembali ke Daftar Janji Temu
        </Link>
      </div>
    </div>
  )
}
