"""Location search router backed by Nominatim geocoding."""

from fastapi import APIRouter, Depends, HTTPException, Query

from app.auth import get_current_user
from app.models import User
from app.schemas import LocationSuggestion
from app.services.location_service import LocationServiceError, search_locations

router = APIRouter(prefix="/api/locations", tags=["Locations"])


@router.get("/search", response_model=list[LocationSuggestion])
async def search(
    q: str = Query(..., min_length=2, description="Search query for pickup or destination"),
    _: User = Depends(get_current_user),
) -> list[LocationSuggestion]:
    """Return geocoded location suggestions for the given search query."""
    try:
        return await search_locations(q)
    except LocationServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
