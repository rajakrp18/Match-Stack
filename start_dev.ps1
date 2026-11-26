# MatchStack Development Startup Script
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Starting MatchStack Engine (FastAPI + Next.js)" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# Start Backend in a background job or separate process
$backendJob = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; $env:PYTHONPATH='backend'; .\.venv\Scripts\uvicorn app.main:app --reload --port 8000" -PassThru

Write-Host "[✓] Backend running at http://127.0.0.1:8000 (Docs at /docs)" -ForegroundColor Green

# Start Frontend
Write-Host "[*] Starting Next.js Frontend at http://localhost:3000..." -ForegroundColor Yellow
cd frontend
npm run dev
