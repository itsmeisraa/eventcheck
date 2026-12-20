"""Authentication business logic (registration, credential verification, JWT issuance)."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.security import create_access_token, hash_password, verify_password
from app.models import User, UserRole
from app.schemas.auth import RegisterRequest, TokenResponse, UserRead


def normalize_email(email: str) -> str:
    return email.strip().lower()


def register_participant(db: Session, payload: RegisterRequest) -> User:
    """Create a new student account (always PARTICIPANT role to prevent escalation)."""
    email = normalize_email(payload.email)
    existing = db.execute(select(User.id).where(User.email == email)).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        hashed_password=hash_password(payload.password),
        role=UserRole.PARTICIPANT,
        club_id=None,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from exc

    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    """Verify email/password and return the user with club eager-loaded, else 401."""
    normalized = normalize_email(email)
    stmt = select(User).options(joinedload(User.club)).where(User.email == normalized)
    user = db.execute(stmt).scalar_one_or_none()
    if user is None or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def issue_token_response(user: User) -> TokenResponse:
    """Issue a signed JWT TokenResponse for an authenticated user."""
    token, expires_in = create_access_token(
        subject=str(user.id),
        role=user.role.value,
        club_id=user.club_id,
    )
    return TokenResponse(
        access_token=token,
        expires_in=expires_in,
        user=UserRead.model_validate(user),
    )
