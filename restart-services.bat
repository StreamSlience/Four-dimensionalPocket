@echo off
setlocal enabledelayedexpansion
echo ========================================
echo        Kafka Service Restart Script
echo ========================================
echo.

echo [%time%] Stopping frontend and backend services...
echo.

REM Stop frontend service (npm run dev)
echo [%time%] Stopping frontend service...
taskkill /f /im node.exe >nul 2>&1
if %errorlevel% equ 0 (
    echo [%time%] Frontend service stopped successfully
) else (
    echo [%time%] Frontend service was not running or already stopped
)

REM Stop backend service (Spring Boot)
echo [%time%] Stopping backend service...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8080" ^| find "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>&1
    if !errorlevel! equ 0 (
        echo [%time%] Backend service stopped successfully (PID: %%a)
    )
)

REM Stop any Java processes
taskkill /f /im java.exe >nul 2>&1
if %errorlevel% equ 0 (
    echo [%time%] Java processes stopped successfully
) else (
    echo [%time%] Java processes were not running or already stopped
)

echo.
echo [%time%] Waiting for services to stop completely...
timeout /t 3 /nobreak >nul
echo.

echo [%time%] Starting backend service...
start "Kafka Backend" cmd /c "cd /d %~dp0backend && mvnw.cmd spring-boot:run"
echo [%time%] Backend service start command executed
echo.

echo [%time%] Waiting for backend service initialization...
timeout /t 5 /nobreak >nul
echo.

echo [%time%] Starting frontend service...
start "Kafka Frontend" cmd /c "cd /d %~dp0 && npm run dev"
echo [%time%] Frontend service start command executed
echo.

echo ========================================
echo        Service Restart Complete!
echo ========================================
echo.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:8080
echo.
echo Please wait a few seconds for services to fully start...
echo Check the newly opened command windows for service status
echo.
echo Press any key to exit...
pause >nul