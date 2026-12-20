@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js first. & pause & exit /b 1)
node relay.cjs
pause
