'use client'

import { useEffect } from 'react'

/**
 * Error boundary tingkat root.
 *
 * Hanya aktif bila error terjadi di root layout itu sendiri — kasus di mana
 * `src/app/error.tsx` tidak dapat menolong karena layout belum sempat dirender.
 * Karena itu file ini wajib menyediakan `<html>` dan `<body>` sendiri dan tidak
 * bergantung pada layout mana pun (termasuk Tailwind). Gaya ditulis inline agar
 * tetap tampil walau CSS gagal dimuat. Prinsip pesan umum, pencatatan error, dan
 * `reset()` sama dengan `src/app/error.tsx`.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[app/global-error] terjadi error pada root layout:', error)
  }, [error])

  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Sistem Informasi Klinik</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#f8f9fa',
          color: '#212529',
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          padding: '1.5rem',
        }}
      >
        <main
          style={{
            maxWidth: '32rem',
            width: '100%',
            backgroundColor: '#ffffff',
            border: '1px solid #e5e7eb',
            borderRadius: '0.5rem',
            padding: '2rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
          }}
        >
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
            Aplikasi gagal dimuat
          </h1>
          <p style={{ color: '#6c757d', marginTop: '0.5rem', lineHeight: 1.6 }}>
            Terjadi kesalahan pada aplikasi. Silakan muat ulang halaman. Jika masalah
            berulang, hubungi administrator klinik.
          </p>

          {error.digest ? (
            <p style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.75rem' }}>
              Kode laporan: <span style={{ fontFamily: 'monospace' }}>{error.digest}</span>
            </p>
          ) : null}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#1d4ed8',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Coba Lagi
            </button>
            <a
              href="/"
              style={{
                padding: '0.5rem 1rem',
                border: '1px solid #d1d5db',
                color: '#374151',
                borderRadius: '0.375rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              Kembali ke Beranda
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
