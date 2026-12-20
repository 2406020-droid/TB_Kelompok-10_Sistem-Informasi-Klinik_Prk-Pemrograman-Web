'use client'

import { useState } from 'react'
import { useFormState, useFormStatus } from 'react-dom'
import {
  appointmentCreateAction,
  AppointmentFormState,
  ScheduleOption,
} from '@/app/patient/appointments/actions'

const initialState: AppointmentFormState = {}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 disabled:opacity-60"
    >
      {pending ? 'Memproses...' : 'Daftar & Ambil Nomor Antrean'}
    </button>
  )
}

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500'

export default function AppointmentForm({
  schedules,
  minDate,
}: {
  schedules: ScheduleOption[]
  minDate: string
}) {
  const [state, formAction] = useFormState(appointmentCreateAction, initialState)
  const [selectedId, setSelectedId] = useState('')

  const selected = schedules.find((s) => String(s.id) === selectedId)

  return (
    <>
      {state.error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded text-sm">
          {state.success}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div>
          <label htmlFor="schedule_id" className="block text-sm font-medium text-gray-700 mb-1">
            Jadwal Praktek (Poli / Dokter / Hari / Jam)
          </label>
          <select
            id="schedule_id"
            name="schedule_id"
            required
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className={inputClass}
          >
            <option value="" disabled>
              Pilih jadwal
            </option>
            {schedules.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          {schedules.length === 0 ? (
            <p className="mt-1 text-xs text-amber-700">
              Belum ada jadwal praktik aktif. Silakan hubungi admin klinik.
            </p>
          ) : (
            <p className="mt-1 text-xs text-gray-500">
              {selected
                ? `Jadwal ini berlaku setiap hari ${selected.dayName}. Pilih tanggal yang jatuh pada hari tersebut.`
                : 'Pilih jadwal untuk melihat hari praktiknya.'}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="appointment_date" className="block text-sm font-medium text-gray-700 mb-1">
            Tanggal Kunjungan
          </label>
          <input
            type="date"
            id="appointment_date"
            name="appointment_date"
            required
            min={minDate}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-gray-500">
            Tanggal harus sesuai hari praktik jadwal yang dipilih.
          </p>
        </div>

        <div>
          <label htmlFor="complaint" className="block text-sm font-medium text-gray-700 mb-1">
            Keluhan <span className="text-gray-400">(opsional)</span>
          </label>
          <textarea
            id="complaint"
            name="complaint"
            rows={3}
            maxLength={500}
            placeholder="Contoh: demam, sakit gigi, kontrol"
            className={inputClass}
          />
        </div>

        <SubmitButton />
      </form>
    </>
  )
}
