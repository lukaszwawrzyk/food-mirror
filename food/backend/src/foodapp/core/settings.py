import os

from fastapi import Request
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "Food"
    VERSION: str = "0.1.0"
    DESCRIPTION: str = "A food management system"

    AUTH_SECRET_KEY: str = os.environ.get("AUTH_SECRET_KEY") or "dev-secret-key"
    ACCESS_TOKEN_EXPIRES_IN: int = 600
    REFRESH_TOKEN_EXPIRES_IN: int = 60 * 60 * 24 * 30
    ACCESS_TOKEN_AUDIENCE: str = "food:auth"
    LOGIN_REDIRECT_URL: str = "/login"
    MIN_PASSWORD_LENGTH: int = 8

    # API Configuration
    API_V1_STR: str = "/api"

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:6173"]  # dev mode config

    # Database
    DATABASE_URL: str = os.environ.get("DATABASE_URL") or "postgresql+asyncpg://postgres:postgres@localhost:5433/food"

    ENV: str = os.environ.get("ENV", "dev")

    # Logging
    LOG_LEVEL: str = os.environ.get("LOG_LEVEL", "INFO")
    LOG_FILE_PATH: str | None = os.environ.get("LOG_FILE_PATH")
    LOG_FILE_MAX_BYTES: int = 10 * 1024 * 1024
    LOG_FILE_BACKUP_COUNT: int = 5

    OPENAPI_MODE: bool = False

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",  # Allow extra environment variables
    )

    def is_test(self) -> bool:
        return self.ENV == "test" or self.ENV == "testing"  # for python rules with pytest_main

    def is_dev(self) -> bool:
        return self.ENV == "dev"

    def is_prod(self) -> bool:
        return self.ENV == "prod"


def create_default_settings() -> Settings:
    return Settings()


async def get_app_settings(request: Request) -> Settings:
    return request.app.state.settings
