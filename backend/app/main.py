import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.routes import router as api_router

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Deterministic ATS Resume Linter, AI Resume Tailor & Multi-Source Job Search Engine",
    version="2.0.0"
)

# CORS setup driven by settings.CORS_ORIGINS env var
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-ATS-Audit", "Content-Disposition"],
)

app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
def health_check():
    return {
        "status": "healthy",
        "service": "MatchStack Engine v2",
        "version": "2.0.0",
        "features": [
            "LinkedIn & Indeed-Style Dynamic Job Search + SQLite Cache",
            "Structured Resume Parser & JD-Driven Edit Proposals",
            "Zero-Glitch Vector PDF & Native DOCX Export with Self-Audit",
            "Deterministic ATS Layout & Keyword Gap Scorer",
            "AI Application Kit (Cover Letters & Screener Q&A)"
        ]
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", "8001"))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port)
