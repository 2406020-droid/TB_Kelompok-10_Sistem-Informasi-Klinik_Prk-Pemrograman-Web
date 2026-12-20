import { statusLabel } from '@/lib/utils'

/**
 * Badge status janji temu — dipakai bersama oleh halaman daftar dan detail.
 *
 * Warna mengikuti pemetaan Tailwind yang sebelumnya ditulis lokal di kedua
 * halaman. `statusBadgeClass()` di `@/lib/utils` sengaja tidak dipakai karena
 * helper itu mengembalikan nama kelas CSS legacy (`badge-terdaftar`, dst.)
 * yang tidak terdefinisi di Tailwind.
 *
 * Status di luar `terdaftar`/`selesai`/`batal` tidak pernah membuat halaman
 * gagal: label jatuh ke nilai status apa adanya dan warna ke abu-abu netral.
 */

const STATUS_BADGE: Record<string, string> = {
  terdaftar: 'bg-blue-100 text-blue-800',
  selesai: 'bg-green-100 text-green-800',
  batal: 'bg-red-100 text-red-800',
}

const FALLBACK_BADGE = 'bg-gray-100 text-gray-700'

/** Ukuran badge: `sm` untuk tabel daftar, `md` untuk kartu detail. */
const SIZE_CLASS: Record<'sm' | 'md', string> = {
  sm: 'px-2 py-0.5 rounded text-xs',
  md: 'px-3 py-1 rounded text-sm',
}

export default function AppointmentStatusBadge({
  status,
  size = 'sm',
}: {
  status: string
  size?: 'sm' | 'md'
}) {
  const color = STATUS_BADGE[status] ?? FALLBACK_BADGE

  return (
    <span className={`inline-block font-medium ${SIZE_CLASS[size]} ${color}`}>
      {statusLabel(status)}
    </span>
  )
}
