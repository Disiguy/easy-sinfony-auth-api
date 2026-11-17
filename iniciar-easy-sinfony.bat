@echo off
title Easy Sinfony - API
cd /d "%~dp0"
if not exist node_modules (
  echo Instalando dependencias...
  call npm install
)
echo.
echo Abriendo la aplicacion en el navegador en unos segundos...
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000/app/index.html"
echo Iniciando la API en http://localhost:3000 (cierra esta ventana para detenerla)
call npm start
pause
