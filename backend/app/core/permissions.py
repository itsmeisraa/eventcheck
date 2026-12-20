"""FastAPI authentication, RBAC, and club-ownership enforcement dependencies."""

from collections.abc import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models import Event, User, UserRole

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/token", auto_error=False)


def _unauthorized(detail: str = "Authentication required") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    token: str | None = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve the signed-in user from the Bearer JWT; always raises 401 if invalid."""
    if not token:
        raise _unauthorized("Missing authentication token")

    try:
        payload = decode_access_token(token)
        user_id = int(payload["sub"])
    except (ValueError, TypeError, KeyError) as exc:
        raise _unauthorized("Invalid or expired token") from exc

    stmt = select(User).options(joinedload(User.club)).where(User.id == user_id)
    user = db.execute(stmt).scalar_one_or_none()
    if user is None:
        raise _unauthorized("User account not found")
    return user


def require_roles(*allowed_roles: UserRole) -> Callable[[User], User]:
    """Dependency factory requiring the current user to hold one of the allowed roles."""

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this action",
            )
        return current_user

    return _checker


require_organizer = require_roles(UserRole.ORGANIZER)
require_admin = require_roles(UserRole.ADMIN)
require_organizer_or_admin = require_roles(UserRole.ORGANIZER, UserRole.ADMIN)


def assert_club_ownership(user: User, club_id: int) -> None:
    """Enforce that the user is an Organizer belonging to the specified club."""
    if user.role != UserRole.ORGANIZER or user.club_id != club_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to manage this club",
        )


def assert_event_owner(user: User, event: Event) -> None:
    """Enforce that the user is an Organizer owning the event's club."""
    assert_club_ownership(user, event.club_id)
