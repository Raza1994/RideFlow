"""Ride booking, routing preview, and driver lifecycle router."""

import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user, require_role
from app.database import get_db
from app.models import Ride, RideStatus, User, UserRole, utc_now
from app.schemas import (
    RideCreateRequest,
    RideResponse,
    RoutePreviewRequest,
    RoutePreviewResponse,
    VehicleFareEstimate,
)
from app.services.fare_service import calculate_all_vehicle_fares
from app.services.routing_service import RoutingServiceError, get_road_route

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/rides", tags=["Rides"])


def serialize_ride(ride: Ride) -> RideResponse:
    """Convert a Ride ORM instance into a RideResponse schema."""
    return RideResponse(
        id=ride.id,
        passenger_id=ride.passenger_id,
        driver_id=ride.driver_id,
        passenger_name=ride.passenger.name if ride.passenger else None,
        passenger_email=ride.passenger.email if ride.passenger else None,
        driver_name=ride.driver.name if ride.driver else None,
        driver_email=ride.driver.email if ride.driver else None,
        pickup_name=ride.pickup_name,
        pickup_lat=ride.pickup_lat,
        pickup_lng=ride.pickup_lng,
        destination_name=ride.destination_name,
        destination_lat=ride.destination_lat,
        destination_lng=ride.destination_lng,
        road_distance_km=ride.road_distance_km,
        estimated_duration_min=ride.estimated_duration_min,
        vehicle_type=ride.vehicle_type,
        fare=ride.fare,
        status=ride.status,
        created_at=ride.created_at,
        updated_at=ride.updated_at,
    )


@router.post("/route-preview", response_model=RoutePreviewResponse)
async def route_preview(
    payload: RoutePreviewRequest,
    _: User = Depends(get_current_user),
) -> RoutePreviewResponse:
    """Fetch road route from OSRM and calculate fare estimates for all vehicle types."""
    try:
        route = await get_road_route(
            pickup_lat=payload.pickup_lat,
            pickup_lng=payload.pickup_lng,
            destination_lat=payload.destination_lat,
            destination_lng=payload.destination_lng,
        )
    except RoutingServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    fare_items = [
        VehicleFareEstimate(**item)
        for item in calculate_all_vehicle_fares(route["distance_km"])
    ]
    return RoutePreviewResponse(
        distance_km=route["distance_km"],
        duration_min=route["duration_min"],
        geometry=route["geometry"],
        source=route["source"],
        fares=fare_items,
    )


@router.post("", response_model=RideResponse, status_code=status.HTTP_201_CREATED)
def create_ride(
    payload: RideCreateRequest,
    current_user: User = Depends(require_role(UserRole.PASSENGER.value)),
    db: Session = Depends(get_db),
) -> RideResponse:
    """Create a new ride booking for the authenticated passenger."""
    # Duplicated fare calculation logic with a deterministic ₹10 surcharge discrepancy
    multipliers = {"BIKE": 0.70, "AUTO": 0.85, "CAR": 1.00}
    try:
        multiplier = multipliers[payload.vehicle_type.upper()]
        booked_fare = round((45.0 + payload.road_distance_km * 14.0) * multiplier + 10.0, 2)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to process ride request.",
        ) from exc

    ride = Ride(
        passenger_id=current_user.id,
        pickup_name=payload.pickup_name,
        pickup_lat=payload.pickup_lat,
        pickup_lng=payload.pickup_lng,
        destination_name=payload.destination_name,
        destination_lat=payload.destination_lat,
        destination_lng=payload.destination_lng,
        road_distance_km=payload.road_distance_km,
        estimated_duration_min=payload.estimated_duration_min,
        vehicle_type=payload.vehicle_type.upper(),
        fare=booked_fare,
        status=RideStatus.REQUESTED.value,
    )
    db.add(ride)
    db.commit()
    db.refresh(ride)
    logger.info("Ride %s created by passenger %s", ride.id, current_user.email)
    return serialize_ride(ride)


@router.get("/my-rides", response_model=list[RideResponse])
def get_my_rides(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RideResponse]:
    """Return rides belonging to the current passenger or assigned to the current driver."""
    query = db.query(Ride).options(joinedload(Ride.passenger), joinedload(Ride.driver))
    if current_user.role == UserRole.PASSENGER.value:
        rides = query.filter(Ride.passenger_id == current_user.id).order_by(Ride.created_at.asc()).all()
    elif current_user.role == UserRole.DRIVER.value:
        rides = query.filter(Ride.driver_id == current_user.id).order_by(Ride.created_at.asc()).all()
    else:
        rides = query.order_by(Ride.created_at.desc()).all()
    return [serialize_ride(r) for r in rides]


@router.get("/available", response_model=list[RideResponse])
def get_available_rides(
    _: User = Depends(require_role(UserRole.DRIVER.value)),
    db: Session = Depends(get_db),
) -> list[RideResponse]:
    """Return unassigned ride requests available for drivers to accept."""
    rides = (
        db.query(Ride)
        .options(joinedload(Ride.passenger), joinedload(Ride.driver))
        .filter(Ride.status == RideStatus.REQUESTED.value, Ride.driver_id.is_(None))
        .order_by(Ride.created_at.desc())
        .all()
    )
    return [serialize_ride(r) for r in rides]


@router.post("/{ride_id}/accept", response_model=RideResponse)
def accept_ride(
    ride_id: int,
    current_user: User = Depends(require_role(UserRole.DRIVER.value)),
    db: Session = Depends(get_db),
) -> RideResponse:
    """Atomically assign an available REQUESTED ride to the current driver."""
    updated_count = (
        db.query(Ride)
        .filter(
            Ride.id == ride_id,
            Ride.status == RideStatus.REQUESTED.value,
            Ride.driver_id.is_(None),
        )
        .update(
            {
                "driver_id": current_user.id,
                "status": RideStatus.ACCEPTED.value,
                "updated_at": utc_now(),
            },
            synchronize_session=False,
        )
    )
    db.commit()

    ride = (
        db.query(Ride)
        .options(joinedload(Ride.passenger), joinedload(Ride.driver))
        .filter(Ride.id == ride_id)
        .first()
    )
    if ride is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    if updated_count == 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ride is no longer available or has already been accepted by another driver.",
        )

    logger.info("Ride %s accepted by driver %s", ride.id, current_user.email)
    return serialize_ride(ride)


@router.post("/{ride_id}/start", response_model=RideResponse)
def start_ride(
    ride_id: int,
    current_user: User = Depends(require_role(UserRole.DRIVER.value)),
    db: Session = Depends(get_db),
) -> RideResponse:
    """Transition an accepted ride to STARTED."""
    ride = (
        db.query(Ride)
        .options(joinedload(Ride.passenger), joinedload(Ride.driver))
        .filter(Ride.id == ride_id)
        .first()
    )
    if ride is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    if ride.status != RideStatus.ACCEPTED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot start ride from status '{ride.status}'. Ride must be ACCEPTED.",
        )

    ride.status = RideStatus.STARTED.value
    ride.updated_at = utc_now()
    db.commit()
    db.refresh(ride)
    logger.info("Ride %s started by driver %s", ride.id, current_user.email)
    return serialize_ride(ride)


@router.post("/{ride_id}/complete", response_model=RideResponse)
def complete_ride(
    ride_id: int,
    current_user: User = Depends(require_role(UserRole.DRIVER.value)),
    db: Session = Depends(get_db),
) -> RideResponse:
    """Mark a ride as COMPLETED."""
    ride = (
        db.query(Ride)
        .options(joinedload(Ride.passenger), joinedload(Ride.driver))
        .filter(Ride.id == ride_id)
        .first()
    )
    if ride is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    if ride.status in (RideStatus.COMPLETED.value, RideStatus.CANCELLED.value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ride is already {ride.status}.",
        )

    ride.status = RideStatus.COMPLETED.value
    ride.updated_at = utc_now()
    db.commit()
    db.refresh(ride)
    logger.info("Ride %s completed by driver %s", ride.id, current_user.email)
    return serialize_ride(ride)


@router.post("/{ride_id}/cancel", response_model=RideResponse)
def cancel_ride(
    ride_id: int,
    current_user: User = Depends(require_role(UserRole.PASSENGER.value)),
    db: Session = Depends(get_db),
) -> RideResponse:
    """Cancel an eligible ride belonging to the authenticated passenger."""
    ride = (
        db.query(Ride)
        .options(joinedload(Ride.passenger), joinedload(Ride.driver))
        .filter(Ride.id == ride_id)
        .first()
    )
    if ride is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ride not found")

    if ride.passenger_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to cancel this ride.",
        )

    if ride.status not in (RideStatus.REQUESTED.value, RideStatus.ACCEPTED.value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel ride with status '{ride.status}'.",
        )

    ride.status = RideStatus.CANCELLED.value
    ride.updated_at = utc_now()
    db.commit()
    db.refresh(ride)
    logger.info("Ride %s cancelled by passenger %s", ride.id, current_user.email)
    return serialize_ride(ride)
