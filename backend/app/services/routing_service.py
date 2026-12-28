"""OSRM road routing integration service."""

import logging
from typing import Any
import httpx

from app.config import settings

logger = logging.getLogger(__name__)


class RoutingServiceError(Exception):
    """Raised when OSRM cannot compute a valid road route."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _validate_coordinates(lat: float, lng: float, label: str) -> None:
    if not (-90.0 <= lat <= 90.0) or not (-180.0 <= lng <= 180.0):
        raise RoutingServiceError(f"Invalid {label} coordinates.", status_code=400)


async def get_road_route(
    pickup_lat: float,
    pickup_lng: float,
    destination_lat: float,
    destination_lng: float,
) -> dict[str, Any]:
    """Fetch road distance, duration, and GeoJSON geometry from OSRM."""
    _validate_coordinates(pickup_lat, pickup_lng, "pickup")
    _validate_coordinates(destination_lat, destination_lng, "destination")

    if abs(pickup_lat - destination_lat) < 1e-6 and abs(pickup_lng - destination_lng) < 1e-6:
        raise RoutingServiceError(
            "Pickup and destination locations must be different.",
            status_code=400,
        )

    url = (
        f"{settings.OSRM_BASE_URL}/route/v1/driving/"
        f"{pickup_lng},{pickup_lat};{destination_lng},{destination_lat}"
    )
    params = {
        "overview": "full",
        "geometries": "geojson",
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params)
    except httpx.TimeoutException as exc:
        logger.warning("OSRM request timed out: %s", exc)
        raise RoutingServiceError(
            "Routing service timed out. Please try again in a moment.",
            status_code=504,
        ) from exc
    except httpx.HTTPError as exc:
        logger.error("OSRM HTTP error: %s", exc)
        raise RoutingServiceError(
            "Unable to reach the road routing service. Please check your connection and retry.",
            status_code=502,
        ) from exc

    if response.status_code != 200:
        logger.warning("OSRM returned non-200 status %s", response.status_code)
        raise RoutingServiceError(
            "Road routing service returned an unexpected error. Please retry.",
            status_code=502,
        )

    data = response.json()
    if data.get("code") != "Ok" or not data.get("routes"):
        raise RoutingServiceError(
            "No drivable road route was found between the selected locations.",
            status_code=404,
        )

    route = data["routes"][0]
    distance_km = round(route["distance"] / 1000.0, 2)
    duration_min = round(route["duration"] / 60.0, 1)
    geometry = route["geometry"]

    return {
        "distance_km": distance_km,
        "duration_min": duration_min,
        "geometry": geometry,
        "source": "OSRM",
    }
