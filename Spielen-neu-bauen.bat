@echo off
setlocal
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js mit npm ist nicht verfuegbar. Bitte Node.js LTS installieren und erneut starten.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Projektabhaengigkeiten werden einmalig installiert...
  call npm install
  if errorlevel 1 goto failed
)

echo Spielen.html wird neu gebaut...
call npm run build
if errorlevel 1 goto failed

echo.
echo Fertig. Spielen.html wurde aktualisiert.
pause
exit /b 0

:failed
echo.
echo Der Build ist fehlgeschlagen. Bitte die Meldung oben pruefen.
pause
exit /b 1
