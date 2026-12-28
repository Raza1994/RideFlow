"""Nominatim geocoding integration service for location autocomplete."""

import logging
import httpx

from app.config import settings
from app.schemas import LocationSuggestion

logger = logging.getLogger(__name__)


class LocationServiceError(Exception):
    """Raised when the external geocoding service fails."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _format_short_name(item: dict) -> str:
    address = item.get("address") or {}
    primary = (
        item.get("name")
        or address.get("road")
        or address.get("suburb")
        or address.get("neighbourhood")
        or address.get("city_district")
    )
    city = address.get("city") or address.get("town") or address.get("state_district") or address.get("state")
    if primary and city and primary.lower() != city.lower():
        return f"{primary}, {city}"
    if primary:
        return str(primary)
    display_name = item.get("display_name", "Unknown location")
    return ", ".join(part.strip() for part in display_name.split(",")[:2])


async def search_locations(query: str, limit: int = 6) -> list[LocationSuggestion]:
    """Search real-world locations via Nominatim, prioritizing Indian cities/Delhi NCR."""
    cleaned = query.strip()
    if len(cleaned) < 2:
        return []

    url = f"{settings.NOMINATIM_BASE_URL}/search"
    params = {
        "q": cleaned,
        "format": "jsonv2",
        "addressdetails": 1,
        "limit": limit,
        "countrycodes": "in",
    }
    headers = {
        "User-Agent": settings.NOMINATIM_USER_AGENT,
        "Accept-Language": "en",
    }

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.get(url, params=params, headers=headers)
    except httpx.TimeoutException as exc:
        logger.warning("Nominatim search timed out for query '%s': %s", cleaned, exc)
        raise LocationServiceError(
            "Location search timed out. Please try again.",
            status_code=504,
        ) from exc
    except httpx.HTTPError as exc:
        logger.error("Nominatim HTTP error: %s", exc)
        raise LocationServiceError(
            "Location search service is temporarily unavailable.",
            status_code=502,
        ) from exc

    if response.status_code != 200:
        logger.warning("Nominatim returned status %s", response.status_code)
        raise LocationServiceError(
            "Location search service returned an error. Please retry.",
            status_code=502,
        )

    results = response.json()
    suggestions: list[LocationSuggestion] = []
    for item in results:
        try:
            suggestions.append(
                LocationSuggestion(
                    display_name=item["display_name"],
                    short_name=_format_short_name(item),
                    lat=float(item["lat"]),
                    lng=float(item["lon"]),
                    address_type=item.get("type"),
                )
            )
        except (KeyError, ValueError, TypeError):
            continue

    return suggestions
