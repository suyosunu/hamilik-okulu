@echo off
chcp 65001 >nul
title Kime? (prova, port 5311)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi. https://nodejs.org adresinden kurup tekrar deneyin.
  pause
  exit /b 1
)

rem Ilk acilista Claude kutuphanesini kur. Kurulamazsa uygulama demo modunda calisir.
if not exist "node_modules\@anthropic-ai\sdk" (
  echo Ilk kurulum yapiliyor...
  call npm install --no-audit --no-fund
)

echo Kime? baslatiliyor: http://localhost:5311
echo Kapatmak icin bu pencereyi kapatin.
rem --ac: sunucu hazir olunca tarayiciyi acar.
rem "baslat.cmd --demo" ile anahtar olsa bile demo modunda acilir.
node server.js --ac %*
pause
