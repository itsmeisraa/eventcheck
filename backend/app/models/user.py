"""User model with role and strict club-ownership constraint for organizers."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Enum, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import UserRole

if TYPE_CHECKING:
    from app.models.club import Club
    from app.models.event import Event
    from app.models.expense import Expense
    from app.models.ticket import Ticket


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "(role = 'ORGANIZER' AND club_id IS NOT NULL) OR "
            "(role != 'ORGANIZER' AND club_id IS NULL)",
            name="organizer_club_binding",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, native_enum=False, create_constraint=True, name="user_role"),
        nullable=False,
        default=UserRole.PARTICIPANT,
        server_default=UserRole.PARTICIPANT.value,
        index=True,
    )
    club_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("clubs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    club: Mapped["Club | None"] = relationship(back_populates="organizers")
    tickets: Mapped[list["Ticket"]] = relationship(
        back_populates="participant",
        foreign_keys="Ticket.participant_id",
        cascade="all, delete-orphan",
    )
    events_created: Mapped[list["Event"]] = relationship(back_populates="creator")
    expenses_created: Mapped[list["Expense"]] = relationship(back_populates="creator")
