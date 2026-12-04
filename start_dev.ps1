# MatchStack Development Startup Script
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Starting MatchStack Engine (FastAPI + Next.js)" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# Start Backend in a background job or separate process
$backendJob = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8001" -PassThru

Write-Host "[OK] Backend running at http://127.0.0.1:8001 (Docs at /docs)" -ForegroundColor Green

# Start Frontend
Write-Host "[*] Starting Next.js Frontend at http://localhost:3000..." -ForegroundColor Yellow
cd frontend
npm run dev
