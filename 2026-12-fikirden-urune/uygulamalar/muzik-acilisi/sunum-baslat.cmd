@echo off
rem MusicAI sunum: cift tiklayinca sunucuyu baslatir, Chrome'da YENI bir pencerede once DJ aracini, sonra sunumu acar.
rem Pencerede yalnizca bu iki sekme olur: DJ solda, sunum sagda (sunumdan DJ'e Ctrl+Shift+Tab).
rem Kapatmak icin bu pencereyi kapatin (ya da icinde Ctrl+C'ye basin).
chcp 65001 >nul
title MusicAI sunum sunucusu (kapatmak icin bu pencereyi kapatin)
cd /d "%~dp0"
if not exist node_modules (
  echo Ilk calistirma: paketler kuruluyor...
  call npm install || goto :hata
)
if not exist "public\samples\tidal-drum-machines.json" (
  echo.
  echo UYARI: Davul sesleri indirilmemiş. İnternetsiz sunum davulsuz çalar, DJ aracı davul yükleyemez. İnternet varken bir kez: npm run ornekler
  echo.
)
rem Sunucu hazir olsun diye 4 sn sonra acilir: yeni pencerede once DJ (/), sonra sunum (/sunum.html).
rem --new-window: Chrome'da baska sekmeler acik olsa da bu pencerede yalnizca bu iki sekme olur.
rem Chrome yoksa Edge, o da yoksa varsayilan tarayici.
start "" /min cmd /c "timeout /t 4 /nobreak >nul & (start chrome --new-window http://localhost:5173/ http://localhost:5173/sunum.html || start msedge --new-window http://localhost:5173/ http://localhost:5173/sunum.html || (start http://localhost:5173/ & start http://localhost:5173/sunum.html))"
call npm run dev
goto :eof

:hata
echo.
echo Paketler kurulamadi. Node.js kurulu mu? https://nodejs.org
pause
