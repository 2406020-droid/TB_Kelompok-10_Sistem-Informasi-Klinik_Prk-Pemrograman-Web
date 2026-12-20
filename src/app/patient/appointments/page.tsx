import Link from 'next/link'
import { requirePatient } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import {
  dbToDate,
  dbToTime,
  dayName,
  dayOfWeekFromDate,
  formatDate,
} from '@/lib/utils'
import AppointmentStatusBadge from '@/components/patient/AppointmentStatusBadge'

/**
 * Daftar janji temu milik pasien yang sedang login.
 *
 * Mengikuti `legacy/app/Models/Appointment.php::forUser()`:
 * filter `user_id`, urut `appointment_date DESC, queue_number DESC`.
 * Status aktif dokter/poliklinik/jadwal **tidak** difilter agar riwayat
 * tetap tampil walau datanya sudah dinonaktifkan (lihat SPEC §4.9).
 */
export default async function PatientAppointmentsPage() {
  const user = await requirePatient()

  const appointments = await prisma.appointment.findMany({
    where: { userId: user.id },
    orderBy: [{ appointmentDate: 'desc' }, { queueNumber: 'desc' }],
    select: {
      id: true,
      bookingCode: true,
      appointmentDate: true,
      queueNumber: true,
      status: true,
      // Poliklinik diambil dari relasi `appointments.polyclinic_id`,
      // bukan dari dokter, agar tetap sesuai poliklinik saat pendaftaran.
      polyclinic: { select: { name: true } },
      doctor: { select: { name: true } },
      schedule: { select: { startTime: true, endTime: true } },
    },
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Janji Temu Saya</h1>
          <p className="text-gray-500 text-sm">
            Seluruh janji temu yang terdaftar pada akun Anda.
          </p>
        </div>
        <Link
          href="/patient/appointments/create"
          className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium"
        >
          + Daftar Janji Temu
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-3 font-semibold text-gray-700">Kode Booking</th>
              <th className="text-left p-3 font-semibold text-gray-700">Tanggal</th>
              <th className="text-left p-3 font-semibold text-gray-700">Poliklinik / Dokter</th>
              <th className="text-left p-3 font-semibold text-gray-700">Waktu</th>
              <th className="text-left p-3 font-semibold text-gray-700">No. Antrean</th>
              <th className="text-left p-3 font-semibold text-gray-700">Status</th>
              <th className="text-left p-3 font-semibold text-gray-700">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {appointments.length === 0 ? (
              <tr>
                <td className="p-4 text-gray-500" colSpan={7}>
                  Belum ada janji temu. Silakan daftar untuk memilih dokter dan jadwal.
                </td>
              </tr>
            ) : (
              appointments.map((a) => {
                // Tanggal DATE dibaca apa adanya lewat UTC, lalu nama hari
                // dihitung dari tanggal itu (bukan dari schedule.dayOfWeek).
                const date = dbToDate(a.appointmentDate)
                return (
                  <tr key={a.id} className="border-b last:border-0">
                    <td className="p-3 font-medium text-gray-900">{a.bookingCode}</td>
                    <td className="p-3 text-gray-600">
                      {formatDate(date)}
                      <br />
                      <small className="text-gray-500">{dayName(dayOfWeekFromDate(date))}</small>
                    </td>
                    <td className="p-3 text-gray-600">
                      {a.polyclinic.name}
                      <br />
                      <small className="text-gray-500">{a.doctor.name}</small>
                    </td>
                    <td className="p-3 text-gray-600">
                      {dbToTime(a.schedule.startTime)} - {dbToTime(a.schedule.endTime)}
                    </td>
                    <td className="p-3">
                      <strong className="text-gray-900">#{a.queueNumber}</strong>
                    </td>
                    <td className="p-3">
                      <AppointmentStatusBadge status={a.status} />
                    </td>
                    <td className="p-3">
                      <Link
                        href={`/patient/appointments/${a.id}`}
                        className="text-blue-700 hover:underline font-medium"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
