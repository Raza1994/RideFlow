"""Application configuration loaded from environment variables."""

import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Runtime settings for RideFlow backend."""

    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./rideflow.db")
    OSRM_BASE_URL: str = os.getenv("OSRM_BASE_URL", "https://router.project-osrm.org").rstrip("/")
    NOMINATIM_BASE_URL: str = os.getenv("NOMINATIM_BASE_URL", "https://nominatim.openstreetmap.org").rstrip("/")
    NOMINATIM_USER_AGENT: str = os.getenv("NOMINATIM_USER_AGENT", "RideFlow-Workshop-App/1.0")
    AUTH_SECRET_KEY: str = os.getenv("AUTH_SECRET_KEY", "rideflow-local-dev-secret-change-in-production")
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    ]


settings = Settings()
