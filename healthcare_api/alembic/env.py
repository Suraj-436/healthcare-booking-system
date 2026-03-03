"""
alembic/env.py
==============
Alembic migration environment — configured for SQLite + SQLAlchemy 2.x.

Key SQLite considerations
--------------------------
1. ``render_as_batch=True``
   SQLite does not support ALTER COLUMN / DROP COLUMN natively.
   Batch mode rewrites the whole table via a temp-table copy, which is the
   standard workaround for any schema change on SQLite.

2. ``compare_type=True``
   Instructs autogenerate to detect column type changes, not just
   additions/removals.

3. ``NullPool``
   Prevents connection pooling so the file lock is released after every
   migration run — important for SQLite on CI/CD.

4. ``prepend_sys_path = .`` in alembic.ini + the explicit sys.path.insert
   below make the ``app`` package importable regardless of working directory.
"""
import os
import sys
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool, event
from sqlalchemy.engine import Connection
from alembic import context

# ── Make `app` importable when running `alembic` from the project root ────────
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

# Import Base and all models so that Base.metadata is fully populated.
# The `import app.models` line MUST come before target_metadata is assigned.
from app.database import Base, DATABASE_URL  # noqa: E402
import app.models  # noqa: F401

# ── Alembic config object ─────────────────────────────────────────────────────
config = context.config

# Override sqlalchemy.url from Python so alembic.ini never hard-codes a path
# that differs between dev / CI / Docker environments.
config.set_main_option("sqlalchemy.url", DATABASE_URL)

# Set up Python logging from alembic.ini's [loggers] sections (optional).
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# This is the metadata object autogenerate will diff against the live DB.
target_metadata = Base.metadata


# ── SQLite: enable foreign key enforcement per-connection ─────────────────────
def _set_sqlite_pragma(dbapi_conn, _connection_record):
    """
    SQLite disables FK checks by default.  Turning them on here means
    migrations that violate referential integrity will fail loudly rather
    than silently.
    """
    cursor = dbapi_conn.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


# ── Shared context kwargs ─────────────────────────────────────────────────────
CONTEXT_KWARGS = dict(
    target_metadata=target_metadata,
    # Batch mode is REQUIRED for SQLite ALTER TABLE support.
    render_as_batch=True,
    # Detect column type changes during autogenerate.
    compare_type=True,
    # Detect server_default changes.
    compare_server_default=True,
)


# ── Offline mode (generates a .sql script, no live DB needed) ─────────────────
def run_migrations_offline() -> None:
    """
    Run migrations without a live DB connection.
    Useful for generating SQL scripts for DBA review or deployment pipelines.

    Usage:
        alembic upgrade head --sql > migration.sql
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        **CONTEXT_KWARGS,
    )
    with context.begin_transaction():
        context.run_migrations()


# ── Online mode (applies migrations to a live DB) ─────────────────────────────
def run_migrations_online() -> None:
    """
    Run migrations against a live DB connection.
    This is the default mode used by ``alembic upgrade head``.
    """
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        # NullPool: never reuse connections — avoids SQLite file-lock issues.
        poolclass=pool.NullPool,
    )

    # Register the FK pragma listener for SQLite connections.
    event.listen(connectable, "connect", _set_sqlite_pragma)

    with connectable.connect() as connection:
        context.configure(connection=connection, **CONTEXT_KWARGS)
        with context.begin_transaction():
            context.run_migrations()


# ── Entry point ───────────────────────────────────────────────────────────────
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
