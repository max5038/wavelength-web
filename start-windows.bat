@echo off
setlocal
cd /d "%~dp0"
title Wavelength

rem ---- 1. Node.js -------------------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Installing Node.js LTS with winget...
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  if errorlevel 1 (
    echo.
    echo Could not install Node.js automatically.
    echo Download the LTS installer from https://nodejs.org, install it, then run this file again.
    pause
    exit /b 1
  )
  echo.
  echo Node.js is installed. Close this window and double-click start-windows.bat again.
  pause
  exit /b 0
)
for /f "tokens=1 delims=." %%v in ('node -p "process.versions.node"') do set NODEMAJOR=%%v
if %NODEMAJOR% LSS 20 (
  echo Your Node.js is version %NODEMAJOR%, but Wavelength needs 20 or newer.
  echo Run this in PowerShell, then try again:  winget upgrade OpenJS.NodeJS.LTS
  pause
  exit /b 1
)

rem ---- 2. Dependencies (first run only) --------------------------------
if not exist node_modules\youtubei.js (
  echo Installing dependencies, this takes a minute the first time...
  call npm install --omit=dev
  if errorlevel 1 (
    echo npm install failed - see the messages above.
    pause
    exit /b 1
  )
)

rem ---- 3. Optional backup stream resolver ------------------------------
where yt-dlp >nul 2>nul
if errorlevel 1 echo Tip: for a backup way to fetch audio, run in PowerShell:  winget install yt-dlp.yt-dlp

rem ---- 4. Start -------------------------------------------------------
if "%PORT%"=="" set PORT=3000
echo.
echo Starting Wavelength on http://localhost:%PORT%
echo Keep this window open while you listen. Close it (or press Ctrl+C) to stop the server.
echo.
start "" cmd /c "timeout /t 3 >nul & start http://localhost:%PORT%"
node server.js
echo.
echo The server stopped.
pause
