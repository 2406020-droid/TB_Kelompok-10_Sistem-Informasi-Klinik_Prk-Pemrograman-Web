import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import PolyclinicForm from '@/components/admin/PolyclinicForm'

export default async function EditPolyclinicPage({
  params,
}: {
  params: { id: string }
}) {
  await requireAdmin()

  const id = parseInt(params.id)
  if (isNaN(id)) notFound()

  const polyclinic = await prisma.polyclinic.findUnique({ where: { id } })
  if (!polyclinic) notFound()

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/admin/polyclinics" className="text-blue-700 hover:underline text-sm">&larr; Kembali</Link>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Edit Poliklinik</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <PolyclinicForm
          id={polyclinic.id}
          initialName={polyclinic.name}
          initialDescription={polyclinic.description ?? ''}
          initialIsActive={polyclinic.isActive}
          submitLabel="Simpan Perubahan"
        />
      </div>
    </div>
  )
}
