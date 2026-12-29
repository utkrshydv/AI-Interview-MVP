from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and .env."""

    openai_api_key: str = ""
    openai_base_url: str = ""
    openai_model: str = "gpt-4.1-mini"
    ai_timeout_seconds: float = 30.0

    max_resume_size_bytes: int = 5 * 1024 * 1024
    max_job_description_chars: int = 12_000
    max_profile_chars: int = 40_000

    ai_rate_limit_per_minute: int = 60
    ai_daily_call_limit: int = 300
    ai_quota_period_seconds: int = 86_400

    gnani_api_key: str = ""
    gnani_base_url: str = "https://api.vachana.ai"
    gnani_tts_model: str = "timbre-v3.0"
    gnani_tts_voice: str = "Shivani"
    gnani_tts_language: str = "en-IN"
    gnani_tts_sample_rate: int = 48_000
    gnani_stt_model: str = "prisma-v3.0"
    gnani_stt_language: str = "en-IN"
    gnani_timeout_seconds: float = 30.0
    max_audio_size_bytes: int = 10 * 1024 * 1024

    session_ttl_seconds: int = 3_600
    max_sessions: int = 100

    trust_proxy_headers: bool = False

    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    log_level: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
