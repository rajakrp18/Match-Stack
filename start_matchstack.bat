@echo off
echo ========================================================
echo  Starting MatchStack (FastAPI Engine + Next.js Radar)
echo ========================================================
echo.

cd /d "%~dp0"

echo [*] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "MatchStack Backend (FastAPI)" cmd /k "cd backend && set PYTHONPATH=backend && .\.venv\Scripts\uvicorn app.main:app --reload --port 8000"

timeout /t 2 /nobreak >nul

echo [*] Starting Next.js Frontend on http://localhost:3000 ...
start "MatchStack Frontend (Next.js)" cmd /k "cd frontend && npm run dev"

timeout /t 3 /nobreak >nul
echo.
echo [✓] MatchStack is booting up!
echo Opening browser at http://localhost:3000 ...
start http://localhost:3000

echo.
echo Press any key to exit this launcher window...
pause >nul
