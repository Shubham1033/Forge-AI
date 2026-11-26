from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List
import os

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "ForgeAI Studio"
    APP_ENV: str = "development"
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    DATABASE_URL: str = "sqlite+aiosqlite:///./forgeai.db"
    STORAGE_DIR: str = "./data_storage"
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "*"
    ]

settings = Settings()

os.makedirs(settings.STORAGE_DIR, exist_ok=True)
