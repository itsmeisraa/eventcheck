"""Ticket model with uniqueness, status checks, and composite category-event integrity."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import TicketStatus

if TYPE_CHECKING:
    from app.models.event import Event
    from app.models.ticket_category import TicketCategory
    from app.models.user import User


class Ticket(Base):
    __tablename__ = "tickets"
    __table_args__ = (
        UniqueConstraint("participant_id", "event_id", name="participant_event"),
        UniqueConstraint("token_id", name="token_id"),
        ForeignKeyConstraint(
            ["category_id", "event_id"],
            ["ticket_categories.id", "ticket_categories.event_id"],
            name="fk_tickets_category_event",
            ondelete="RESTRICT",
        ),
        CheckConstraint("status IN ('VALID', 'USED')", name="status_valid_used"),
        CheckConstraint(
            "(status = 'USED' AND used_at IS NOT NULL) OR "
            "(status = 'VALID' AND used_at IS NULL)",
            name="status_used_at_consistency",
        ),
        Index("ix_tickets_event_status", "event_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    category_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    participant_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    token_id: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[TicketStatus] = mapped_column(
        Enum(TicketStatus, native_enum=False, create_constraint=True, name="ticket_status"),
        nullable=False,
        default=TicketStatus.VALID,
        server_default=TicketStatus.VALID.value,
        index=True,
    )
    issued_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    scanned_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    event: Mapped["Event"] = relationship(back_populates="tickets")
    category: Mapped["TicketCategory"] = relationship(
        back_populates="tickets",
        primaryjoin="Ticket.category_id == TicketCategory.id",
        foreign_keys="[Ticket.category_id]",
        viewonly=True,
    )
    participant: Mapped["User"] = relationship(
        back_populates="tickets", foreign_keys=[participant_id]
    )
    scanner: Mapped["User | None"] = relationship(foreign_keys=[scanned_by])
