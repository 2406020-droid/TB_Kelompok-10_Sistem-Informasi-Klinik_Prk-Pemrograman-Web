import Link from 'next/link'
import ChangePasswordForm from '@/components/auth/ChangePasswordForm'
import { requireUser } from '@/lib/guards'

export default async function PasswordPage({
  searchParams,
}: {
  searchParams: { success?: string }
}) {
  await requireUser()
  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white rounded-lg shadow p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Ganti Password</h1>
        <p className="text-gray-500 text-sm mb-6">
          Pastikan password baru minimal 8 karakter dan mudah diingat.
        </p>

        {searchParams.success === '1' && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded text-sm">
            Password berhasil diubah.
          </div>
        )}

        <ChangePasswordForm />

        <p className="text-center text-sm text-gray-500 mt-6">
          <Link href="/" className="text-blue-700 hover:underline">
            Kembali ke beranda
          </Link>
        </p>
      </div>
    </div>
  )
}
