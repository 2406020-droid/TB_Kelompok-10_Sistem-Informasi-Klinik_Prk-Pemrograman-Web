import Link from 'next/link'
import { requireAdmin } from '@/lib/guards'
import { fetchDashboardStats } from '@/lib/dashboard'
import { formatDate } from '@/lib/utils'

/**
 * Dashboard rekap admin.
 *
 * Port dari `legacy/app/Controllers/Admin/DashboardController.php::index()` dan
 * `legacy/views/admin/dashboard.php`:
 *
 *  - empat kartu statistik legacy (poliklinik aktif, dokter aktif, pasien
 *    terdaftar, kunjungan hari ini non-batal);
 *  - ditambah rekap jumlah jadwal/janji dan ringkasan status yang diminta
 *    SPEC §4.6;
 *  - tautan pengelolaan poliklinik/dokter/jadwal/janji seperti view legacy.
 *
 * Halaman ini read-only dan selalu dinamis: `requireAdmin()` membaca cookie
 * sesi, sehingga Next.js tidak mem-prerender hasilnya pada build dan angka
 * tidak pernah basi.
 */
export default async function AdminDashboardPage() {
  const user = await requireAdmin()
  const stats = await fetchDashboardStats()

  const cards = [
    { label: 'Poliklinik Aktif', value: stats.polyclinics },
    { label: 'Dokter Aktif', value: stats.doctors },
    { label: 'Pasien Terdaftar', value: stats.patients },
    { label: `Kunjungan Hari Ini (non-batal)`, value: stats.todayVisits },
  ]

  const recap = [
    { label: 'Jadwal Praktik', value: stats.schedules },
    { label: 'Total Janji Temu', value: stats.appointments },
  ]

  const statusRows = [
    { label: 'Terdaftar', value: stats.statusCounts.terdaftar, tone: 'text-blue-700' },
    { label: 'Selesai Diperiksa', value: stats.statusCounts.selesai, tone: 'text-green-700' },
    { label: 'Batal', value: stats.statusCounts.batal, tone: 'text-red-700' },
  ]

  const menus = [
    { href: '/admin/polyclinics', label: 'Poliklinik' },
    { href: '/admin/doctors', label: 'Dokter' },
    { href: '/admin/schedules', label: 'Jadwal Praktek' },
    { href: '/admin/appointments', label: 'Janji Temu' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard Admin</h1>
        <p className="text-gray-600 text-sm">Selamat datang, {user.name}.</p>
      </div>

      {/* Empat statistik legacy */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-lg shadow p-4">
            <div className="text-3xl font-bold text-blue-700">{card.value}</div>
            <div className="text-sm text-gray-600 mt-1">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Rekap jumlah jadwal & janji temu (SPEC §4.6) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {recap.map((item) => (
          <div key={item.label} className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-gray-900">{item.value}</div>
            <div className="text-sm text-gray-600 mt-1">{item.label}</div>
          </div>
        ))}
      </div>

      {/* Ringkasan status (SPEC §4.6) */}
      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="font-semibold text-gray-900 mb-1">Ringkasan Status Janji Temu</h2>
        <p className="text-xs text-gray-500 mb-3">
          Seluruh janji temu, semua tanggal.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {statusRows.map((row) => (
            <div key={row.label} className="border border-gray-200 rounded p-3">
              <div className={`text-xl font-bold ${row.tone}`}>{row.value}</div>
              <div className="text-sm text-gray-600">{row.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Menu pengelolaan, seperti view legacy */}
      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="font-semibold text-gray-900">Menu Pengelolaan</h2>
        <p className="text-gray-600 text-sm mt-1 mb-3">
          Gunakan menu di bawah untuk mengelola data klinik.
        </p>
        <div className="flex flex-wrap gap-2">
          {menus.map((menu) => (
            <Link
              key={menu.href}
              href={menu.href}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 text-sm font-medium"
            >
              {menu.label}
            </Link>
          ))}
        </div>
      </div>

      <p className="text-xs text-gray-500">
        Statistik kunjungan memakai tanggal {formatDate(stats.todayDate)} (WIB).
      </p>
    </div>
  )
}
