@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
where py >nul 2>nul
if errorlevel 1 (
  set "PYTHON=python"
) else (
  set "PYTHON=py -3"
)
echo [1] Bot-Einladungslink erzeugen
echo [2] Setup-Vorschau ohne Aenderungen
echo [3] Discord-Server einrichten
echo [4] Neue Version ankuendigen
echo [5] Release-Watcher starten
choice /c 12345 /n /m "Auswahl: "
if errorlevel 5 (set "MODE=watch") else if errorlevel 4 (set "MODE=announce") else if errorlevel 3 (set "MODE=setup") else if errorlevel 2 (set "MODE=plan") else (set "MODE=invite")
%PYTHON% quest_bot.py %MODE%
pause
