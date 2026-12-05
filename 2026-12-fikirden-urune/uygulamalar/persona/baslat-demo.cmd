@echo off
chcp 65001 >nul
title Persona (demo modu)
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js bulunamadi. https://nodejs.org adresinden kurun. & pause & exit /b 1)
set PERSONA_DEMO=1
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process http://localhost:5304"
node server.js
pause
