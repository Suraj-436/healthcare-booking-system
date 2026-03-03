# Alembic Migration Guide

Complete reference for managing database schema migrations in the
Healthcare Appointment Booking System.

---

## Prerequisites

```bash
pip install -r requirements.txt
```

All commands below must be run from the **project root** (the directory
containing `alembic.ini`).

---

## One-time Setup (fresh clone / new environment)

```bash
# 1. Apply the initial migration — creates doctors + appointments tables
alembic upgrade head

# 2. Verify the current revision
alembic current

# 3. (Optional) Load sample data
sqlite3 healthcare.db < seed_data.sql

# 4. Start the API
uvicorn app.main:app --reload
```

Expected output from step 2:
```
INFO  [alembic.runtime.migration] Running upgrade  -> 0001_initial, initial schema
0001_initial (head)
```

---

## Day-to-Day Migration Commands

### Check current revision
```bash
alembic current
```

### View full migration history
```bash
alembic history --verbose
```

### Apply all pending migrations
```bash
alembic upgrade head
```

### Apply next single migration
```bash
alembic upgrade +1
```

### Roll back one migration
```bash
alembic downgrade -1
```

### Roll back to a specific revision
```bash
alembic downgrade 0001_initial
```

### Roll back everything (empty database, tables dropped)
```bash
alembic downgrade base
```

---

## Creating New Migrations

### Autogenerate (recommended — diffs models against live DB)
```bash
alembic revision --autogenerate -m "add_phone_to_doctors"
```
This compares `app/models.py` against the current DB schema and writes a
migration file to `alembic/versions/`. **Always review the generated file
before applying** — autogenerate is not perfect with SQLite constraints.

### Blank migration (write upgrade/downgrade manually)
```bash
alembic revision -m "backfill_default_timezone"
```

### Apply immediately after generating
```bash
alembic revision --autogenerate -m "my_change" && alembic upgrade head
```

---

## SQLite-Specific Behaviour

### Why `render_as_batch=True`?

SQLite does not support `ALTER TABLE ... ADD COLUMN NOT NULL`,
`ALTER TABLE ... DROP COLUMN`, or `ALTER TABLE ... ALTER COLUMN`.

Alembic's **batch mode** works around this by:
1. Creating a new temp table with the desired schema.
2. Copying all rows across.
3. Dropping the old table.
4. Renaming the temp table.

This is transparent — you write migrations normally and Alembic handles it.

### Foreign key enforcement

SQLite disables FK checks by default. `env.py` registers a connection-level
listener that runs `PRAGMA foreign_keys=ON` before every migration, so
referential integrity is enforced during schema changes.

### Offline SQL generation

To generate a `.sql` script instead of hitting the DB directly (useful for
production deployments or DBA review):

```bash
alembic upgrade head --sql > deploy_migration.sql
cat deploy_migration.sql   # review before applying
sqlite3 healthcare.db < deploy_migration.sql
```

---

## Seed Data

`seed_data.sql` inserts 3 doctors and 2 appointments for local development
and demo purposes.

```bash
# Run after alembic upgrade head
sqlite3 healthcare.db < seed_data.sql

# Verify
sqlite3 healthcare.db "SELECT * FROM doctors;"
sqlite3 healthcare.db "SELECT a.id, d.name, a.patient_name, a.slot
                        FROM appointments a JOIN doctors d ON d.id = a.doctor_id;"

# Reset seed data
sqlite3 healthcare.db "DELETE FROM appointments; DELETE FROM doctors;"
sqlite3 healthcare.db < seed_data.sql
```

Seed contents:

| # | Doctor | Specialization | Hours |
|---|--------|----------------|-------|
| 1 | Dr. Sarah Chen | Cardiology | 09:00–17:00 |
| 2 | Dr. James Okafor | Neurology | 08:00–16:00 |
| 3 | Dr. Priya Nair | Orthopedics | 10:00–18:00 |

| # | Doctor | Patient | Slot |
|---|--------|---------|------|
| 1 | Dr. Sarah Chen | Alice Thompson | 2024-09-10 10:00 |
| 2 | Dr. James Okafor | Bob Martinez | 2024-09-10 09:00 |

---

## Troubleshooting

### `Target database is not up to date`
```bash
alembic upgrade head
```

### `Can't locate revision identified by ...`
The revision file in `alembic/versions/` is missing or the `revision` ID
inside the file doesn't match the filename. Check:
```bash
alembic history
ls alembic/versions/
```

### `ModuleNotFoundError: No module named 'app'`
Run alembic from the project root (the directory containing `alembic.ini`),
not from inside the `alembic/` subdirectory:
```bash
cd /path/to/healthcare_api   # ← project root
alembic upgrade head
```

### `sqlite3.OperationalError: table already exists`
The DB was created by `Base.metadata.create_all()` (FastAPI startup) before
Alembic ran. Options:

```bash
# Option A: stamp the existing DB as being at revision head
alembic stamp head

# Option B: delete the DB and start fresh
rm healthcare.db
alembic upgrade head
```

### Multiple heads after merging branches
```bash
alembic heads                          # see all head revisions
alembic merge heads -m "merge_branches"
alembic upgrade head
```

---

## File Structure

```
healthcare_api/
├── alembic.ini                      ← Alembic config (file_template, logging)
├── alembic/
│   ├── env.py                       ← Migration environment (SQLite-tuned)
│   ├── script.py.mako               ← Template for new revision files
│   └── versions/
│       └── 0001_initial.py          ← Initial schema migration
└── seed_data.sql                    ← Dev/demo seed data
```
