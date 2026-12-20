'use client'

import { useEffect } from 'react'

/**
 * Error boundary level segmen.
 *
 * Menangkap error di dalam segmen halaman, sehingga root layout tetap tampil
 * (navbar dan footer masih ada). Hanya pesan umum Bahasa Indonesia yang
 * dirender; stack trace, pesan Prisma, dan detail internal tidak pernah
 * ditampilkan. Error tetap dicatat lewat `console.error` beserta `digest`
 * (untuk error server, Next.js juga mencatatnya di log server), dan tombol
 * "Coba Lagi" memanggil `reset()` untuk merender ulang segmen.
 *
 * File ini tidak menangkap `redirect()` maupun `notFound()` karena keduanya
 * berupa sinyal khusus yang ditangani Next.js, bukan error biasa. Untuk
 * kegagalan di root layout, lihat `src/app/global-error.tsx`.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // `digest` adalah penanda yang juga tercatat di log server pada production,
    // sehingga keluhan pengguna bisa dicocokkan dengan detail teknis di server.
    console.error('[app/error] terjadi error yang tidak tertangani:', error)
  }, [error])

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="bg-white rounded-lg shadow p-8">
        <h1 className="text-2xl font-bold text-gray-900">Terjadi kesalahan</h1>
        <p className="text-gray-600 mt-2">
          Halaman ini gagal ditampilkan. Silakan coba lagi. Jika masalah berulang,
          hubungi administrator klinik.
        </p>

        {error.digest ? (
          <p className="text-xs text-gray-400 mt-3">
            Kode laporan: <span className="font-mono">{error.digest}</span>
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium"
          >
            Coba Lagi
          </button>
          <a
            href="/"
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 text-sm font-medium"
          >
            Kembali ke Beranda
          </a>
        </div>
      </div>
    </div>
  )
}
