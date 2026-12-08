@echo off
setlocal
cd /d "%~dp0"

set "NODE_EXE="
set "NPM_CMD="

if exist "runtime\node\node.exe" (
  set "NODE_EXE=runtime\node\node.exe"
  set "NPM_CMD=runtime\node\npm.cmd"
) else (
  where node >nul 2>nul
  if not errorlevel 1 (
    set "NODE_EXE=node"
    set "NPM_CMD=npm.cmd"
  )
)

if not defined NODE_EXE (
  echo.
  echo   Node.js was not found. Downloading a portable copy - this needs internet once.
  echo.
  powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\install-node.ps1"
  if errorlevel 1 (
    echo.
    echo   Portable Node download failed. Check your connection, or install Node.js 20+
    echo   from https://nodejs.org/ and run start.bat again.
    echo.
    pause
    exit /b 1
  )
  set "NODE_EXE=runtime\node\node.exe"
  set "NPM_CMD=runtime\node\npm.cmd"
)

if not exist "server\node_modules\ws\package.json" (
  echo.
  echo   First run - installing dependencies. This needs internet once.
  echo.
  call "%NPM_CMD%" install --prefix "server" --no-audit --no-fund
  if errorlevel 1 (
    echo.
    echo   Dependency install failed. Check your connection and run start.bat again.
    echo.
    pause
    exit /b 1
  )
)

title Stream Chat Overlay
"%NODE_EXE%" "server\server.js"

echo.
echo   Server stopped.
pause
