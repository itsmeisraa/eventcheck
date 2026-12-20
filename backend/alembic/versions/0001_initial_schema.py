"""Initial ClubFund + EventCheck schema with full constraints and indexes.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-20
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0001_initial_schema"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

USER_ROLE_ENUM = sa.Enum(
    "PARTICIPANT", "ORGANIZER", "ADMIN", name="user_role", native_enum=False, create_constraint=True
)
EVENT_TYPE_ENUM = sa.Enum(
    "HACKATHON",
    "CTF",
    "DATATHON",
    "TRIP",
    "HIKE",
    "OTHER",
    name="event_type",
    native_enum=False,
    create_constraint=True,
)
TICKET_STATUS_ENUM = sa.Enum(
    "VALID", "USED", name="ticket_status", native_enum=False, create_constraint=True
)
EXPENSE_CATEGORY_ENUM = sa.Enum(
    "VENUE",
    "FOOD",
    "SWAG",
    "PRIZES",
    "TRANSPORT",
    "EQUIPMENT",
    "MARKETING",
    "OTHER",
    name="expense_category",
    native_enum=False,
    create_constraint=True,
)


def upgrade() -> None:
    # 1. clubs
    op.create_table(
        "clubs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=64), nullable=False),
        sa.Column("slug", sa.String(length=64), nullable=False),
        sa.Column("description", sa.Text(), server_default="", nullable=False),
        sa.Column("color", sa.String(length=7), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint("length(color) = 7 AND color LIKE '#%'", name="ck_clubs_color_hex"),
        sa.PrimaryKeyConstraint("id", name="pk_clubs"),
        sa.UniqueConstraint("name", name="uq_clubs_name"),
        sa.UniqueConstraint("slug", name="uq_clubs_slug"),
    )
    op.create_index("ix_clubs_slug", "clubs", ["slug"], unique=True)

    # 2. users
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("role", USER_ROLE_ENUM, server_default="PARTICIPANT", nullable=False),
        sa.Column("club_id", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "(role = 'ORGANIZER' AND club_id IS NOT NULL) OR "
            "(role != 'ORGANIZER' AND club_id IS NULL)",
            name="ck_users_organizer_club_binding",
        ),
        sa.ForeignKeyConstraint(
            ["club_id"], ["clubs.id"], name="fk_users_club_id_clubs", ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id", name="pk_users"),
        sa.UniqueConstraint("email", name="uq_users_email"),
    )
    op.create_index("ix_users_club_id", "users", ["club_id"], unique=False)
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_role", "users", ["role"], unique=False)

    # 3. events
    op.create_table(
        "events",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("club_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("description", sa.Text(), server_default="", nullable=False),
        sa.Column("event_type", EVENT_TYPE_ENUM, server_default="OTHER", nullable=False),
        sa.Column("venue", sa.String(length=200), nullable=False),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_outdoor", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="ck_events_latitude_range",
        ),
        sa.CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="ck_events_longitude_range",
        ),
        sa.CheckConstraint("(latitude IS NULL) = (longitude IS NULL)", name="ck_events_coords_pair"),
        sa.CheckConstraint(
            "ends_at IS NULL OR ends_at >= starts_at", name="ck_events_ends_after_start"
        ),
        sa.ForeignKeyConstraint(
            ["club_id"], ["clubs.id"], name="fk_events_club_id_clubs", ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["created_by"], ["users.id"], name="fk_events_created_by_users", ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id", name="pk_events"),
    )
    op.create_index("ix_events_club_id", "events", ["club_id"], unique=False)
    op.create_index("ix_events_club_starts_at", "events", ["club_id", "starts_at"], unique=False)
    op.create_index("ix_events_created_by", "events", ["created_by"], unique=False)
    op.create_index("ix_events_event_type", "events", ["event_type"], unique=False)
    op.create_index("ix_events_starts_at", "events", ["starts_at"], unique=False)

    # 4. ticket_categories
    op.create_table(
        "ticket_categories",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=64), nullable=False),
        sa.Column("quota", sa.Integer(), nullable=False),
        sa.Column("reserved_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint("quota >= 0", name="ck_ticket_categories_quota_nonneg"),
        sa.CheckConstraint("reserved_count >= 0", name="ck_ticket_categories_reserved_nonneg"),
        sa.CheckConstraint(
            "reserved_count <= quota", name="ck_ticket_categories_reserved_lte_quota"
        ),
        sa.ForeignKeyConstraint(
            ["event_id"],
            ["events.id"],
            name="fk_ticket_categories_event_id_events",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_ticket_categories"),
        sa.UniqueConstraint("event_id", "name", name="uq_ticket_categories_event_name"),
        sa.UniqueConstraint("id", "event_id", name="uq_ticket_categories_id_event"),
    )
    op.create_index("ix_ticket_categories_event_id", "ticket_categories", ["event_id"], unique=False)

    # 5. tickets
    op.create_table(
        "tickets",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("participant_id", sa.Integer(), nullable=False),
        sa.Column("token_id", sa.String(length=64), nullable=False),
        sa.Column("status", TICKET_STATUS_ENUM, server_default="VALID", nullable=False),
        sa.Column(
            "issued_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("scanned_by", sa.Integer(), nullable=True),
        sa.CheckConstraint("status IN ('VALID', 'USED')", name="ck_tickets_status_valid_used"),
        sa.CheckConstraint(
            "(status = 'USED' AND used_at IS NOT NULL) OR "
            "(status = 'VALID' AND used_at IS NULL)",
            name="ck_tickets_status_used_at_consistency",
        ),
        sa.ForeignKeyConstraint(
            ["category_id", "event_id"],
            ["ticket_categories.id", "ticket_categories.event_id"],
            name="fk_tickets_category_event",
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["event_id"], ["events.id"], name="fk_tickets_event_id_events", ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["participant_id"],
            ["users.id"],
            name="fk_tickets_participant_id_users",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["scanned_by"], ["users.id"], name="fk_tickets_scanned_by_users", ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id", name="pk_tickets"),
        sa.UniqueConstraint("participant_id", "event_id", name="uq_tickets_participant_event"),
        sa.UniqueConstraint("token_id", name="uq_tickets_token_id"),
    )
    op.create_index("ix_tickets_category_id", "tickets", ["category_id"], unique=False)
    op.create_index("ix_tickets_event_id", "tickets", ["event_id"], unique=False)
    op.create_index("ix_tickets_event_status", "tickets", ["event_id", "status"], unique=False)
    op.create_index("ix_tickets_participant_id", "tickets", ["participant_id"], unique=False)
    op.create_index("ix_tickets_scanned_by", "tickets", ["scanned_by"], unique=False)
    op.create_index("ix_tickets_status", "tickets", ["status"], unique=False)

    # 6. event_budgets
    op.create_table(
        "event_budgets",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("amount", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("updated_by", sa.Integer(), nullable=True),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint("amount >= 0", name="ck_event_budgets_amount_nonneg"),
        sa.ForeignKeyConstraint(
            ["event_id"],
            ["events.id"],
            name="fk_event_budgets_event_id_events",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["updated_by"],
            ["users.id"],
            name="fk_event_budgets_updated_by_users",
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name="pk_event_budgets"),
        sa.UniqueConstraint("event_id", name="uq_event_budgets_event_id"),
    )
    op.create_index("ix_event_budgets_event_id", "event_budgets", ["event_id"], unique=False)
    op.create_index("ix_event_budgets_updated_by", "event_budgets", ["updated_by"], unique=False)

    # 7. expenses
    op.create_table(
        "expenses",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("event_id", sa.Integer(), nullable=False),
        sa.Column("club_id", sa.Integer(), nullable=False),
        sa.Column("category", EXPENSE_CATEGORY_ENUM, nullable=False),
        sa.Column("amount", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("spent_on", sa.Date(), nullable=False),
        sa.Column("note", sa.String(length=500), server_default="", nullable=False),
        sa.Column("created_by", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.CheckConstraint("amount > 0", name="ck_expenses_amount_positive"),
        sa.ForeignKeyConstraint(
            ["club_id"], ["clubs.id"], name="fk_expenses_club_id_clubs", ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["created_by"], ["users.id"], name="fk_expenses_created_by_users", ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["event_id"], ["events.id"], name="fk_expenses_event_id_events", ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name="pk_expenses"),
    )
    op.create_index("ix_expenses_category", "expenses", ["category"], unique=False)
    op.create_index("ix_expenses_club_id", "expenses", ["club_id"], unique=False)
    op.create_index("ix_expenses_club_spent_on", "expenses", ["club_id", "spent_on"], unique=False)
    op.create_index("ix_expenses_created_by", "expenses", ["created_by"], unique=False)
    op.create_index("ix_expenses_event_id", "expenses", ["event_id"], unique=False)
    op.create_index("ix_expenses_spent_on", "expenses", ["spent_on"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_expenses_spent_on", table_name="expenses")
    op.drop_index("ix_expenses_event_id", table_name="expenses")
    op.drop_index("ix_expenses_created_by", table_name="expenses")
    op.drop_index("ix_expenses_club_spent_on", table_name="expenses")
    op.drop_index("ix_expenses_club_id", table_name="expenses")
    op.drop_index("ix_expenses_category", table_name="expenses")
    op.drop_table("expenses")

    op.drop_index("ix_event_budgets_updated_by", table_name="event_budgets")
    op.drop_index("ix_event_budgets_event_id", table_name="event_budgets")
    op.drop_table("event_budgets")

    op.drop_index("ix_tickets_status", table_name="tickets")
    op.drop_index("ix_tickets_scanned_by", table_name="tickets")
    op.drop_index("ix_tickets_participant_id", table_name="tickets")
    op.drop_index("ix_tickets_event_status", table_name="tickets")
    op.drop_index("ix_tickets_event_id", table_name="tickets")
    op.drop_index("ix_tickets_category_id", table_name="tickets")
    op.drop_table("tickets")

    op.drop_index("ix_ticket_categories_event_id", table_name="ticket_categories")
    op.drop_table("ticket_categories")

    op.drop_index("ix_events_starts_at", table_name="events")
    op.drop_index("ix_events_event_type", table_name="events")
    op.drop_index("ix_events_created_by", table_name="events")
    op.drop_index("ix_events_club_starts_at", table_name="events")
    op.drop_index("ix_events_club_id", table_name="events")
    op.drop_table("events")

    op.drop_index("ix_users_role", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_index("ix_users_club_id", table_name="users")
    op.drop_table("users")

    op.drop_index("ix_clubs_slug", table_name="clubs")
    op.drop_table("clubs")
