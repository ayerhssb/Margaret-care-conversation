from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    app_name: str = "Margaret – A Conversation in Care"
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    groq_timeout_seconds: float = 30.0

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_groq_configured(self) -> bool:
        key = self.groq_api_key.strip()
        return bool(key) and key != "your_groq_api_key_here"


@lru_cache
def get_settings() -> Settings:
    return Settings()
