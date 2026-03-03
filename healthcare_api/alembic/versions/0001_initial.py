"""initial schema: doctors and appointments tables

This migration creates the exact schema defined in the project spec:

    CREATE TABLE doctors (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        specialization TEXT NOT NULL,
        start_hour INT NOT NULL,
        end_hour INT NOT NULL
    );

    CREATE TABLE appointments (
        id INTEGER PRIMARY KEY,
        doctor_id INT NOT NULL,
        patient_name TEXT NOT NULL,
        slot TIMESTAMP NOT NULL,
        FOREIGN KEY(doctor_id) REFERENCES doctors(id)
    );

SQLite notes
------------
- ``render_as_batch=True`` is set in env.py so future ALTER TABLE operations
  will use the temp-table copy strategy required by SQLite.
- ``PRAGMA foreign_keys=ON`` is enabled per-connection in env.py; the FK
  constraint on appointments.doctor_id will be enforced at runtime.
- Indexes on id columns are implicit via PRIMARY KEY in SQLite, but we also
  create explicit indexes on appointments.doctor_id and appointments.slot
  to support the double-booking lookup query efficiently.

Revision ID: 0001_initial
Revises: (none — this is the root revision)
Create Date: 2024-01-01 00:00:00.000000
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# ── Revision identifiers ──────────────────────────────────────────────────────
revision: str = "0001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# ── upgrade: create tables ────────────────────────────────────────────────────
def upgrade() -> None:
    # ── doctors ───────────────────────────────────────────────────────────────
    op.create_table(
        "doctors",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("specialization", sa.String(), nullable=False),
        sa.Column("start_hour", sa.Integer(), nullable=False),
        sa.Column("end_hour", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_doctors")),
    )
    # Index on id is implicit via PRIMARY KEY, but explicit index helps ORM
    op.create_index(op.f("ix_doctors_id"), "doctors", ["id"], unique=False)

    # ── appointments ──────────────────────────────────────────────────────────
    op.create_table(
        "appointments",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("doctor_id", sa.Integer(), nullable=False),
        sa.Column("patient_name", sa.String(), nullable=False),
        sa.Column("slot", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["doctor_id"],
            ["doctors.id"],
            name=op.f("fk_appointments_doctor_id_doctors"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_appointments")),
    )
    op.create_index(op.f("ix_appointments_id"), "appointments", ["id"], unique=False)
    # Composite index for the double-booking lookup: WHERE doctor_id=? AND slot=?
    op.create_index(
        "ix_appointments_doctor_slot",
        "appointments",
        ["doctor_id", "slot"],
        unique=False,
    )


# ── downgrade: drop tables in reverse dependency order ───────────────────────
def downgrade() -> None:
    # Drop appointments first — it holds the FK reference to doctors
    op.drop_index("ix_appointments_doctor_slot", table_name="appointments")
    op.drop_index(op.f("ix_appointments_id"), table_name="appointments")
    op.drop_table("appointments")

    op.drop_index(op.f("ix_doctors_id"), table_name="doctors")
    op.drop_table("doctors")
