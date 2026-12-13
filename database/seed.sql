-- ============================================================================
-- Sistem Informasi Klinik & Pendaftaran Janji Temu Dokter
-- Data Awal (Seeder) - MySQL 8.x / MariaDB 10.4+
-- ----------------------------------------------------------------------------
-- Isi:
--   1) Akun admin awal (password berupa HASH, bukan teks asli)
--   2) Contoh poliklinik, dokter, dan jadwal praktik untuk pengujian lokal
--
-- PENTING:
--   * Jalankan setelah database/schema.sql.
--   * Kredensial admin dan cara mengganti password ada di docs/setup.md.
--   * Seeder ini idempoten: aman dijalankan ulang tanpa membuat data ganda.
-- ============================================================================

USE klinik_db;

SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- ----------------------------------------------------------------------------
-- 1) Akun admin awal
--    Email    : admin@klinik.local
--    Password : TIDAK di-hardcode di skrip maupun dokumentasi.
--    Kolom password_hash menyimpan hash bcrypt dari password acak kuat.
--    Password admin disetel dengan aman lewat:
--        php scripts/set-admin-password.php admin@klinik.local
--    (lihat docs/setup.md — bagian ganti password admin).
--    Tidak ada password teks asli yang disimpan di database.
-- ----------------------------------------------------------------------------
INSERT INTO users (name, email, phone, password_hash, role, is_active)
SELECT 'Administrator Klinik',
       'admin@klinik.local',
       '0210000000',
       '$2y$10$2/9gjkedhYLlm9RAbGOKJOyrdq.3UpWAR.SIeC4rdY13cuF8Afb5e',
       'admin',
       1
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'admin@klinik.local'
);

-- ----------------------------------------------------------------------------
-- 2) Contoh poliklinik
-- ----------------------------------------------------------------------------
INSERT INTO polyclinics (id, name, description, is_active) VALUES
    (1, 'Poli Umum',
        'Pelayanan pemeriksaan kesehatan umum dan konsultasi dokter umum.', 1),
    (2, 'Poli Gigi',
        'Pelayanan kesehatan gigi dan mulut oleh dokter gigi.', 1),
    (3, 'Poli Anak',
        'Pelayanan kesehatan anak, imunisasi, dan konsultasi tumbuh kembang.', 1)
ON DUPLICATE KEY UPDATE
    name        = VALUES(name),
    description = VALUES(description),
    is_active   = VALUES(is_active);

-- ----------------------------------------------------------------------------
-- 3) Contoh dokter
-- ----------------------------------------------------------------------------
INSERT INTO doctors
    (id, polyclinic_id, name, str_number, specialization, phone, is_active)
VALUES
    (1, 1, 'dr. Andi Pratama',   'STR-0001', 'Dokter Umum',  '081200000001', 1),
    (2, 2, 'drg. Sinta Maharani','STR-0002', 'Dokter Gigi',  '081200000002', 1),
    (3, 3, 'dr. Rina Kartika',   'STR-0003', 'Dokter Anak',  '081200000003', 1)
ON DUPLICATE KEY UPDATE
    polyclinic_id  = VALUES(polyclinic_id),
    name           = VALUES(name),
    str_number     = VALUES(str_number),
    specialization = VALUES(specialization),
    phone          = VALUES(phone),
    is_active      = VALUES(is_active);

-- ----------------------------------------------------------------------------
-- 4) Contoh jadwal praktik
--    day_of_week: 1=Senin, 2=Selasa, 3=Rabu, 4=Kamis, 5=Jumat,
--                 6=Sabtu, 7=Minggu
-- ----------------------------------------------------------------------------
INSERT INTO doctor_schedules
    (id, doctor_id, day_of_week, start_time, end_time, quota, is_active)
VALUES
    -- dr. Andi Pratama (Poli Umum)
    (1, 1, 1, '08:00:00', '12:00:00', 20, 1),  -- Senin pagi
    (2, 1, 3, '16:00:00', '19:00:00', 15, 1),  -- Rabu sore
    -- drg. Sinta Maharani (Poli Gigi)
    (3, 2, 2, '09:00:00', '13:00:00', 12, 1),  -- Selasa pagi
    (4, 2, 4, '09:00:00', '13:00:00', 12, 1),  -- Kamis pagi
    -- dr. Rina Kartika (Poli Anak)
    (5, 3, 5, '08:00:00', '11:00:00', 15, 1),  -- Jumat pagi
    (6, 3, 6, '08:00:00', '11:00:00', 10, 1)   -- Sabtu pagi
ON DUPLICATE KEY UPDATE
    doctor_id   = VALUES(doctor_id),
    day_of_week = VALUES(day_of_week),
    start_time  = VALUES(start_time),
    end_time    = VALUES(end_time),
    quota       = VALUES(quota),
    is_active   = VALUES(is_active);
