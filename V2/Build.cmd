@echo off
setlocal
cd /d "%~dp0"
set "CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%CSC%" exit /b 1
if not exist dist mkdir dist
"%CSC%" /nologo /target:winexe /optimize+ /platform:anycpu /reference:System.dll /reference:System.Core.dll /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll /out:dist\QuestRotation2.exe /resource:web\index.html,index.html /resource:web\style.css,style.css /resource:web\app.js,app.js /resource:web\engine.js,engine.js /resource:web\catalog.js,catalog.js /resource:web\research.js,research.js /resource:web\desktop.js,desktop.js /resource:web\charts.js,charts.js /resource:web\steam-library.js,steam-library.js QuestRotation.cs ..\Source\SteamLibrary.cs
exit /b %errorlevel%
