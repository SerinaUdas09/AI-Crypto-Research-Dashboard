"""Application configuration settings."""
from functools import lru_cache
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = "Crypto Research Dashboard"
    app_version: str = "1.0.0"
    debug: bool = True
    environment: str = "development"

    # API
    api_host: str = "127.0.0.1"
    api_port: int = 8000
    api_reload: bool = True

    # Database
    database_url: str = "sqlite:///./crypto_dashboard.db"

    # Market Data APIs
    coingecko_api_url: str = "https://api.coingecko.com/api/v3"
    coingecko_api_key: Optional[str] = None
    coingecko_rate_limit: int = 50

    binance_api_url: str = "https://api.binance.com"

    # Caching
    cache_ttl_seconds: int = 60
    cache_max_size: int = 1000

    # Demo Data
    use_demo_data: bool = False

    # Security
    secret_key: str = "your-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # Paper Trading Defaults
    default_virtual_balance: float = 10000.0
    default_trading_fee: float = 0.001
    default_slippage: float = 0.0005


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()