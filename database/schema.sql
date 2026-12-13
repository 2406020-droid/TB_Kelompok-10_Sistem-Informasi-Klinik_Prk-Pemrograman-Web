-- ============================================================================
-- Sistem Informasi Klinik & Pendaftaran Janji Temu Dokter
-- Skema Database - MySQL 8.x / MariaDB 10.4+ (Laragon)
-- ----------------------------------------------------------------------------
-- Catatan:
--   * Skrip ini hanya MEMBUAT tabel (CREATE TABLE IF NOT EXISTS).
--     Tidak ada DROP TABLE / DROP DATABASE sehingga data lama tidak terhapus.
--   * Untuk mereset database, hapus database secara manual lalu impor ulang.
--   * Jalankan dengan database kosong: lihat docs/setup.md.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

CREATE DATABASE IF NOT EXISTS klinik_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE klinik_db;

-- ----------------------------------------------------------------------------
-- 1. users
--    Menyimpan akun pasien dan admin.
--    Password disimpan sebagai hash (password_hash), bukan teks asli.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            INT UNSIGNED     NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100)     NOT NULL,
    email         VARCHAR(150)     NOT NULL,
    phone         VARCHAR(20)      NULL,
    password_hash VARCHAR(255)     NOT NULL,
    role          ENUM('admin', 'patient') NOT NULL DEFAULT 'patient',
    is_active     TINYINT(1)       NOT NULL DEFAULT 1,
    created_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP
                                   ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_role (role, is_active)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. polyclinics
--    Data poliklinik (Poli Umum, Poli Gigi, Poli Anak, dst).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS polyclinics (
    id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    name        VARCHAR(100)  NOT NULL,
    description TEXT          NULL,
    is_active   TINYINT(1)    NOT NULL DEFAULT 1,
    created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                              ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_polyclinics_name (name)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. doctors
--    Data dokter. Setiap dokter terikat pada satu poliklinik.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doctors (
    id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
    polyclinic_id INT UNSIGNED  NOT NULL,
    name          VARCHAR(100)  NOT NULL,
    str_number    VARCHAR(50)   NULL,
    specialization VARCHAR(100) NULL,
    phone         VARCHAR(20)   NULL,
    photo         VARCHAR(255)  NULL,
    is_active     TINYINT(1)    NOT NULL DEFAULT 1,
    created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_doctors_str_number (str_number),
    KEY idx_doctors_polyclinic (polyclinic_id, is_active),
    CONSTRAINT fk_doctors_polyclinic
        FOREIGN KEY (polyclinic_id) REFERENCES polyclinics (id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. doctor_schedules
--    Jadwal praktik dokter per hari.
--    day_of_week mengikuti konvensi PHP date('N'):
--        1 = Senin, 2 = Selasa, ..., 7 = Minggu.
--    quota = jumlah maksimal pasien pada satu sesi jadwal
--            untuk satu tanggal kunjungan.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doctor_schedules (
    id          INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    doctor_id   INT UNSIGNED      NOT NULL,
    day_of_week TINYINT UNSIGNED  NOT NULL COMMENT '1=Senin ... 7=Minggu',
    start_time  TIME              NOT NULL,
    end_time    TIME              NOT NULL,
    quota       SMALLINT UNSIGNED NOT NULL DEFAULT 20,
    is_active   TINYINT(1)        NOT NULL DEFAULT 1,
    created_at  DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP
                                  ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_schedules_doctor_day_time
        (doctor_id, day_of_week, start_time, end_time),
    KEY idx_schedules_doctor_day (doctor_id, day_of_week, is_active),
    CONSTRAINT fk_schedules_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctors (id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT chk_schedules_day
        CHECK (day_of_week BETWEEN 1 AND 7),
    CONSTRAINT chk_schedules_time
        CHECK (end_time > start_time),
    CONSTRAINT chk_schedules_quota
        CHECK (quota > 0)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. appointments
--    Janji temu pasien.
--
--    Status kunjungan (dikelola admin):
--      * 'terdaftar' = Terdaftar (menempati kuota & antrean aktif)
--      * 'selesai'   = Selesai Diperiksa (tetap dihitung memakai kuota)
--      * 'batal'     = Batal (tidak menempati kuota & bukan antrean aktif)
--
--    Kuota dihitung dari status 'terdaftar' DAN 'selesai'.
--    Hanya status 'batal' yang mengembalikan/membebaskan kuota.
--    Nomor antrean unik per dokter + tanggal kunjungan.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
    id               INT UNSIGNED      NOT NULL AUTO_INCREMENT,
    booking_code     VARCHAR(30)       NOT NULL,
    user_id          INT UNSIGNED      NOT NULL,
    doctor_id        INT UNSIGNED      NOT NULL,
    schedule_id      INT UNSIGNED      NOT NULL,
    polyclinic_id    INT UNSIGNED      NOT NULL,
    appointment_date DATE              NOT NULL,
    queue_number     SMALLINT UNSIGNED NOT NULL,
    complaint        TEXT              NULL,
    status           ENUM('terdaftar', 'selesai', 'batal')
                                       NOT NULL DEFAULT 'terdaftar',
    cancel_reason    VARCHAR(255)      NULL,
    cancelled_at     DATETIME          NULL,
    created_at       DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP
                                       ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_appointments_booking_code (booking_code),
    UNIQUE KEY uq_appointments_doctor_date_queue
        (doctor_id, appointment_date, queue_number),
    KEY idx_appointments_schedule_date
        (schedule_id, appointment_date, status),
    KEY idx_appointments_user_date (user_id, appointment_date),
    KEY idx_appointments_doctor_date (doctor_id, appointment_date, status),
    KEY idx_appointments_status_date (status, appointment_date),
    CONSTRAINT fk_appointments_user
        FOREIGN KEY (user_id) REFERENCES users (id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_doctor
        FOREIGN KEY (doctor_id) REFERENCES doctors (id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_schedule
        FOREIGN KEY (schedule_id) REFERENCES doctor_schedules (id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_polyclinic
        FOREIGN KEY (polyclinic_id) REFERENCES polyclinics (id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT chk_appointments_queue
        CHECK (queue_number > 0)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
