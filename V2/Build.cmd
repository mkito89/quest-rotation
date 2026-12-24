@echo off
setlocal
cd /d "%~dp0"
if exist dist rmdir /s /q dist
if exist dist exit /b 1
dotnet build QuestRotation.csproj -c Release -p:Platform=x64 -p:PlatformTarget=x64 -r win-x64 -o dist --nologo
exit /b %errorlevel%
