import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'

/**
 * POST /logout
 * Menghancurkan session (cookie dihapus) lalu redirect ke /login.
 */
export async function POST() {
  const session = await getSession()
  session.destroy()

  return NextResponse.redirect(new URL('/login', process.env.APP_BASE_URL || 'http://localhost:3000'), {
    status: 303,
  })
}

/**
 * GET /logout — tetap dipertahankan agar tautan lama tidak menghasilkan 405.
 * Tidak ada session yang dihancurkan di sini; pengguna hanya diarahkan ke
 * halaman login. Penghancuran session hanya terjadi pada POST.
 */
export async function GET() {
  return NextResponse.redirect(new URL('/login', process.env.APP_BASE_URL || 'http://localhost:3000'), {
    status: 303,
  })
}
