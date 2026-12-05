@echo off
chcp 65001 >nul
title Persona
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js bulunamadi. https://nodejs.org adresinden kurun. & pause & exit /b 1)
if not exist node_modules (
  echo Ilk calistirma: paketler kuruluyor...
  call npm install --no-audit --no-fund >nul 2>nul
)
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process http://localhost:5304"
node server.js
pause
