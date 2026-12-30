@echo off
cd /d "%~dp0"
where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org then run this again.
  pause
  exit /b 1
)
if not exist "node_modules\electron" (
  echo First run: downloading what the app needs. This can take a few minutes.
  call npm install
  if errorlevel 1 (
    echo The download failed. Check your internet connection and run this again.
    pause
    exit /b 1
  )
)
call npm start
if errorlevel 1 pause
