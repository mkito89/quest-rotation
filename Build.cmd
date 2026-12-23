@echo off
setlocal
cd /d "%~dp0"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" (
  echo Der Windows-.NET-Framework-Compiler fehlt.
  exit /b 1
)
if not exist "dist" mkdir "dist"
echo Quest Rotation Beta wird erstellt ...
"%CSC%" /nologo /target:winexe /optimize+ /platform:anycpu /reference:System.dll /reference:System.Core.dll /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll /out:"dist\QuestRotation.exe" /resource:"Source\web\index.html",index.html /resource:"Source\web\style.css",style.css /resource:"Source\web\app.js",app.js /resource:"Source\web\community.js",community.js /resource:"Source\web\research.js",research.js /resource:"Source\web\desktop.js",desktop.js /resource:"Source\web\steam.js",steam.js /resource:"Source\web\charts.js",charts.js /resource:"Source\web\steam-library.js",steam-library.js "Source\QuestRotation.cs" "Source\SteamLibrary.cs"
if errorlevel 1 exit /b 1
echo Fertig: dist\QuestRotation.exe
exit /b 0
