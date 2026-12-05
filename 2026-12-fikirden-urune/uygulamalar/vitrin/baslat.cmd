@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Vitrin
rem Prova 5313, sahne 5303.
if "%PORT%"=="" set PORT=5313
set ADRES=http://localhost:%PORT%

rem "baslat.cmd demo": yapay zeka kapali, hazir sablon metinlerle calisir.
if /i "%~1"=="demo" (
  set VITRIN_ANAHTAR_YOK=1
  set ADRES=http://localhost:%PORT%/?demo=1
)

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. Lutfen https://nodejs.org adresinden kurun.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Ilk acilis: paketler kuruluyor...
  call npm install --no-audit --no-fund
)

echo Vitrin aciliyor: %ADRES%
start "" cmd /c "timeout /t 2 /nobreak >nul & start %ADRES%"
node sunucu.js
pause
