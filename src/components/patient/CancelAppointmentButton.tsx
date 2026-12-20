'use client'

import { useFormState, useFormStatus } from 'react-dom'
import {
  appointmentCancelAction,
  AppointmentCancelState,
} from '@/app/patient/appointments/[id]/actions'

const initialState: AppointmentCancelState = {}

/** Teks konfirmasi baku sebelum pembatalan dikirim. */
const CONFIRM_MESSAGE = 'Batalkan janji temu ini? Kuota akan dikembalikan.'

/**
 * Tombol kirim terpisah agar `useFormStatus()` dapat membaca status form
 * induknya. Selama `pending` tombol dinonaktifkan sehingga pasien tidak bisa
 * mengirim pembatalan berulang kali dari UI.
 */
function SubmitButton() {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        // Konfirmasi hanya di browser. Bila ditolak, submit dibatalkan
        // sehingga Server Action tidak pernah dipanggil.
        if (pending || !window.confirm(CONFIRM_MESSAGE)) {
          e.preventDefault()
        }
      }}
      className="inline-block px-4 py-2 bg-red-700 text-white rounded hover:bg-red-800 disabled:opacity-60 disabled:cursor-not-allowed text-sm font-medium"
    >
      {pending ? 'Membatalkan...' : 'Batalkan Janji Temu'}
    </button>
  )
}

/**
 * Tombol pembatalan janji temu untuk halaman detail pasien.
 *
 * Komponen ini sengaja tetap ter-mount pada semua status (bukan hanya saat
 * `terdaftar`) agar pesan sukses dari Server Action tidak hilang tepat setelah
 * `revalidatePath()` mengubah badge menjadi Batal. Yang dirender bersyarat
 * hanyalah form/tombolnya; bila tidak ada yang perlu ditampilkan, komponen
 * mengembalikan `null` sehingga tata letak halaman tidak berubah.
 *
 * Error yang tampil hanya berasal dari state Server Action, yang sudah
 * menyaring pesan database mentah menjadi pesan berbahasa Indonesia.
 */
export default function CancelAppointmentButton({
  id,
  cancellable,
}: {
  id: number
  cancellable: boolean
}) {
  const [state, formAction] = useFormState(appointmentCancelAction, initialState)

  const showButton = cancellable && !state.success
  if (!showButton && !state.error && !state.success) return null

  return (
    <div className="mt-6 space-y-3">
      {state.error && (
        <div
          role="alert"
          className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm"
        >
          {state.error}
        </div>
      )}
      {state.success && (
        <div
          role="status"
          className="p-3 bg-green-50 border border-green-200 text-green-700 rounded text-sm"
        >
          {state.success}
        </div>
      )}

      {showButton && (
        <form action={formAction}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton />
        </form>
      )}
    </div>
  )
}
