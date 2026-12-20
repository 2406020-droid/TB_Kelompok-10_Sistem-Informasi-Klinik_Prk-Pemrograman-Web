'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { scheduleAction, ScheduleFormState } from '@/app/admin/schedules/actions'

const initialState: ScheduleFormState = {}

const DAY_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: 'Senin' },
  { value: 2, label: 'Selasa' },
  { value: 3, label: 'Rabu' },
  { value: 4, label: 'Kamis' },
  { value: 5, label: 'Jumat' },
  { value: 6, label: 'Sabtu' },
  { value: 7, label: 'Minggu' },
]

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 disabled:opacity-60"
    >
      {pending ? 'Memproses...' : label}
    </button>
  )
}

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500'

export default function ScheduleForm({
  id,
  doctors,
  initialDoctorId,
  initialDayOfWeek,
  initialStartTime = '',
  initialEndTime = '',
  initialQuota = 20,
  initialIsActive = true,
  submitLabel = 'Simpan',
}: {
  id?: number
  doctors: { id: number; name: string; polyclinic: { name: string } }[]
  initialDoctorId?: number
  initialDayOfWeek?: number
  initialStartTime?: string
  initialEndTime?: string
  initialQuota?: number
  initialIsActive?: boolean
  submitLabel?: string
}) {
  const [state, formAction] = useFormState(scheduleAction, initialState)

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

      <form action={formAction} className="space-y-4 max-w-xl">
        {id !== undefined && <input type="hidden" name="id" value={id} />}

        <div>
          <label htmlFor="doctor_id" className="block text-sm font-medium text-gray-700 mb-1">
            Dokter
          </label>
          <select
            id="doctor_id"
            name="doctor_id"
            required
            defaultValue={initialDoctorId ?? ''}
            className={inputClass}
          >
            <option value="" disabled>
              Pilih dokter
            </option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.polyclinic.name})
              </option>
            ))}
          </select>
          {doctors.length === 0 && (
            <p className="mt-1 text-xs text-amber-700">
              Belum ada dokter aktif. Tambahkan atau aktifkan dokter terlebih dahulu.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="day_of_week" className="block text-sm font-medium text-gray-700 mb-1">
            Hari Praktek
          </label>
          <select
            id="day_of_week"
            name="day_of_week"
            required
            defaultValue={initialDayOfWeek ?? ''}
            className={inputClass}
          >
            <option value="" disabled>
              Pilih hari
            </option>
            {DAY_OPTIONS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="start_time" className="block text-sm font-medium text-gray-700 mb-1">
              Jam Mulai
            </label>
            <input
              type="time"
              id="start_time"
              name="start_time"
              required
              defaultValue={initialStartTime}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="end_time" className="block text-sm font-medium text-gray-700 mb-1">
              Jam Selesai
            </label>
            <input
              type="time"
              id="end_time"
              name="end_time"
              required
              defaultValue={initialEndTime}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="quota" className="block text-sm font-medium text-gray-700 mb-1">
            Kuota Pasien per Sesi
          </label>
          <input
            type="number"
            id="quota"
            name="quota"
            min={1}
            max={500}
            required
            defaultValue={initialQuota}
            className={inputClass}
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="is_active"
            name="is_active"
            value="1"
            defaultChecked={initialIsActive}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded"
          />
          <label htmlFor="is_active" className="text-sm text-gray-700">
            Jadwal aktif
          </label>
        </div>

        <SubmitButton label={submitLabel} />
      </form>
    </>
  )
}
