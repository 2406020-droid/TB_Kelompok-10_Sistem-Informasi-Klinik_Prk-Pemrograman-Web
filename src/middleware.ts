import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Middleware — perlindungan route dasar (redirect belum login).
 * Pemeriksaan role yang sebenarnya dilakukan server-side di halaman/layout
 * terkait (lihat src/lib/guards.ts) karena session bersifat terenkripsi.
 */

const PROTECTED_PREFIXES = ['/patient', '/admin', '/password']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) {
    // Cek adanya cookie session (belum tentu valid, validasi lengkap di server page)
    const hasSession = request.cookies.has('klinik_session')
    if (!hasSession) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/patient/:path*', '/admin/:path*', '/password/:path*'],
}
