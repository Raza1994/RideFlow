"""FastAPI application entry point for RideFlow."""

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import admin, auth, locations, rides
from app.seed import seed_database

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("rideflow")


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize database tables and seed demo accounts on startup."""
    logger.info("Initializing RideFlow database...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    logger.info("RideFlow backend ready.")
    yield


app = FastAPI(
    title="RideFlow API",
    description="Educational AI-assisted ride-booking MVP API for local development.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(locations.router)
app.include_router(rides.router)
app.include_router(admin.router)


@app.get("/api/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Simple health-check endpoint."""
    return {"status": "ok", "service": "rideflow-backend"}
