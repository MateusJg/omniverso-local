@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\node.exe" set "PATH=%~dp0runtime;%PATH%"
where npm.cmd >nul 2>&1 || (echo Instale Node.js 24 LTS o copie su ZIP oficial en runtime. & pause & exit /b 1)
node -e "require('node:sqlite')" || goto fail
if not exist .env copy .env.example .env >nul
call npm install --include=dev
if errorlevel 1 goto fail
call npm test
if errorlevel 1 goto fail
call npm run clean
if errorlevel 1 goto fail
call npm run build
if errorlevel 1 goto fail
echo Preparacion terminada. Ejecute Iniciar.cmd.
pause
exit /b 0
:fail
echo Error de preparacion. Revise los mensajes anteriores.
pause
exit /b 1
