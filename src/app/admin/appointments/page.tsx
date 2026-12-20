import { requireAdmin } from '@/lib/guards'
import { prisma } from '@/lib/prisma'
import {
  dbToDate,
  dbToTime,
  dateToDb,
  formatDate,
  isValidDateOnly,
} from '@/lib/utils'
import AppointmentStatusBadge from '@/components/patient/AppointmentStatusBadge'
import StatusSelect from '@/components/admin/StatusSelect'

/** Status yang boleh dipakai sebagai filter, sama dengan `Appointment::all()` legacy. */
const ALLOWED_STATUS = ['terdaftar', 'selesai', 'batal'] as const
type AllowedStatus = (typeof ALLOWED_STATUS)[number]

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * Rekap seluruh janji temu (semua pasien) untuk admin.
 *
 * Mengikuti `legacy/app/Controllers/Admin/AppointmentController.php::index()`
 * dan `legacy/app/Models/Appointment.php::all()`:
 *
 * - filter opsional `?date=YYYY-MM-DD` dan `?status=terdaftar|selesai|batal`;
 * - filter yang tidak valid **tidak** membuat halaman error: nilainya
 *   dibuang, pesan kesalahan ditampilkan, dan daftar dikembalikan ke semua data;
 * - urutan `appointment_date DESC, queue_number ASC` (perhatikan `ASC` pada
 *   antrean — berbeda dari daftar pasien yang memakai `DESC`);
 * - empty state "Tidak ada data janji temu.".
 *
 * Halaman ini hanya membaca data. Perubahan status dilakukan lewat komponen
 * `StatusSelect` pada setiap baris, yang memanggil `appointmentStatusAction`.
 */
export default async function AdminAppointmentsPage({
  searchParams,
}: {
  searchParams: { date?: string; status?: string }
}) {
  await requireAdmin()

  const errors: string[] = []

  // Validasi filter tanggal. Pola `YYYY-MM-DD` saja tidak cukup: nilai seperti
  // `2026-02-31` lolos regex tetapi bukan tanggal nyata, dan meneruskannya ke
  // query akan melempar error.
  let date = (searchParams.date ?? '').trim()
  if (date !== '') {
    if (!DATE_PATTERN.test(date)) {
      errors.push('Format tanggal tidak valid.')
      date = ''
    } else if (!isValidDateOnly(date)) {
      errors.push('Format tanggal tidak valid.')
      date = ''
    }
  }

  // Validasi filter status; nilai di luar daftar dibuang agar daftar tetap tampil.
  let status = (searchParams.status ?? '').trim()
  if (status !== '' && !ALLOWED_STATUS.includes(status as AllowedStatus)) {
    errors.push('Status tidak valid.')
    status = ''
  }

  // Relasi diambil lewat `include` (setara JOIN legacy). `isActive` sengaja
  // tidak difilter agar riwayat tetap tampil walau data master nonaktif.
  const appointments = await prisma.appointment.findMany({
    where: {
      ...(date !== '' ? { appointmentDate: dateToDb(date) } : {}),
      ...(status !== '' ? { status } : {}),
    },
    orderBy: [{ appointmentDate: 'desc' }, { queueNumber: 'asc' }],
    select: {
      id: true,
      bookingCode: true,
      appointmentDate: true,
      queueNumber: true,
      status: true,
      user: { select: { name: true } },
      polyclinic: { select: { name: true } },
      doctor: { select: { name: true } },
      schedule: { select: { startTime: true, endTime: true } },
    },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Rekap Janji Temu</h1>
        <p className="text-gray-500 text-sm">
          Seluruh janji temu pasien, terbaru lebih dulu.
        </p>
      </div>

      {errors.map((msg) => (
        <div
          key={msg}
          role="alert"
          className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm"
        >
          {msg}
        </div>
      ))}

      {/* Filter memakai GET biasa (bukan Server Action) karena hanya membaca. */}
      <form
        method="get"
        action="/admin/appointments"
        className="bg-white rounded-lg shadow p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex flex-col">
          <label htmlFor="date" className="text-sm font-medium text-gray-700 mb-1">
            Tanggal
          </label>
          <input
            type="date"
            id="date"
            name="date"
            defaultValue={date}
            className="px-3 py-2 border border-gray-300 rounded text-sm"
          />
        </div>

        <div className="flex flex-col">
          <label htmlFor="status" className="text-sm font-medium text-gray-700 mb-1">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status}
            className="px-3 py-2 border border-gray-300 rounded text-sm"
          >
            <option value="">-- Semua Status --</option>
            <option value="terdaftar">Terdaftar</option>
            <option value="selesai">Selesai Diperiksa</option>
            <option value="batal">Batal</option>
          </select>
        </div>

        <button
          type="submit"
          className="px-4 py-2 bg-blue-700 text-white rounded hover:bg-blue-800 text-sm font-medium"
        >
          Filter
        </button>
        <a
          href="/admin/appointments"
          className="px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 text-sm font-medium"
        >
          Reset
        </a>
      </form>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-3 font-semibold text-gray-700">Kode</th>
              <th className="text-left p-3 font-semibold text-gray-700">Pasien</th>
              <th className="text-left p-3 font-semibold text-gray-700">Poli / Dokter</th>
              <th className="text-left p-3 font-semibold text-gray-700">Tanggal</th>
              <th className="text-left p-3 font-semibold text-gray-700">Jam</th>
              <th className="text-left p-3 font-semibold text-gray-700">Antrean</th>
              <th className="text-left p-3 font-semibold text-gray-700">Status</th>
              <th className="text-left p-3 font-semibold text-gray-700">Ubah Status</th>
            </tr>
          </thead>
          <tbody>
            {appointments.length === 0 ? (
              <tr>
                <td className="p-4 text-gray-500" colSpan={8}>
                  Tidak ada data janji temu.
                </td>
              </tr>
            ) : (
              appointments.map((a) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="p-3 font-medium text-gray-900">{a.bookingCode}</td>
                  <td className="p-3 text-gray-600">{a.user.name}</td>
                  <td className="p-3 text-gray-600">
                    {a.polyclinic.name}
                    <br />
                    <small className="text-gray-500">{a.doctor.name}</small>
                  </td>
                  <td className="p-3 text-gray-600">
                    {formatDate(dbToDate(a.appointmentDate))}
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
                    <StatusSelect id={a.id} status={a.status} />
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
