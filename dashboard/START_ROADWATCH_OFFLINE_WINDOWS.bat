@echo off
setlocal
cd /d "%~dp0"
title RoadWatch v26 GSAP - REPAIRED SERVER
where py >nul 2>&1
if %errorlevel%==0 (
  set "PY=py -3"
) else (
  where python >nul 2>&1
  if %errorlevel%==0 (
    set "PY=python"
  ) else (
    echo [ERROR] Python was not found. Please install Python or use VS Code Live Server.
    pause
    exit /b 1
  )
)
echo =====================================================
echo   ROADWATCH v26 - REPAIRED GSAP SERVER
echo   (Do not use the OLD RoadWatch server window)
echo =====================================================
echo [1/2] Checking GSAP... Internet required only for first download.
%PY% "tools\install_gsap.py"
echo [2/2] Starting RoadWatch using the correct project folder...
%PY% "tools\serve_roadwatch.py"
if errorlevel 1 (
  echo.
  echo [ERROR] RoadWatch could not start. See the message above.
)
pause
