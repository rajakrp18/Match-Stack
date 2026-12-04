from pathlib import Path
from pydantic_settings import BaseSettings
from typing import List, Optional

BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_PATH = BACKEND_DIR / ".env"

class Settings(BaseSettings):
    PROJECT_NAME: str = "MatchStack"
    API_V1_STR: str = "/api/v1"
    GEMINI_API_KEY: Optional[str] = None
    GROQ_API_KEY: Optional[str] = None
    SERPER_API_KEY: Optional[str] = None
    SEARCHAPI_API_KEY: Optional[str] = None
    JSEARCH_RAPIDAPI_KEY: Optional[str] = None

    # Optional Adzuna or external job API keys
    ADZUNA_APP_ID: Optional[str] = None
    ADZUNA_APP_KEY: Optional[str] = None

    # Comma-separated origins (e.g. "https://your-app.vercel.app,http://localhost:3000" or "*")
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173,*"

    @property
    def cors_origin_list(self) -> List[str]:
        raw = (self.CORS_ORIGINS or "*").strip()
        if raw == "*":
            return ["*"]
        return [o.strip() for o in raw.split(",") if o.strip()]

    class Config:
        env_file = str(ENV_PATH)
        extra = "ignore"

settings = Settings()
