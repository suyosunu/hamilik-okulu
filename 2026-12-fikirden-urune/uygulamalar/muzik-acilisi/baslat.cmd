@echo off
rem MusicAI DJ: çift tıklayınca sunucuyu başlatır ve sayfayı Chrome'da açar.
rem Kapatmak için bu pencereyi kapatın (ya da içinde Ctrl+C'ye basın).
chcp 65001 >nul
title MusicAI DJ sunucusu (kapatmak icin bu pencereyi kapatin)
cd /d "%~dp0"
if not exist node_modules (
  echo Ilk calistirma: paketler kuruluyor...
  call npm install || goto :hata
)
rem MiniLab (Web MIDI) yalnizca Chrome/Edge'de calisir; varsayilan tarayici Firefox olsa da Chrome'da ac.
rem Sunucu hazir olsun diye birkac saniye sonra acilir. Chrome yoksa Edge, o da yoksa varsayilan tarayici.
start "" /min cmd /c "timeout /t 4 /nobreak >nul & (start chrome http://localhost:5173 || start msedge http://localhost:5173 || start http://localhost:5173)"
call npm run dev
goto :eof

:hata
echo.
echo Paketler kurulamadi. Node.js kurulu mu? https://nodejs.org
pause
