"""Authentication router for RideFlow demo login and profile lookup."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_user, verify_password
from app.database import get_db
from app.models import User
from app.schemas import LoginRequest, LoginResponse, UserSummary

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    """Authenticate a user with email and password and return a demo bearer token."""
    user = db.query(User).filter(User.email == payload.email.strip().lower()).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token = create_access_token(user)
    return LoginResponse(
        access_token=token,
        user=UserSummary.model_validate(user),
    )


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user)) -> UserSummary:
    """Return the currently authenticated user's profile."""
    return UserSummary.model_validate(current_user)
