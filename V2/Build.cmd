@echo off
setlocal
cd /d "%~dp0"
dotnet build QuestRotation2.csproj -c Release -o dist --nologo
exit /b %errorlevel%
