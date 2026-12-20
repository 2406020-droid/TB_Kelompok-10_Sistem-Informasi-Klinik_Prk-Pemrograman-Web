import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import { polyclinicDelete } from './actions'

export default async function PolyclinicsPage({
  searchParams,
}: {
  searchParams: { error?: string; success?: string }
}) {
  await requireAdmin()
  const polys = await prisma.polyclinic.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { doctors: true } } },
  })

  async function deleteAction(formData: FormData) {
    'use server'
    const res = await polyclinicDelete({}, formData)
    if (res?.error) {
      redirect(`/admin/polyclinics?error=${encodeURIComponent(res.error)}`)
    }
    redirect('/admin/polyclinics?success=Poliklinik%20berhasil%20dihapus.')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kelola Poliklinik</h1>
          <p className="text-gray-500 text-sm">Tambah, edit, atau nonaktifkan poliklinik.</p>
        </div>
        <Link href="/admin/polyclinics/create" className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium">
          + Tambah Poliklinik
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
              <th className="text-left p-3 font-semibold text-gray-700">Deskripsi</th>
              <th className="text-left p-3 font-semibold text-gray-700">Dokter</th>
              <th className="text-left p-3 font-semibold text-gray-700">Status</th>
              <th className="text-left p-3 font-semibold text-gray-700">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {polys.length === 0 ? (
              <tr><td className="p-4 text-gray-500" colSpan={5}>Belum ada data poliklinik.</td></tr>
            ) : (
              polys.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="p-3 font-medium text-gray-900">{p.name}</td>
                  <td className="p-3 text-gray-600">{p.description || '-'}</td>
                  <td className="p-3 text-gray-600">{p._count.doctors}</td>
                  <td className="p-3">
                    <span className={p.isActive ? 'text-green-700' : 'text-gray-500'}>
                      {p.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <Link href={`/admin/polyclinics/${p.id}/edit`} className="text-blue-700 hover:underline">Edit</Link>
                      <form action={deleteAction}>
                        <input type="hidden" name="id" value={p.id} />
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
