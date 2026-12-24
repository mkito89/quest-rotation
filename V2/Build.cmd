@echo off
setlocal
cd /d "%~dp0"
if exist dist rmdir /s /q dist
if exist dist exit /b 1
dotnet build QuestRotation.csproj -c Release -o dist --nologo
exit /b %errorlevel%
