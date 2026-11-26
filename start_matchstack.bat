@echo off
echo ========================================================
echo  MatchStack - Deterministic ATS + Freshness Job Radar
echo ========================================================
echo.
cd /d "%~dp0"

echo [*] Checking if port 8001 is free...
netstat -ano | findstr ":8001" >nul 2>&1
if %errorlevel% == 0 (
    echo [!] Port 8001 is active. Backend is ready.
) else (
    echo [*] Starting FastAPI Backend on http://127.0.0.1:8001 ...
    start "MatchStack Backend (FastAPI :8001)" cmd /k "cd /d %~dp0backend && set PYTHONPATH=%~dp0backend && .\.venv\Scripts\uvicorn app.main:app --reload --port 8001"
    echo [+] Backend starting...
    timeout /t 2 /nobreak >nul
)

echo [*] Clearing stale webpack cache if needed...
if exist "frontend\.next\cache" (
    rmdir /s /q "frontend\.next\cache" >nul 2>&1
)

echo [*] Starting Next.js Frontend on http://localhost:3000 ...
start "MatchStack Frontend (Next.js :3000)" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 3 /nobreak >nul
echo.
echo [+] MatchStack is launching!
echo     API Docs:  http://127.0.0.1:8001/docs
echo     Dashboard: http://localhost:3000
echo.
start http://localhost:3000
pause
