'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { doctorAction, DoctorFormState } from '@/app/admin/doctors/actions'

const initialState: DoctorFormState = {}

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

export default function DoctorForm({
  id,
  polyclinics,
  initialPolyclinicId,
  initialName = '',
  initialStrNumber = '',
  initialSpecialization = '',
  initialPhone = '',
  initialIsActive = true,
  submitLabel = 'Simpan',
}: {
  id?: number
  polyclinics: { id: number; name: string }[]
  initialPolyclinicId?: number
  initialName?: string
  initialStrNumber?: string
  initialSpecialization?: string
  initialPhone?: string
  initialIsActive?: boolean
  submitLabel?: string
}) {
  const [state, formAction] = useFormState(doctorAction, initialState)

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
          <label htmlFor="polyclinic_id" className="block text-sm font-medium text-gray-700 mb-1">
            Poliklinik
          </label>
          <select
            id="polyclinic_id"
            name="polyclinic_id"
            required
            defaultValue={initialPolyclinicId ?? ''}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="" disabled>
              Pilih poliklinik
            </option>
            {polyclinics.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Nama Dokter
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            maxLength={100}
            defaultValue={initialName}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="str_number" className="block text-sm font-medium text-gray-700 mb-1">
            Nomor STR <span className="text-gray-400">(opsional)</span>
          </label>
          <input
            type="text"
            id="str_number"
            name="str_number"
            maxLength={50}
            defaultValue={initialStrNumber}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="specialization" className="block text-sm font-medium text-gray-700 mb-1">
            Spesialisasi <span className="text-gray-400">(opsional)</span>
          </label>
          <input
            type="text"
            id="specialization"
            name="specialization"
            maxLength={100}
            defaultValue={initialSpecialization}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
            No. HP <span className="text-gray-400">(opsional)</span>
          </label>
          <input
            type="text"
            id="phone"
            name="phone"
            maxLength={20}
            defaultValue={initialPhone}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            Dokter aktif
          </label>
        </div>

        <SubmitButton label={submitLabel} />
      </form>
    </>
  )
}
