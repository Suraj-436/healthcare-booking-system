"""
tests/test_doctors.py
=====================
Unit tests for the /doctors endpoints.

Coverage
--------
POST /doctors/
  - Happy path: valid payload → 201 + correct body
  - Each required field echoed back correctly
  - Boundary: start_hour = 0, end_hour = 23 (extremes)
  - Validation: end_hour <= start_hour → 422
  - Validation: hour out of 0-23 range → 422
  - Validation: missing required fields → 422
  - Multiple doctors stored independently

GET /doctors/
  - Empty DB → empty list
  - Returns all created doctors
  - Pagination: skip / limit params work correctly
  - Response shape matches DoctorResponse schema
"""

import pytest
from fastapi.testclient import TestClient

from tests.conftest import make_doctor_payload


# ═══════════════════════════════════════════════════════════════════
#  POST /doctors/
# ═══════════════════════════════════════════════════════════════════

class TestCreateDoctor:

    def test_create_doctor_success(self, client: TestClient):
        """Happy path: valid payload returns 201 with all fields."""
        payload = make_doctor_payload()
        res = client.post("/doctors/", json=payload)

        assert res.status_code == 201
        body = res.json()
        assert body["name"] == payload["name"]
        assert body["specialization"] == payload["specialization"]
        assert body["start_hour"] == payload["start_hour"]
        assert body["end_hour"] == payload["end_hour"]
        assert isinstance(body["id"], int)
        assert body["id"] > 0

    def test_create_doctor_id_is_auto_assigned(self, client: TestClient):
        """DB auto-increments ID — we never send it in the request."""
        payload = make_doctor_payload(name="Dr. Bob")
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 201
        assert "id" in res.json()

    def test_create_doctor_boundary_hours(self, client: TestClient):
        """start_hour=0, end_hour=23 are the valid extremes."""
        payload = make_doctor_payload(start_hour=0, end_hour=23)
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 201
        body = res.json()
        assert body["start_hour"] == 0
        assert body["end_hour"] == 23

    def test_create_doctor_single_hour_window(self, client: TestClient):
        """A one-hour window (e.g. 9–10) is valid."""
        payload = make_doctor_payload(start_hour=9, end_hour=10)
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 201

    def test_create_multiple_doctors_independent(self, client: TestClient):
        """Two doctors get different IDs and their data stays separate."""
        res1 = client.post("/doctors/", json=make_doctor_payload(name="Dr. Alice"))
        res2 = client.post("/doctors/", json=make_doctor_payload(name="Dr. Bob", specialization="Neurology"))

        assert res1.status_code == 201
        assert res2.status_code == 201
        assert res1.json()["id"] != res2.json()["id"]
        assert res1.json()["name"] == "Dr. Alice"
        assert res2.json()["specialization"] == "Neurology"

    # ── Validation failures ──────────────────────────────────────────

    def test_create_doctor_end_hour_equal_to_start_hour_rejected(self, client: TestClient):
        """end_hour == start_hour is invalid (window must be positive)."""
        payload = make_doctor_payload(start_hour=9, end_hour=9)
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 422

    def test_create_doctor_end_hour_less_than_start_hour_rejected(self, client: TestClient):
        """end_hour < start_hour is logically impossible."""
        payload = make_doctor_payload(start_hour=17, end_hour=9)
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 422

    def test_create_doctor_start_hour_negative_rejected(self, client: TestClient):
        """Negative hours are outside the 0-23 range."""
        payload = make_doctor_payload(start_hour=-1, end_hour=9)
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 422

    def test_create_doctor_end_hour_above_23_rejected(self, client: TestClient):
        """Hours above 23 don't exist on a clock."""
        payload = make_doctor_payload(start_hour=9, end_hour=24)
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 422

    def test_create_doctor_missing_name_rejected(self, client: TestClient):
        """Name is required — omitting it yields 422."""
        payload = {
            "specialization": "Cardiology",
            "start_hour": 9,
            "end_hour": 17,
        }
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 422

    def test_create_doctor_missing_hours_rejected(self, client: TestClient):
        """start_hour and end_hour are both required."""
        payload = {"name": "Dr. X", "specialization": "Radiology"}
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 422

    def test_create_doctor_empty_body_rejected(self, client: TestClient):
        """Completely empty body should fail validation."""
        res = client.post("/doctors/", json={})
        assert res.status_code == 422

    def test_create_doctor_wrong_field_type_rejected(self, client: TestClient):
        """start_hour must be an integer, not a string."""
        payload = make_doctor_payload()
        payload["start_hour"] = "nine"
        res = client.post("/doctors/", json=payload)
        assert res.status_code == 422


# ═══════════════════════════════════════════════════════════════════
#  GET /doctors/
# ═══════════════════════════════════════════════════════════════════

class TestListDoctors:

    def test_list_doctors_empty(self, client: TestClient):
        """Fresh DB returns an empty list, not a 404."""
        res = client.get("/doctors/")
        assert res.status_code == 200
        assert res.json() == []

    def test_list_doctors_returns_created(self, client: TestClient):
        """Doctor created via POST appears in GET /doctors/."""
        client.post("/doctors/", json=make_doctor_payload(name="Dr. Carol"))
        res = client.get("/doctors/")
        assert res.status_code == 200
        names = [d["name"] for d in res.json()]
        assert "Dr. Carol" in names

    def test_list_doctors_all_fields_present(self, client: TestClient):
        """Every DoctorResponse field is present in each list item."""
        client.post("/doctors/", json=make_doctor_payload())
        res = client.get("/doctors/")
        doctor = res.json()[0]
        for field in ("id", "name", "specialization", "start_hour", "end_hour"):
            assert field in doctor, f"Missing field: {field}"

    def test_list_doctors_multiple(self, client: TestClient):
        """All doctors are returned when multiple exist."""
        for i in range(3):
            client.post("/doctors/", json=make_doctor_payload(name=f"Dr. {i}"))
        res = client.get("/doctors/")
        assert res.status_code == 200
        assert len(res.json()) == 3

    def test_list_doctors_pagination_limit(self, client: TestClient):
        """limit=1 returns exactly one result even when more exist."""
        for i in range(3):
            client.post("/doctors/", json=make_doctor_payload(name=f"Dr. {i}"))
        res = client.get("/doctors/?limit=1")
        assert res.status_code == 200
        assert len(res.json()) == 1

    def test_list_doctors_pagination_skip(self, client: TestClient):
        """skip=2 skips the first two doctors."""
        for i in range(3):
            client.post("/doctors/", json=make_doctor_payload(name=f"Dr. {i}"))
        res = client.get("/doctors/?skip=2")
        assert res.status_code == 200
        assert len(res.json()) == 1

    def test_list_doctors_skip_beyond_count_returns_empty(self, client: TestClient):
        """skip larger than total count returns [] not an error."""
        client.post("/doctors/", json=make_doctor_payload())
        res = client.get("/doctors/?skip=999")
        assert res.status_code == 200
        assert res.json() == []
