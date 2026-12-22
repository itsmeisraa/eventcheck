"""Authentication – JWT issuance / verification + password hashing."""

import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any

from passlib.context import CryptContext
from jose import JWTError, jwt as jwt_decode

from fastapi import HTTPException, status
from app.core.config import get_settings
from app.schemas.user import UserPublic

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
settings = get_settings()


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(
    subject: str | int,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Create a JWT access token."""
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=int(settings.ACCESS_TOKEN_EXPIRE_MINUTES))

    to_encode = {"sub": str(subject), "exp": expire, "iat": now}
    encoded = jwt_decode.encode(
        to_encode, settings.JWT_SECRET_KEY.get_secret_value(), algorithm=settings.ALGORITHM
    )
    return encoded


def decode_access_token(token: str) -> Dict[str, Any]:
    """Decode and verify a JWT token. Raises HTTPException on failure."""
    try:
        payload = jwt_decode(
            token, settings.JWT_SECRET_KEY.get_secret_value(), algorithm=settings.ALGORITHM
        )
        return payload
    except JWTError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        ) from e


def get_current_user(
    db: ...,
    token: str,
) -> User:
    """Dependency: verify JWT and return the User row."""
    payload = decode_access_token(token)
    user_id: str = payload.get("sub")
    if user_id is None:
        raise HTTPException(status_code=401, detail="Token missing user ID")
    # Lookup user in DB
    from app.models import User as UserModel
    user = db.get(UserModel, int(user_id))
    if not user:
        raise HTTPException(status_code=401, detail="User no longer exists")
    return user