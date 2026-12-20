import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/guards'
import LoginForm from '@/components/auth/LoginForm'

export default async function LoginPage() {
  // Akun nonaktif/tidak ditemukan tidak dianggap login, jadi tetap bisa
  // membuka halaman login (dan tidak terjebak redirect bolak-balik).
  if (await getCurrentUser()) {
    redirect('/')
  }

  return <LoginForm />
}
