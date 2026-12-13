<?php
/**
 * Helper untuk tanggal dan hari.
 */

declare(strict_types=1);

if (! function_exists('dayName')) {
    /**
     * Konversi nomor hari (1=Senin..7=Minggu) ke nama Indonesia.
     */
    function dayName(int $dayOfWeek): string
    {
        $days = [
            1 => 'Senin',
            2 => 'Selasa',
            3 => 'Rabu',
            4 => 'Kamis',
            5 => 'Jumat',
            6 => 'Sabtu',
            7 => 'Minggu',
        ];
        return $days[$dayOfWeek] ?? '-';
    }
}

if (! function_exists('dayOfWeekFromDate')) {
    /**
     * Ambil nomor hari (1=Senin..7=Minggu) dari string tanggal Y-m-d.
     * Menggunakan konvensi PHP date('N').
     */
    function dayOfWeekFromDate(string $date): int
    {
        $ts = strtotime($date);
        if ($ts === false) {
            return 0;
        }
        return (int) date('N', $ts);
    }
}

if (! function_exists('formatDate')) {
    /**
     * Format tanggal Y-m-d ke format Indonesia.
     */
    function formatDate(string $date): string
    {
        $ts = strtotime($date);
        if ($ts === false) {
            return $date;
        }
        $months = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ];
        $d = (int) date('j', $ts);
        $m = (int) date('n', $ts);
        $y = date('Y', $ts);
        return $d . ' ' . ($months[$m] ?? '') . ' ' . $y;
    }
}

if (! function_exists('today')) {
    function today(): string
    {
        return date('Y-m-d');
    }
}
