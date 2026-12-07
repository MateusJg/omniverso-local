@echo off
setlocal
cd /d "%~dp0"
py -3 -m venv .venv
if errorlevel 1 goto fail
.venv\Scripts\python.exe -m pip install -r tools\requirements.txt
if errorlevel 1 goto fail
.venv\Scripts\python.exe -m unittest discover -s tools -p test_local_tools.py
if errorlevel 1 goto fail
echo Herramientas listas. Reinicie OmniVerso.
pause
exit /b 0
:fail
echo Instale Python 3.11 o 3.12 con el lanzador py y vuelva a intentar.
pause
exit /b 1
