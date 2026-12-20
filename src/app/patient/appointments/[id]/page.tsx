import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requirePatient } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import {
  dbToDate,
  dbToTime,
  dayName,
  dayOfWeekFromDate,
  formatDate,
  formatDateTime,
} from '@/lib/utils'
import AppointmentStatusBadge from '@/components/patient/AppointmentStatusBadge'
import CancelAppointmentButton from '@/components/patient/CancelAppointmentButton'

/**
 * Detail satu janji temu milik pasien yang sedang login.
 *
 * Mengikuti `legacy/app/Controllers/Patient/AppointmentController.php::show()`
 * dan `legacy/app/Models/Appointment.php::findForUser()`:
 * kepemilikan diperiksa bersamaan dengan pengambilan data, dan janji milik
 * akun lain diperlakukan sama seperti data yang tidak ada (404), sehingga
 * keberadaan sebuah ID tidak dapat ditebak dari perbedaan respons.
 */
export default async function AppointmentDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const user = await requirePatient()

  // Validasi ketat: hanya digit. `parseInt('12abc')` menghasilkan 12, jadi
  // pola diperiksa lebih dulu sebelum konversi.
  if (!/^\d+$/.test(params.id)) notFound()
  const id = Number(params.id)
  if (!Number.isSafeInteger(id) || id <= 0) notFound()

  // Filter `userId` ikut di dalam query, bukan diperiksa setelahnya, agar
  // janji milik akun lain tidak pernah masuk ke memori proses ini.
  const a = await prisma.appointment.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      bookingCode: true,
      appointmentDate: true,
      queueNumber: true,
      status: true,
      complaint: true,
      cancelReason: true,
      createdAt: true,
      polyclinic: { select: { name: true } },
      doctor: { select: { name: true } },
      schedule: { select: { startTime: true, endTime: true } },
    },
  })

  if (!a) notFound()

  // Tanggal kunjungan dibaca via UTC (kolom DATE) lalu harinya dihitung dari
  // tanggal itu sendiri, bukan dari `schedule.day_of_week`.
  const visitDate = dbToDate(a.appointmentDate)
  const showCancelReason = a.status === 'batal' && !!a.cancelReason?.trim()

  return (
    <div className="space-y-4 max-w-3xl">
      <Link href="/patient/appointments" className="text-blue-700 hover:underline text-sm">
        &larr; Kembali
      </Link>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Detail Janji Temu</h1>
            <p className="text-gray-600 mt-1">
              Kode booking: <strong className="text-gray-900">{a.bookingCode}</strong>
            </p>
          </div>
          <AppointmentStatusBadge status={a.status} size="md" />
        </div>

        <dl className="mt-6 divide-y divide-gray-200 border-t border-gray-200">
          <Row label="Nama Pasien" value={user.name || '-'} />
          <Row label="Poliklinik" value={a.polyclinic.name} />
          <Row label="Dokter" value={a.doctor.name} />
          <Row
            label="Hari / Jam Praktek"
            value={`${dayName(dayOfWeekFromDate(visitDate))}, ${dbToTime(a.schedule.startTime)} - ${dbToTime(a.schedule.endTime)}`}
          />
          <Row label="Tanggal Kunjungan" value={formatDate(visitDate)} />
          <Row label="Nomor Antrean" value={`#${a.queueNumber}`} strong />
          <Row label="Keluhan" value={a.complaint?.trim() ? a.complaint : '-'} />
          <Row label="Dibuat pada" value={formatDateTime(a.createdAt)} />
          {showCancelReason && <Row label="Alasan Batal" value={a.cancelReason as string} />}
        </dl>

        <div className="mt-6">
          <Link
            href="/patient/appointments"
            className="inline-block px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium"
          >
            Kembali ke Daftar Janji Temu
          </Link>
        </div>

        {/*
          Tombol pembatalan hanya untuk status `terdaftar`. Komponen tetap
          ter-mount agar pesan sukses/gagal dari Server Action tidak hilang
          setelah `revalidatePath()` menyegarkan halaman; tombolnya sendiri
          tidak dirender bila `cancellable` bernilai false.
        */}
        <CancelAppointmentButton id={a.id} cancellable={a.status === 'terdaftar'} />
      </div>
    </div>
  )
}

/** Satu baris label–nilai pada kartu detail. */
function Row({
  label,
  value,
  strong = false,
}: {
  label: string
  value: string
  strong?: boolean
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-1 sm:gap-4 py-3">
      <dt className="sm:w-52 shrink-0 text-sm text-gray-500">{label}</dt>
      <dd className={strong ? 'text-xl font-bold text-gray-900' : 'text-gray-900'}>
        {value}
      </dd>
    </div>
  )
}
