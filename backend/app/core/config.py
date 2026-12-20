"""Core application settings loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_ENV = str(Path(__file__).resolve().parents[2] / ".env")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=_BACKEND_ENV,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # App
    APP_NAME: str = "MUSAFIR Backend"
    APP_ENV: str = "development"
    DEBUG: bool = False
    LOG_LEVEL: str = "INFO"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # AWS / DynamoDB
    AWS_REGION: str = "ap-south-1"
    WT_USERS_TABLE: str = "WT_Users_dev"
    WT_TRIPS_TABLE: str = "WT_Trips_dev"
    WT_DESTINATIONS_TABLE: str = "WT_Destinations_dev"
    WT_DATA_ORIGIN: str = "PRODUCTION"
    DYNAMODB_ENDPOINT_URL: str = ""

    # Cognito
    COGNITO_REGION: str = "ap-south-1"
    COGNITO_USER_POOL_ID: str = ""
    COGNITO_CLIENT_ID: str = ""

    # AI Provider
    AI_PROVIDER: str = "openai"
    AI_API_KEY: str = ""
    AI_MODEL: str = "gpt-4o-mini"
    AI_BASE_URL: str = "https://api.openai.com/v1"
    AI_TIMEOUT_SECONDS: int = 30

    # Open-Meteo
    OPEN_METEO_GEOCODING_URL: str = "https://geocoding-api.open-meteo.com/v1/search"
    OPEN_METEO_FORECAST_URL: str = "https://api.open-meteo.com/v1/forecast"
    OPEN_METEO_TIMEOUT_SECONDS: int = 10

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def cognito_configured(self) -> bool:
        return bool(self.COGNITO_USER_POOL_ID.strip() and self.COGNITO_CLIENT_ID.strip())

    @property
    def ai_configured(self) -> bool:
        return bool(self.AI_API_KEY.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
