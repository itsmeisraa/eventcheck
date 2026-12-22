"""Authentication routes – register / login."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.auth import hash_password, verify_password, create_access_token, get_current_user
from app.schemas.user import UserCreate, UserLogin, UserPublic
from app.models import User as UserModel


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserPublic, summary="Create a new account")
def register(payload: UserCreate, db: Session = Depends(get_db)):
    """Register a new participant/organizer. Email must be unique."""
    existing = db.scalar(select(UserModel).where(UserModel.email == payload.email))
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = UserModel(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="PARTICIPANT",  # new users start as participants
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=dict, summary="Login and receive JWT")
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """Authenticate and issue a JWT."""
    user = db.scalar(select(UserModel).where(UserModel.email == payload.email))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    access_token = create_access_token(subject=user.id)
    return {"access_token": access_token, "token_type": "bearer", "user_role": user.role}


@router.get("/me", response_model=UserPublic, summary="Get current user profile")
def me(current_user: UserModel = Depends(get_current_user)):
    return current_user