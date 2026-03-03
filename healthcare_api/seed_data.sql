-- =============================================================================
-- seed_data.sql
-- Healthcare Appointment Booking System — Development / Demo Seed Data
-- =============================================================================
-- Usage (run AFTER alembic upgrade head):
--
--   sqlite3 healthcare.db < seed_data.sql
--
-- Or from a Python script:
--   import sqlite3, pathlib
--   conn = sqlite3.connect("healthcare.db")
--   conn.executescript(pathlib.Path("seed_data.sql").read_text())
--   conn.commit(); conn.close()
--
-- To reset and re-seed:
--   sqlite3 healthcare.db "DELETE FROM appointments; DELETE FROM doctors;"
--   sqlite3 healthcare.db < seed_data.sql
-- =============================================================================

-- Enable FK enforcement for this session
PRAGMA foreign_keys = ON;

-- ── Doctors ───────────────────────────────────────────────────────────────────
-- Columns: id, name, specialization, start_hour, end_hour
--
-- Working-hour semantics: [start_hour, end_hour)
--   e.g. start=9 / end=17 → accepts slots 09:00 – 16:xx, rejects 17:00+

INSERT INTO doctors (id, name, specialization, start_hour, end_hour) VALUES
    (1, 'Dr. Sarah Chen',    'Cardiology',     9,  17),
    (2, 'Dr. James Okafor',  'Neurology',      8,  16),
    (3, 'Dr. Priya Nair',    'Orthopedics',   10,  18);

-- ── Appointments ──────────────────────────────────────────────────────────────
-- Columns: id, doctor_id, patient_name, slot
--
-- Slot timestamps are stored as ISO-8601 strings in SQLite.
-- Both slots below satisfy the respective doctor's working hours
-- and are on different days / times to avoid any constraint conflicts.

INSERT INTO appointments (id, doctor_id, patient_name, slot) VALUES
    (1, 1, 'Alice Thompson', '2024-09-10 10:00:00'),  -- Dr. Chen  10:00 (valid: 9–17)
    (2, 2, 'Bob Martinez',   '2024-09-10 09:00:00');  -- Dr. Okafor 09:00 (valid: 8–16)

-- ── Verification queries (informational) ─────────────────────────────────────
-- Run manually to confirm the seed loaded correctly:
--
--   SELECT d.name, d.specialization, d.start_hour, d.end_hour
--   FROM doctors d;
--
--   SELECT a.id, d.name AS doctor, a.patient_name, a.slot
--   FROM appointments a
--   JOIN doctors d ON d.id = a.doctor_id;
