@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
where py >nul 2>nul
if errorlevel 1 (
  python register_commands.py
) else (
  py -3 register_commands.py
)
pause
