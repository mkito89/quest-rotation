@echo off
setlocal
cd /d "%~dp0"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" exit /b 1
if not exist "dist" mkdir "dist"
"%CSC%" /nologo /target:exe /reference:System.dll /reference:System.Core.dll /out:"dist\SteamLibraryTests.exe" "Source\SteamLibrary.cs" "tests\SteamLibraryTests.cs"
if errorlevel 1 exit /b 1
dist\SteamLibraryTests.exe
if errorlevel 1 exit /b 1
del "dist\SteamLibraryTests.exe"
exit /b 0
