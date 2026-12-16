@echo off
setlocal EnableExtensions
chcp 65001 >nul
title Materix Dev Launcher

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "NOPAUSE="

if /i "%~1"=="nopause" set "NOPAUSE=1"
if /i "%~2"=="nopause" set "NOPAUSE=1"

echo ==========================================================
echo   MATERIX - Mode Development (hot reload)
echo   Frontend : http://localhost:3000
echo   Backend  : http://127.0.0.1:8000  (hanya lokal)
echo ==========================================================
echo.

if not exist "%BACKEND%\.venv\Scripts\uvicorn.exe" goto :no_venv
if not exist "%FRONTEND%\node_modules" goto :no_node

echo [0/2] Membersihkan proses lama di port 3000 dan 8000...
powershell -NoProfile -ExecutionPolicy Bypass -File "%ROOT%scripts\stop-materix.ps1"
echo.

echo [1/2] Menjalankan backend FastAPI (reload otomatis)...
start "Materix Backend (dev)" /d "%BACKEND%" cmd /k ".venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload"

echo       Menunggu backend siap...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ok=$false; for($i=0;$i -lt 40;$i++){ try{ $r=Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 2; if($r.StatusCode -eq 200){$ok=$true;break} }catch{ Start-Sleep -Milliseconds 500 } }; if($ok){exit 0}else{exit 1}"
if errorlevel 1 (
  echo       PERINGATAN: backend belum merespons. Cek jendela "Materix Backend (dev)".
) else (
  echo       Backend siap.
)
echo.

echo [2/2] Menjalankan frontend Next.js (dev server)...
start "Materix Frontend (dev)" /d "%FRONTEND%" cmd /k "npm run dev"

echo.
echo ==========================================================
echo  Materix (dev) berjalan.
echo.
echo  Buka aplikasi : http://localhost:3000
echo  Akun demo     : demo@materix.app / demo12345
echo ==========================================================
echo.

if not defined NOPAUSE (
  echo Tekan tombol apa saja untuk menutup jendela ini.
  pause >nul
)
exit /b 0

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
