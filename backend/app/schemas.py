"""Pydantic request and response schemas."""

from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class UserSummary(BaseModel):
    id: int
    name: str
    email: str
    role: str
    vehicle_type: str | None = None

    model_config = {"from_attributes": True}


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


class LocationSuggestion(BaseModel):
    display_name: str
    short_name: str
    lat: float
    lng: float
    address_type: str | None = None


class RoutePreviewRequest(BaseModel):
    pickup_lat: float = Field(..., ge=-90, le=90)
    pickup_lng: float = Field(..., ge=-180, le=180)
    destination_lat: float = Field(..., ge=-90, le=90)
    destination_lng: float = Field(..., ge=-180, le=180)


class VehicleFareEstimate(BaseModel):
    vehicle_type: str
    multiplier: float
    fare: float


class RoutePreviewResponse(BaseModel):
    distance_km: float
    duration_min: float
    geometry: dict[str, Any]
    source: str
    fares: list[VehicleFareEstimate]


class RideCreateRequest(BaseModel):
    # Intentionally permissive on some fields for educational validation exercises
    pickup_name: str = ""
    pickup_lat: float
    pickup_lng: float
    destination_name: str = ""
    destination_lat: float
    destination_lng: float
    road_distance_km: float
    estimated_duration_min: float
    vehicle_type: str


class RideResponse(BaseModel):
    id: int
    passenger_id: int
    driver_id: int | None = None
    passenger_name: str | None = None
    passenger_email: str | None = None
    driver_name: str | None = None
    driver_email: str | None = None
    pickup_name: str
    pickup_lat: float
    pickup_lng: float
    destination_name: str
    destination_lat: float
    destination_lng: float
    road_distance_km: float
    estimated_duration_min: float
    vehicle_type: str
    fare: float
    status: str
    created_at: datetime
    updated_at: datetime


class AdminStatusCounts(BaseModel):
    requested: int
    accepted: int
    started: int
    completed: int
    cancelled: int


class AdminDashboardResponse(BaseModel):
    total_rides: int
    status_counts: AdminStatusCounts
    recent_rides: list[RideResponse]
