"""
conftest.py — shared fixtures for the entire test suite.

Strategy
--------
- A **single in-memory SQLite engine** is created once per test session.
- All tables are created before the first test and dropped after the last.
- Each individual test runs inside its own **transaction that is rolled back**
  after the test completes, giving perfect isolation with zero I/O overhead.
- The FastAPI `get_db` dependency is overridden to hand every request the
  same transactional session, so HTTP-layer and direct-CRUD assertions see
  the same data.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session

from app.database import Base
from app.main import app
from app.dependencies import get_db

# ── In-memory engine (shared for the whole session) ──────────────────────────
TEST_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
)

TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# ── Create / drop schema once per session ────────────────────────────────────
@pytest.fixture(scope="session", autouse=True)
def create_tables():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


# ── Per-test transactional isolation ─────────────────────────────────────────
@pytest.fixture()
def db_session() -> Session:
    """
    Yields a Session wrapped in a savepoint so every test starts clean.
    The outer transaction is never committed — it rolls back on teardown.
    """
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)

    # Use nested (SAVEPOINT) transactions so rollbacks inside the app
    # don't wipe the outer transaction we'll roll back ourselves.
    session.begin_nested()

    yield session

    session.close()
    transaction.rollback()
    connection.close()


# ── Override get_db with the test session ────────────────────────────────────
@pytest.fixture()
def client(db_session: Session) -> TestClient:
    """
    TestClient whose every request shares `db_session`.
    The dependency override is cleaned up after each test.
    """
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


# ── Reusable data factories ───────────────────────────────────────────────────
def make_doctor_payload(
    *,
    name: str = "Dr. Alice",
    specialization: str = "Cardiology",
    start_hour: int = 9,
    end_hour: int = 17,
) -> dict:
    return {
        "name": name,
        "specialization": specialization,
        "start_hour": start_hour,
        "end_hour": end_hour,
    }


def make_appointment_payload(
    *,
    doctor_id: int,
    patient_name: str = "John Doe",
    slot: str = "2024-06-15T10:00:00",
) -> dict:
    return {
        "doctor_id": doctor_id,
        "patient_name": patient_name,
        "slot": slot,
    }
