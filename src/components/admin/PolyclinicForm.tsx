'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { polyclinicAction, PolyclinicFormState } from '@/app/admin/polyclinics/actions'

const initialState: PolyclinicFormState = {}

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

export default function PolyclinicForm({
  id,
  initialName = '',
  initialDescription = '',
  initialIsActive = true,
  submitLabel = 'Simpan',
}: {
  id?: number
  initialName?: string
  initialDescription?: string
  initialIsActive?: boolean
  submitLabel?: string
}) {
  const [state, formAction] = useFormState(polyclinicAction, initialState)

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
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Nama Poliklinik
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
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
            Deskripsi <span className="text-gray-400">(opsional)</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={1000}
            defaultValue={initialDescription}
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
            Poliklinik aktif
          </label>
        </div>

        <SubmitButton label={submitLabel} />
      </form>
    </>
  )
}

