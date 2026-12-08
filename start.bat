@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .env copy .env.example .env >nul
rem เปิดเบราว์เซอร์หลังเซิร์ฟเวอร์เริ่มทำงานประมาณ 2 วินาที
start "" /min cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:3000"
node server.js
pause
