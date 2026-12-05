@echo off
chcp 65001 >nul
if "%UYAR_DEMO%"=="1" (title Uyar DEMO - http://localhost:5312) else (title Uyar - http://localhost:5312)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden kurup tekrar deneyin.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Ilk calistirma: paketler kuruluyor...
  call npm install --no-audit --no-fund
)

start "" http://localhost:5312
echo Uyar calisiyor. Kapatmak icin bu pencereyi kapatin.
node sunucu.js
pause
