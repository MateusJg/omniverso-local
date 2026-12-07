@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\node.exe" set "PATH=%~dp0runtime;%PATH%"
where node >nul 2>&1 || (echo Node.js no encontrado. & pause & exit /b 1)
node -e "require('node:sqlite')" || (echo Se requiere Node.js 22.13+; recomendado 24 LTS. & pause & exit /b 1)
if not exist node_modules (echo Ejecute Preparar.cmd primero. & pause & exit /b 1)
if not exist dist\index.html (echo Ejecute Preparar.cmd primero. & pause & exit /b 1)
if not exist .env copy .env.example .env >nul
node --import tsx launch.mjs
pause
