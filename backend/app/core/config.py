from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "CampusVault"
    app_env: str = "development"
    api_prefix: str = "/api"
    database_url: str = "sqlite:///./data/app.db"
    secret_key: str = "dev-only-change-me"
    access_token_expire_minutes: int = 10080
    cookie_name: str = "campusvault_session"
    cookie_secure: bool = False
    cors_origins: str = "http://localhost:3000"
    storage_root: Path = Path("./storage/uploads")
    max_upload_size_mb: int = 25
    extraction_inline: bool = False
    ml_model_dir: Path = Path("./data/models")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
