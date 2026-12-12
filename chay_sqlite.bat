@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

set "PORT=8080"
set "DB_URL=jdbc:sqlite:data/vphone.db"
set "UPLOAD_DIR=storage/uploads"
set "CLIENT_DIST_DIR=client/dist"

echo ====================================================================
echo  VPHONE WEB - CHAY VOI CO SO DU LIEU SQLITE
echo  DB_URL  : %DB_URL%
echo  Web URL : http://localhost:%PORT%
echo ====================================================================

if not exist data mkdir data
if not exist "storage\uploads" mkdir "storage\uploads"

echo [1/3] Dang bien dich ma nguon Java API...
if not exist api\out mkdir api\out
dir /s /b api\src\*.java > "%TEMP%\vphone_sources.txt"
javac -encoding UTF-8 -cp "api\lib\*" -d api\out @"%TEMP%\vphone_sources.txt"
set "JAVAC_ERR=%ERRORLEVEL%"
del "%TEMP%\vphone_sources.txt" 2>nul
if not "%JAVAC_ERR%"=="0" (
    echo [Loi] Bien dich Java that bai! Vui long kiem tra lai code.
    pause
    exit /b %JAVAC_ERR%
)

echo [2/3] Kiem tra va giai phong cong %PORT% (neu dang bi chiem)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
    if not "%%a"=="0" (
        echo Dang tat tien trinh cu PID %%a...
        taskkill /F /PID %%a >nul 2>&1
    )
)

echo [3/3] Khoi dong Web Server VPhone...
echo Mo trinh duyet: http://localhost:%PORT%
start http://localhost:%PORT%

java -Djava.awt.headless=true -cp "api\out;api\lib\*" com.vphone.server.VPhoneServer

pause
