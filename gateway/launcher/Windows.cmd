@echo off
setlocal
pushd "%~dp0" || exit /b 1
where py >nul 2>&1
if errorlevel 1 (
  python start.py %*
) else (
  py -3 start.py %*
)
set "exitCode=%errorlevel%"
popd
if not "%exitCode%"=="0" if "%~1"=="" pause
exit /b %exitCode%
