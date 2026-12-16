@echo off
echo ==========================================
echo   SkillBridge - Serveur local (demo)
echo ==========================================
echo.
echo Ouvre sur ce PC:
echo   http://localhost:5500/index.html
echo.
echo Ouvre sur ton telephone (meme Wi-Fi):
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /R /C:"IPv4"') do (
  for /f "tokens=1" %%b in ("%%a") do echo   http://%%b:5500/index.html
)
echo.
echo (Si le telephone ne charge pas: autorise le port 5500 dans le pare-feu Windows)
echo.
cd /d "%~dp0"
py -m http.server 5500 --bind 0.0.0.0
pause
