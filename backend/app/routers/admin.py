"""Admin analytics and ride oversight router."""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.auth import require_role
from app.database import get_db
from app.models import Ride, RideStatus, User, UserRole
from app.routers.rides import serialize_ride
from app.schemas import AdminDashboardResponse, AdminStatusCounts

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/dashboard", response_model=AdminDashboardResponse)
def get_admin_dashboard(
    _: User = Depends(require_role(UserRole.ADMIN.value)),
    db: Session = Depends(get_db),
) -> AdminDashboardResponse:
    """Return aggregate ride counts by status and recent rides with user details."""
    counts_rows = db.query(Ride.status, func.count(Ride.id)).group_by(Ride.status).all()
    counts_map = {status_key: count for status_key, count in counts_rows}

    status_counts = AdminStatusCounts(
        requested=counts_map.get(RideStatus.REQUESTED.value, 0),
        accepted=counts_map.get(RideStatus.ACCEPTED.value, 0),
        started=counts_map.get(RideStatus.STARTED.value, 0),
        completed=counts_map.get(RideStatus.COMPLETED.value, 0),
        cancelled=counts_map.get(RideStatus.CANCELLED.value, 0),
    )

    total_rides = sum(counts_map.values())
    recent_rides = (
        db.query(Ride)
        .options(joinedload(Ride.passenger), joinedload(Ride.driver))
        .order_by(Ride.created_at.desc())
        .limit(50)
        .all()
    )

    return AdminDashboardResponse(
        total_rides=total_rides,
        status_counts=status_counts,
        recent_rides=[serialize_ride(r) for r in recent_rides],
    )
