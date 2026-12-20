'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { changePasswordAction, ChangePasswordState } from '@/app/password/actions'

const initialState: ChangePasswordState = {}

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full py-2.5 bg-blue-700 text-white rounded font-semibold hover:bg-blue-800 disabled:opacity-60"
    >
      {pending ? 'Mengubah...' : 'Ganti Password'}
    </button>
  )
}

export default function ChangePasswordForm() {
  const [state, formAction] = useFormState(changePasswordAction, initialState)

  return (
    <>
      {state.error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
          {state.error}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div>
          <label htmlFor="current_password" className="block text-sm font-medium text-gray-700 mb-1">
            Password Lama
          </label>
          <input
            type="password"
            id="current_password"
            name="current_password"
            placeholder="Masukkan password lama"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="new_password" className="block text-sm font-medium text-gray-700 mb-1">
            Password Baru
          </label>
          <input
            type="password"
            id="new_password"
            name="new_password"
            placeholder="Minimal 8 karakter"
            required
            minLength={8}
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="new_password_confirmation" className="block text-sm font-medium text-gray-700 mb-1">
            Konfirmasi Password Baru
          </label>
          <input
            type="password"
            id="new_password_confirmation"
            name="new_password_confirmation"
            placeholder="Ulangi password baru"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <SubmitButton />
      </form>
    </>
  )
}
