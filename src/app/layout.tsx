import type { Metadata } from 'next'
import Link from 'next/link'
import { getCurrentUser } from '@/lib/guards'
import './globals.css'

export const metadata: Metadata = {
  title: 'Sistem Informasi Klinik',
  description: 'Sistem pendaftaran janji temu dokter online',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Identitas untuk navbar diambil dari database (bukan hanya cookie), sehingga
  // akun yang dinonaktifkan atau role-nya berubah langsung tercermin di menu.
  const user = await getCurrentUser()
  const loggedIn = user !== null
  const isAdminUser = user?.role === 'admin'

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0e7490" />
      </head>
      <body className="bg-gray-50 min-h-screen flex flex-col">
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-blue-700">SISTEM</span>
                <span className="text-xl font-bold text-gray-900">KLINIK</span>
              </div>
              <div className="hidden md:flex space-x-6 text-sm">
                {loggedIn ? (
                  <>
                    <Link href="/" className="text-gray-700 hover:text-blue-700">
                      Beranda
                    </Link>
                    {isAdminUser ? (
                      <>
                        <Link href="/admin/dashboard" className="text-gray-700 hover:text-blue-700">
                          Dashboard Admin
                        </Link>
                        <Link href="/admin/polyclinics" className="text-gray-700 hover:text-blue-700">
                          Poliklinik
                        </Link>
                        <Link href="/admin/doctors" className="text-gray-700 hover:text-blue-700">
                          Dokter
                        </Link>
                        <Link href="/admin/schedules" className="text-gray-700 hover:text-blue-700">
                          Jadwal Praktek
                        </Link>
                        <Link href="/admin/appointments" className="text-gray-700 hover:text-blue-700">
                          Janji Temu
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link href="/patient/appointments" className="text-gray-700 hover:text-blue-700">
                          Janji Temu Saya
                        </Link>
                      </>
                    )}
                    <Link href="/password" className="text-gray-700 hover:text-blue-700">
                      Ganti Password
                    </Link>
                    <form
                      action="/logout"
                      method="post"
                      className="inline"
                    >
                      <button type="submit" className="text-red-600 hover:text-red-700 text-sm font-medium">
                        Logout
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <Link href="/" className="text-gray-700 hover:text-blue-700">
                      Beranda
                    </Link>
                    <Link href="/login" className="text-gray-700 hover:text-blue-700">
                      Masuk
                    </Link>
                    <Link href="/register" className="btn-sm px-3 py-1.5 bg-blue-700 text-white rounded hover:bg-blue-800">
                      Daftar
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </nav>

        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </div>
        </main>

        <footer className="bg-white border-t border-gray-200 py-6 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-500 text-sm">
            &copy; {new Date().getFullYear()} Sistem Informasi Klinik &middot; Kelompok 10
          </div>
        </footer>
      </body>
    </html>
  )
}