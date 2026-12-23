@echo off
setlocal
cd /d "%~dp0"
call Build.cmd
if errorlevel 1 (
  echo Erstellung fehlgeschlagen.
  pause
  exit /b 1
)
start "" "%~dp0dist\QuestRotation.exe"
