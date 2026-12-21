@echo off
rem ================================================================
rem  Jalankan Cloudflare Quick Tunnel (*.trycloudflare.com) ke port 8000
rem  Pastikan jalankan.bat sudah berjalan terlebih dahulu.
rem  Klik dua kali file ini. Tutup jendela ini untuk menghentikan tunnel.
rem ================================================================
title Layanan SPBE - Cloudflare Tunnel
cd /d "%~dp0"

set "CF_BIN="
where cloudflared >nul 2>&1
if not errorlevel 1 (
    set "CF_BIN=cloudflared"
) else if exist "C:\Program Files (x86)\cloudflared\cloudflared.exe" (
    set "CF_BIN=C:\Program Files (x86)\cloudflared\cloudflared.exe"
) else if exist "C:\Program Files\cloudflared\cloudflared.exe" (
    set "CF_BIN=C:\Program Files\cloudflared\cloudflared.exe"
)

if "%CF_BIN%"=="" (
    echo [X] cloudflared tidak ditemukan di PATH maupun Program Files.
    echo     Pasang lewat: winget install Cloudflare.cloudflared
    pause
    exit /b 1
)

netstat -ano | findstr /r ":8000 .*LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [!] Server web di port 8000 belum terdeteksi berjalan.
    echo     Jalankan dulu jalankan.bat di jendela terpisah agar tunnel tidak error 502.
    echo.
)

echo.
echo  Membuka Cloudflare Tunnel ke http://127.0.0.1:8000 ...
echo  Salin alamat https://....trycloudflare.com yang muncul di bawah untuk akses HTTPS / uji PWA di HP.
echo  Tutup jendela ini atau tekan Ctrl+C untuk berhenti.
echo.

"%CF_BIN%" tunnel --url http://127.0.0.1:8000
pause
