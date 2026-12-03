@echo off
rem AGEO - Terrenos: abre o app com os lotes clicaveis (precisa do Python).
cd /d "%~dp0"
where py >/dev/null 2>nul
if %errorlevel%==0 (
  py -3 servidor_local.py
  goto fim
)
where python >/dev/null 2>nul
if %errorlevel%==0 (
  python servidor_local.py
  goto fim
)
echo.
echo Nao achei o Python neste computador.
echo Instale pelo site python.org (marque "Add python.exe to PATH") e abra este arquivo de novo.
start "" https://www.python.org/downloads/
:fim
pause
