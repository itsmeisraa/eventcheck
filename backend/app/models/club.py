"""Club model for ESTIN student clubs (ByteCraft, Nexus, SOAI, LDC, ORIGO)."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.event import Event
    from app.models.expense import Expense
    from app.models.user import User


class Club(Base):
    __tablename__ = "clubs"
    __table_args__ = (
        CheckConstraint("length(color) = 7 AND color LIKE '#%'", name="color_hex"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    slug: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="", server_default="")
    color: Mapped[str] = mapped_column(String(7), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    organizers: Mapped[list["User"]] = relationship(back_populates="club")
    events: Mapped[list["Event"]] = relationship(back_populates="club", cascade="all, delete-orphan")
    expenses: Mapped[list["Expense"]] = relationship(
        back_populates="club", cascade="all, delete-orphan"
    )
