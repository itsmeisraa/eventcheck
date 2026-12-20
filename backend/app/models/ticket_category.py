"""TicketCategory model enforcing non-negative quotas and anti-overbooking invariants."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.event import Event
    from app.models.ticket import Ticket


class TicketCategory(Base):
    __tablename__ = "ticket_categories"
    __table_args__ = (
        UniqueConstraint("event_id", "name", name="event_name"),
        # Supports composite FK from tickets(category_id, event_id) to guarantee event match.
        UniqueConstraint("id", "event_id", name="id_event"),
        CheckConstraint("quota >= 0", name="quota_nonneg"),
        CheckConstraint("reserved_count >= 0", name="reserved_nonneg"),
        CheckConstraint("reserved_count <= quota", name="reserved_lte_quota"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(64), nullable=False)
    quota: Mapped[int] = mapped_column(Integer, nullable=False)
    reserved_count: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    event: Mapped["Event"] = relationship(back_populates="categories")
    tickets: Mapped[list["Ticket"]] = relationship(
        back_populates="category",
        primaryjoin="TicketCategory.id == Ticket.category_id",
        foreign_keys="Ticket.category_id",
        viewonly=True,
    )
