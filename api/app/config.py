"""Runtime configuration. Reads from environment so the same code runs in
local docker-compose, Railway, Render, or any other host."""

from __future__ import annotations

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Auth
    internal_api_token: str = "change-me"

    # Storage
    r2_account_id: str = ""
    r2_access_key_id: str = ""
    r2_secret_access_key: str = ""
    r2_bucket: str = "imageupscalar"
    r2_public_base_url: str = ""
    storage_local_dir: str = "./storage"

    # Redis / queue
    redis_url: str = "redis://localhost:6379/0"

    # AI backend mode: "stub" or "real"
    ai_backend: str = "stub"

    # Web webhook
    web_base_url: str = "http://localhost:3000"

    # Limits
    max_file_size_mb: int = 25

    # Service config
    api_host: str = "0.0.0.0"
    api_port: int = 8000

    @property
    def use_r2(self) -> bool:
        return all(
            [
                self.r2_account_id,
                self.r2_access_key_id,
                self.r2_secret_access_key,
                self.r2_bucket,
            ]
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
