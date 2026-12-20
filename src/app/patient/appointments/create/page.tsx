import Link from 'next/link'
import { requirePatient } from '@/lib/guards'
import { today } from '@/lib/utils'
import { fetchActiveSchedules } from '../actions'
import AppointmentForm from '@/components/patient/AppointmentForm'

export default async function CreateAppointmentPage() {
  await requirePatient()
  const schedules = await fetchActiveSchedules()

  return (
    <div className="space-y-4 max-w-xl">
      <div className="flex items-center gap-3">
        <Link href="/patient/appointments" className="text-blue-700 hover:underline text-sm">
          &larr; Kembali
        </Link>
      </div>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Daftar Janji Temu</h1>
        <p className="text-gray-500 text-sm">Pilih jadwal praktik, lalu tentukan tanggal kunjungan.</p>
      </div>
      <div className="bg-white rounded-lg shadow p-6">
        <AppointmentForm schedules={schedules} minDate={today()} />
      </div>
      <p className="text-sm text-gray-500">
        <Link href="/patient/appointments" className="text-blue-700 hover:underline">
          Kembali ke daftar janji
        </Link>
      </p>
    </div>
  )
}
