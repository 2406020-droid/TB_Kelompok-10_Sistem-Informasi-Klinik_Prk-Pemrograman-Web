import Link from 'next/link'
import { requireAdmin } from '@/lib/guards'
import { fetchActiveDoctors } from '../actions'
import ScheduleForm from '@/components/admin/ScheduleForm'

export default async function CreateSchedulePage() {
  await requireAdmin()
  const doctors = await fetchActiveDoctors()

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/admin/schedules" className="text-blue-700 hover:underline text-sm">
          &larr; Kembali
        </Link>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Tambah Jadwal Praktek</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <ScheduleForm doctors={doctors} submitLabel="Simpan Jadwal" />
      </div>
    </div>
  )
}
