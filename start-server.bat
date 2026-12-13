@echo off
setlocal enableextensions
chcp 65001 >nul
title Sistem Informasi Klinik - Server Lokal
cd /d "%~dp0"

REM ============================================================
REM  Cara pakai:
REM    start-server.bat          -> port default 8000
REM    start-server.bat 8080     -> port kustom
REM    set NOBROWSER=1 ^& start-server.bat   -> tanpa buka browser
REM ============================================================

set "PORT=%~1"
if "%PORT%"=="" set "PORT=8000"

REM --- Cari PHP: Laragon 8.1.10, lalu versi Laragon lain, lalu PATH ---
set "PHP_EXE="
if exist "C:\laragon\bin\php\php-8.1.10-Win32-vs16-x64\php.exe" (
    set "PHP_EXE=C:\laragon\bin\php\php-8.1.10-Win32-vs16-x64\php.exe"
    goto :php_found
)
for /d %%D in ("C:\laragon\bin\php\php-*") do (
    if exist "%%~fD\php.exe" (
        set "PHP_EXE=%%~fD\php.exe"
        goto :php_found
    )
)
where php >nul 2>nul
if not errorlevel 1 set "PHP_EXE=php"

:php_found
if not defined PHP_EXE (
    echo.
    echo [GAGAL] PHP tidak ditemukan.
    echo.
    echo Solusi:
    echo   1. Pastikan Laragon terpasang di C:\laragon
    echo   2. Atau tambahkan folder php.exe ke PATH Windows
    echo.
    pause
    exit /b 1
)

REM --- Cek apakah port sudah dipakai ---
netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul
if not errorlevel 1 (
    echo.
    echo [PERINGATAN] Port %PORT% sedang digunakan aplikasi lain.
    echo Jalankan dengan port lain, contoh:
    echo     start-server.bat 8080
    echo.
    exit /b 1
)

echo ==========================================================
echo   SISTEM INFORMASI KLINIK - SERVER LOKAL
echo ==========================================================
echo   PHP   : %PHP_EXE%
echo   URL   : http://127.0.0.1:%PORT%
echo   Stop  : tekan Ctrl + C di jendela ini
echo ==========================================================
echo.
echo Menyalakan server...
echo.

REM --- Buka browser otomatis setelah server siap (kecuali NOBROWSER=1) ---
if not "%NOBROWSER%"=="1" (
    start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:%PORT%'"
)

"%PHP_EXE%" -S 127.0.0.1:%PORT% -t public public/router.php

echo.
echo Server sudah berhenti.
pause
