@echo off
rem Starts the portfolio site and opens it in your browser.
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and run this again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Installing packages for the first time...
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)

echo Starting the site. Press Ctrl+C to stop it.
call npm run dev -- --open
pause
