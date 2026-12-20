import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import { doctorDelete } from './actions'

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: { error?: string; success?: string }
}) {
  await requireAdmin()
  const doctors = await prisma.doctor.findMany({
    orderBy: { name: 'asc' },
    include: {
      polyclinic: { select: { name: true } },
      _count: { select: { schedules: true, appointments: true } },
    },
  })

  async function deleteAction(formData: FormData) {
    'use server'
    const res = await doctorDelete({}, formData)
    if (res?.error) {
      redirect(`/admin/doctors?error=${encodeURIComponent(res.error)}`)
    }
    redirect('/admin/doctors?success=Dokter%20berhasil%20dihapus.')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kelola Dokter</h1>
          <p className="text-gray-500 text-sm">Tambah, edit, atau nonaktifkan dokter.</p>
        </div>
        <Link href="/admin/doctors/create" className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium">
          + Tambah Dokter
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
              <th className="text-left p-3 font-semibold text-gray-700">Nama</th>
              <th className="text-left p-3 font-semibold text-gray-700">Poliklinik</th>
              <th className="text-left p-3 font-semibold text-gray-700">STR</th>
              <th className="text-left p-3 font-semibold text-gray-700">Spesialisasi</th>
              <th className="text-left p-3 font-semibold text-gray-700">No. HP</th>
              <th className="text-left p-3 font-semibold text-gray-700">Jadwal</th>
              <th className="text-left p-3 font-semibold text-gray-700">Janji</th>
              <th className="text-left p-3 font-semibold text-gray-700">Status</th>
              <th className="text-left p-3 font-semibold text-gray-700">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {doctors.length === 0 ? (
              <tr><td className="p-4 text-gray-500" colSpan={9}>Belum ada data dokter.</td></tr>
            ) : (
              doctors.map((d) => (
                <tr key={d.id} className="border-b last:border-0">
                  <td className="p-3 font-medium text-gray-900">{d.name}</td>
                  <td className="p-3 text-gray-600">{d.polyclinic.name}</td>
                  <td className="p-3 text-gray-600">{d.strNumber || '-'}</td>
                  <td className="p-3 text-gray-600">{d.specialization || '-'}</td>
                  <td className="p-3 text-gray-600">{d.phone || '-'}</td>
                  <td className="p-3 text-gray-600">{d._count.schedules}</td>
                  <td className="p-3 text-gray-600">{d._count.appointments}</td>
                  <td className="p-3">
                    <span className={d.isActive ? 'text-green-700' : 'text-gray-500'}>
                      {d.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <Link href={`/admin/doctors/${d.id}/edit`} className="text-blue-700 hover:underline">Edit</Link>
                      <form action={deleteAction}>
                        <input type="hidden" name="id" value={d.id} />
                        <button type="submit" className="text-red-600 hover:underline">Hapus</button>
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
