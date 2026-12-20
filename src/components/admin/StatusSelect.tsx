'use client'

import { useFormState, useFormStatus } from 'react-dom'
import {
  appointmentStatusAction,
  AppointmentStatusState,
} from '@/app/admin/appointments/actions'

const initialState: AppointmentStatusState = {}

/** Tombol simpan terpisah agar `useFormStatus()` membaca form induknya. */
function SaveButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="px-3 py-1 bg-blue-700 text-white rounded hover:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed text-xs font-medium"
    >
      {pending ? 'Menyimpan...' : 'Simpan'}
    </button>
  )
}

/**
 * Form ubah status satu janji temu.
 *
 * Satu form per baris tabel. `defaultValue` diisi status saat ini, sehingga
 * admin melihat nilai awal lalu memilih status tujuan. Pesan hasil aksi
 * ditampilkan tepat di bawah form baris itu agar jelas janji mana yang
 * berubah — bukan banner global yang bisa tertukar antar baris.
 *
 * Selama `pending`, tombol dinonaktifkan sehingga klik berulang tidak
 * mengirim permintaan kedua. Server tetap menjaga lewat transaksi + lock.
 */
export default function StatusSelect({
  id,
  status,
}: {
  id: number
  status: string
}) {
  const [state, formAction] = useFormState(appointmentStatusAction, initialState)

  return (
    <div className="flex flex-col gap-1">
      <form action={formAction} className="flex items-center gap-2">
        <input type="hidden" name="id" value={id} />
        <select
          name="status"
          defaultValue={status}
          aria-label={`Status janji temu #${id}`}
          className="px-2 py-1 border border-gray-300 rounded text-xs"
        >
          <option value="terdaftar">Terdaftar</option>
          <option value="selesai">Selesai Diperiksa</option>
          <option value="batal">Batal</option>
        </select>
        <SaveButton />
      </form>

      {state.error && (
        <p role="alert" className="text-xs text-red-700 max-w-xs">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-xs text-green-700 max-w-xs">
          {state.success}
        </p>
      )}
    </div>
  )
}
