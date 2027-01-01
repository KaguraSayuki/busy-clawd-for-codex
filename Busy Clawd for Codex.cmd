@echo off
setlocal
cd /d "%~dp0"
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&b>=12?0:1)" >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 22.12 or later with npm, then try again.
  goto failed
)
set "runtime=plugins\busy-clawd-for-codex\runtime"
if not exist "%runtime%\windows\node_modules\electron\dist\electron.exe" (
  call npm.cmd run setup:windows
  if errorlevel 1 goto failed
)
node "%runtime%\live.mjs" session <nul
if errorlevel 1 goto failed
exit /b 0
:failed
pause
exit /b 1
