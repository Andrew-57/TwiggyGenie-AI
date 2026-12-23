from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    ENVIRONMENT: str = "development"  # development, staging, production
    DEBUG: bool = False

    DATABASE_URL: str = "sqlite:///./twiggy.db"
    JWT_SECRET: str = "twiggy-genie-dev-secret-change-in-prod"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 7

    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:8080,http://127.0.0.1:3000,http://127.0.0.1:8080"
    ALLOW_EVAL_PRIVILEGED_ROLES: bool = True

    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_MAX_REQUESTS: int = 120
    RATE_LIMIT_WINDOW_SECONDS: int = 60

    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "google/gemini-3.8-flash"
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    OPENROUTER_TIMEOUT: int = 60

    MODEL_BASE_URL: str = "https://openrouter.ai/api/v1"
    MODEL_NAME: str = "google/gemini-3.8-flash"

    COMMERCE_API_URL: str = "http://localhost:8000"
    MCP_SERVER_URL: str = "http://localhost:8001/mcp"

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]
        return origins if origins else ["http://localhost:8080"]


settings = Settings()
