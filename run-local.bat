@echo off
setlocal

cd /d "%~dp0"

REM ==============================================================================
REM Cau hinh ket noi Oracle Database & chay Local (Java API + React Vite)
REM ==============================================================================
if not defined PORT set "PORT=8080"
if not defined DB_URL set "DB_URL=jdbc:oracle:thin:@//100.110.207.115:1521/FREEPDB1"
if not defined DB_USER set "DB_USER=vphone"
if not defined DB_PASS set "DB_PASS=vphone123"
if not defined UPLOAD_DIR set "UPLOAD_DIR=storage/uploads"

if not exist data mkdir data
if not exist "%UPLOAD_DIR:/=\%" mkdir "%UPLOAD_DIR:/=\%"

echo ====================================================================
echo  VPHONE LOCAL RUNNER (Oracle Database)
echo  DB_URL  : %DB_URL%
echo  DB_USER : %DB_USER%
echo  API     : http://localhost:%PORT%
echo  Client  : http://localhost:3005
echo ====================================================================

echo [1/3] Dang bien dich Java API...
if exist api\out rmdir /s /q api\out
mkdir api\out
dir /s /b api\src\*.java > "%TEMP%\vphone_sources.txt"
javac -encoding UTF-8 -cp "api\lib\*" -d api\out @"%TEMP%\vphone_sources.txt"
set "JAVAC_ERR=%ERRORLEVEL%"
del "%TEMP%\vphone_sources.txt" 2>nul
if not "%JAVAC_ERR%"=="0" (
  echo Loi: Bien dich Java API that bai.
  exit /b %JAVAC_ERR%
)

echo [2/3] Khoi dong Java API server tren cong %PORT%...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  if not "%%a"=="0" (
    echo Dang dung tien trinh cu tren cong %PORT% ^(PID: %%a^)...
    taskkill /F /PID %%a >nul 2>&1
  )
)
start /b "" java -Djava.awt.headless=true -Doracle.jdbc.timezoneAsRegion=false -cp "api\out;api\lib\*" com.vphone.server.VPhoneServer

timeout /t 2 /nobreak >nul

echo [3/3] Khoi dong React Client (Vite) tren cong 3005...
cd /d "%~dp0client"
if not exist node_modules\.bin\vite.cmd (
  echo Chua co vite trong node_modules, dang chay npm install...
  call npm install --no-audit --no-fund
  if errorlevel 1 exit /b 1
)
call npm run dev

for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  if not "%%a"=="0" taskkill /F /PID %%a >nul 2>&1
)
