@echo off
cd /d "%~dp0"
start "" /b cmd /c "timeout /t 2 >nul && start http://localhost:8080"
node server.js
pause
