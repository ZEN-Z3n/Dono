@echo off
setlocal
cd /d "%~dp0"
set "DONO_START_MODE="
if /i "%~1"=="--ask-key" set "DONO_START_MODE=--ask-key"
python -c "import sys;sys.exit(sys.version_info<(3,10))" >nul 2>&1
if not errorlevel 1 (
  python server.py %DONO_START_MODE%
  goto done
)
py -3 -c "import sys;sys.exit(sys.version_info<(3,10))" >nul 2>&1
if not errorlevel 1 (
  py -3 server.py %DONO_START_MODE%
  goto done
)
echo Python 3.10 or newer is needed for server features. Opening the offline app.
start "" "%~dp0Dono.html"
exit /b 0
:done
if errorlevel 1 pause
endlocal
