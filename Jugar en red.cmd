@echo off
setlocal
cd /d "%~dp0"
if not defined BUBBLE_BOTS_NODE (
  where node.exe >nul 2>nul && set "BUBBLE_BOTS_NODE=node.exe"
)
if not defined BUBBLE_BOTS_NODE if exist "%ProgramFiles%\nodejs\node.exe" set "BUBBLE_BOTS_NODE=%ProgramFiles%\nodejs\node.exe"
if not defined BUBBLE_BOTS_NODE if exist "%TEMP%\bubble-bots-node.exe" set "BUBBLE_BOTS_NODE=%TEMP%\bubble-bots-node.exe"
if not defined BUBBLE_BOTS_NODE (
  echo Instala Node.js en el PC anfitrion y abre este archivo otra vez.
  pause
  exit /b 1
)
"%BUBBLE_BOTS_NODE%" "%~dp0lan-server.cjs" --open
pause
