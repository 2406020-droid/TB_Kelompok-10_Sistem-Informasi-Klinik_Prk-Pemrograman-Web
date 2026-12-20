import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import { fetchActivePolyclinics } from '../../actions'
import DoctorForm from '@/components/admin/DoctorForm'

export default async function EditDoctorPage({
  params,
}: {
  params: { id: string }
}) {
  await requireAdmin()

  const id = parseInt(params.id, 10)
  if (isNaN(id)) notFound()

  const doctor = await prisma.doctor.findUnique({ where: { id } })
  if (!doctor) notFound()

  const polyclinics = await fetchActivePolyclinics()
  // Jika poliklinik dokter saat ini nonaktif, tetap tampilkan agar nilai terpilih valid.
  const hasCurrent = polyclinics.some((p) => p.id === doctor.polyclinicId)
  if (!hasCurrent) {
    const current = await prisma.polyclinic.findUnique({
      where: { id: doctor.polyclinicId },
      select: { id: true, name: true },
    })
    if (current) polyclinics.push(current)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/admin/doctors" className="text-blue-700 hover:underline text-sm">&larr; Kembali</Link>
      </div>
      <h1 className="text-2xl font-bold text-gray-900">Edit Dokter</h1>
      <div className="bg-white rounded-lg shadow p-6">
        <DoctorForm
          id={doctor.id}
          polyclinics={polyclinics}
          initialPolyclinicId={doctor.polyclinicId}
          initialName={doctor.name}
          initialStrNumber={doctor.strNumber ?? ''}
          initialSpecialization={doctor.specialization ?? ''}
          initialPhone={doctor.phone ?? ''}
          initialIsActive={doctor.isActive}
          submitLabel="Simpan Perubahan"
        />
      </div>
    </div>
  )
}
