import Link from 'next/link'
import { getCurrentUser } from '@/lib/guards'

export default async function HomePage() {
  const user = await getCurrentUser()
  const loggedIn = user !== null

  return (
    <div className="space-y-6">
      <section className="bg-gradient-to-r from-cyan-700 to-blue-700 text-white rounded-lg p-8 shadow">
        <h1 className="text-3xl font-bold mb-3">Selamat Datang di Klinik Kami</h1>
        <p className="text-lg opacity-90 max-w-3xl">
          Sistem informasi klinik untuk pendaftaran janji temu dokter. Lihat jadwal praktek dokter,
          pilih poliklinik, dan ambil nomor antrean secara online tanpa perlu mengantre panjang.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {loggedIn ? (
            <Link href="/patient/appointments" className="px-5 py-2.5 bg-white text-blue-800 rounded font-semibold hover:bg-gray-100">
              Lihat Janji Temu Saya
            </Link>
          ) : (
            <>
              <Link href="/register" className="px-5 py-2.5 bg-white text-blue-800 rounded font-semibold hover:bg-gray-100">
                Daftar Sekarang
              </Link>
              <Link href="/login" className="px-5 py-2.5 border border-white text-white rounded font-semibold hover:bg-white hover:text-blue-800">
                Masuk
              </Link>
            </>
          )}
        </div>
      </section>

      <div className="grid md:grid-cols-3 gap-5">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-blue-800 mb-2">Jadwal Praktek</h2>
          <p className="text-gray-600">Pilih poliklinik dan dokter, lalu lihat hari serta jam praktek yang tersedia.</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-blue-800 mb-2">Pendaftaran Online</h2>
          <p className="text-gray-600">Daftar janji temu dengan mengisi keluhan dan memilih tanggal kunjungan.</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-blue-800 mb-2">Nomor Antrean Otomatis</h2>
          <p className="text-gray-600">Nomor antrean diberikan otomatis per dokter dan tanggal kunjungan.</p>
        </div>
      </div>
    </div>
  )
}