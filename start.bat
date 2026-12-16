@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Materix Launcher

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "FORCE_BUILD="
set "NOPAUSE="

if /i "%~1"=="build" set "FORCE_BUILD=1"
if /i "%~2"=="build" set "FORCE_BUILD=1"
if /i "%~1"=="nopause" set "NOPAUSE=1"
if /i "%~2"=="nopause" set "NOPAUSE=1"

echo ==========================================================
echo   MATERIX - Academic File Manager
echo   Frontend : http://localhost:3000
echo   Backend  : http://127.0.0.1:8000  (hanya lokal)
echo ==========================================================
echo.

if not exist "%BACKEND%\.venv\Scripts\uvicorn.exe" goto :no_venv
if not exist "%FRONTEND%\node_modules" goto :no_node
if not exist "%FRONTEND%\.next" set "FORCE_BUILD=1"

echo [0/3] Membersihkan proses lama di port 3000 dan 8000...
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%scripts\stop-materix.ps1"
echo.

if defined FORCE_BUILD (
  echo [1/3] Build produksi frontend...
  pushd "%FRONTEND%"
  call npm run build
  if errorlevel 1 (
    popd
    goto :build_failed
  )
  popd
  echo.
) else (
  echo [1/3] Build frontend sudah ada, dilewati. Jalankan "start.bat build" untuk membangun ulang.
)

echo [2/3] Menjalankan backend FastAPI...
start "Materix Backend" /d "%BACKEND%" cmd /k ".venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000"

echo       Menunggu backend siap...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ok=$false; for($i=0;$i -lt 40;$i++){ try{ $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 2; if($r.StatusCode -eq 200){$ok=$true;break} }catch{ Start-Sleep -Milliseconds 500 } }; if($ok){exit 0}else{exit 1}"
if errorlevel 1 (
  echo       PERINGATAN: backend belum merespons. Cek jendela "Materix Backend".
) else (
  echo       Backend siap.
)
echo.

echo [3/3] Menjalankan frontend Next.js...
start "Materix Frontend" /d "%FRONTEND%" cmd /k "npm start"

echo.
echo ==========================================================
echo  Materix berjalan.
echo.
echo  Buka aplikasi : http://localhost:3000
echo  Akun demo     : demo@materix.app / demo12345
echo  API docs      : http://127.0.0.1:8000/docs
echo.
echo  Cloudflare Tunnel (opsional):
echo    cloudflared tunnel --url http://localhost:3000
echo ==========================================================
echo.

if not defined NOPAUSE (
  echo Tekan tombol apa saja untuk menutup jendela ini.
  pause >nul
)
exit /b 0

:build_failed
echo.
echo ERROR: Build frontend gagal. Perbaiki error di atas lalu jalankan ulang.
if not defined NOPAUSE pause
exit /b 1

:no_venv
echo ERROR: Virtualenv backend tidak ditemukan di:
echo   %BACKEND%\.venv
echo.
echo Buat dengan:
echo   cd backend
echo   python -m venv .venv
echo   .venv\Scripts\pip install -r requirements.txt
if not defined NOPAUSE pause
exit /b 1

:no_node
echo ERROR: node_modules frontend tidak ditemukan di:
echo   %FRONTEND%\node_modules
echo.
echo Jalankan:
echo   cd frontend
echo   npm install
if not defined NOPAUSE pause
exit /b 1
