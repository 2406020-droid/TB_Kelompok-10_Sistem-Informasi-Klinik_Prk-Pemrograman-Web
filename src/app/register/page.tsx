import Link from 'next/link'
import RegisterForm from '@/components/auth/RegisterForm'

export default function RegisterPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Daftar Akun Pasien</h1>
        <p className="text-gray-500 text-sm mb-6">
          Buat akun untuk mendaftar janji temu dengan dokter.
        </p>

        <RegisterForm />

        <p className="text-center text-sm text-gray-500 mt-6">
          Sudah punya akun?{' '}
          <Link href="/login" className="text-blue-700 hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  )
}
