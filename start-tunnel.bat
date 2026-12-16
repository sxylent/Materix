@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Materix Cloudflare Tunnel

set "NOPAUSE="
if /i "%~1"=="nopause" set "NOPAUSE=1"

echo ==========================================================
echo   MATERIX - Cloudflare Quick Tunnel
echo   Tunnel hanya membuka frontend (localhost:3000).
echo   Backend FastAPI tetap privat di 127.0.0.1:8000.
echo ==========================================================
echo.

where cloudflared >nul 2>nul
if errorlevel 1 goto :no_cloudflared

powershell -NoProfile -ExecutionPolicy Bypass -Command "$ok=$false; try{ $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:3000' -TimeoutSec 3; if($r.StatusCode -ge 200){$ok=$true} }catch{}; if($ok){exit 0}else{exit 1}"
if errorlevel 1 (
  echo PERINGATAN: frontend belum berjalan di http://localhost:3000.
  echo Jalankan start.bat terlebih dahulu, lalu jalankan file ini lagi.
  echo.
  if not defined NOPAUSE pause
  exit /b 1
)

echo Membuka tunnel... URL publik akan muncul di jendela ini.
echo Tekan CTRL+C di jendela tunnel untuk menghentikannya.
echo.
start "Materix Tunnel" cmd /k "cloudflared tunnel --url http://localhost:3000"

echo Tunnel dijalankan di jendela terpisah.
echo.
if not defined NOPAUSE (
  echo Tekan tombol apa saja untuk menutup jendela ini.
  pause >nul
)
exit /b 0

:no_cloudflared
echo ERROR: cloudflared tidak ditemukan di PATH.
echo.
echo Instal Cloudflare Tunnel terlebih dahulu:
echo   winget install --id Cloudflare.cloudflared
echo atau unduh dari https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
if not defined NOPAUSE pause
exit /b 1
