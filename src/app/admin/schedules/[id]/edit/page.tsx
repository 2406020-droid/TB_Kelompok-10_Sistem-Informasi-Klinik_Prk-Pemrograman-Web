import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import { dbToTime } from '@/lib/utils'
import { fetchActiveDoctors } from '../../actions'
import ScheduleForm from '@/components/admin/ScheduleForm'

export default async function EditSchedulePage({
  params,
}: {
  params: { id: string }
}) {
  await requireAdmin()

  const id = parseInt(params.id, 10)
  if (isNaN(id)) notFound()

  const schedule = await prisma.doctorSchedule.findUnique({
    where: { id },
    include: { doctor: { select: { id: true, name: true, polyclinic: { select: { name: true } } } } },
  })
  if (!schedule) notFound()

  const doctors = await fetchActiveDoctors()
  // Jika dokter/poliklinik jadwal ini sudah nonaktif, tetap tampilkan
  // agar nilai terpilih valid dan admin bisa mengubahnya.
  if (!doctors.some((d) => d.id === schedule.doctorId)) {
    doctors.push({
      id: schedule.doctor.id,
      name: schedule.doctor.name,
      polyclinic: { name: schedule.doctor.polyclinic.name },
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/admin/schedules" className="text-blue-700 hover:underline text-sm">
          &larr; Kembali
        </Link>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Edit Jadwal Praktek</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <ScheduleForm
          id={schedule.id}
          doctors={doctors}
          initialDoctorId={schedule.doctorId}
          initialDayOfWeek={schedule.dayOfWeek}
          initialStartTime={dbToTime(schedule.startTime)}
          initialEndTime={dbToTime(schedule.endTime)}
          initialQuota={schedule.quota}
          initialIsActive={schedule.isActive}
          submitLabel="Simpan Perubahan"
        />
      </div>
    </div>
  )
}
