import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import { dayName, dbToTime } from '@/lib/utils'
import { scheduleDelete } from './actions'

export default async function SchedulesPage({
  searchParams,
}: {
  searchParams: { error?: string; success?: string }
}) {
  await requireAdmin()

  const schedules = await prisma.doctorSchedule.findMany({
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }, { doctor: { name: 'asc' } }],
    include: {
      doctor: { select: { name: true, polyclinic: { select: { name: true } } } },
      _count: { select: { appointments: true } },
    },
  })

  async function deleteAction(formData: FormData) {
    'use server'
    const res = await scheduleDelete({}, formData)
    if (res?.error) {
      redirect(`/admin/schedules?error=${encodeURIComponent(res.error)}`)
    }
    redirect('/admin/schedules?success=Jadwal%20praktek%20berhasil%20dihapus.')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kelola Jadwal Praktek</h1>
          <p className="text-gray-500 text-sm">Atur hari, jam praktik, dan kuota pasien per sesi.</p>
        </div>
        <Link
          href="/admin/schedules/create"
          className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium"
        >
          + Tambah Jadwal
        </Link>
      </div>

      {searchParams.error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">{searchParams.error}</div>
      )}
      {searchParams.success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded text-sm">{searchParams.success}</div>
      )}

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-3 font-semibold text-gray-700">Dokter</th>
              <th className="text-left p-3 font-semibold text-gray-700">Poliklinik</th>
              <th className="text-left p-3 font-semibold text-gray-700">Hari</th>
              <th className="text-left p-3 font-semibold text-gray-700">Jam</th>
              <th className="text-left p-3 font-semibold text-gray-700">Kuota</th>
              <th className="text-left p-3 font-semibold text-gray-700">Janji</th>
              <th className="text-left p-3 font-semibold text-gray-700">Status</th>
              <th className="text-left p-3 font-semibold text-gray-700">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {schedules.length === 0 ? (
              <tr>
                <td className="p-4 text-gray-500" colSpan={8}>
                  Belum ada jadwal praktek.
                </td>
              </tr>
            ) : (
              schedules.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="p-3 font-medium text-gray-900">{s.doctor.name}</td>
                  <td className="p-3 text-gray-600">{s.doctor.polyclinic.name}</td>
                  <td className="p-3 text-gray-600">{dayName(s.dayOfWeek)}</td>
                  <td className="p-3 text-gray-600">
                    {dbToTime(s.startTime)} - {dbToTime(s.endTime)}
                  </td>
                  <td className="p-3 text-gray-600">{s.quota}</td>
                  <td className="p-3 text-gray-600">{s._count.appointments}</td>
                  <td className="p-3">
                    <span className={s.isActive ? 'text-green-700' : 'text-gray-500'}>
                      {s.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <Link href={`/admin/schedules/${s.id}/edit`} className="text-blue-700 hover:underline">
                        Edit
                      </Link>
                      <form action={deleteAction}>
                        <input type="hidden" name="id" value={s.id} />
                        <button type="submit" className="text-red-600 hover:underline">
                          Hapus
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
