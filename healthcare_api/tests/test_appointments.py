"""
tests/test_appointments.py
==========================
Unit tests for the /appointments endpoints.

Coverage
--------
POST /appointments/
  - Happy path: valid booking → 201 + correct body
  - Doctor not found → 404
  - Slot before start_hour → 400
  - Slot at end_hour (exclusive boundary) → 400
  - Slot after end_hour → 400
  - Slot at start_hour (inclusive boundary) → 201
  - Slot at end_hour - 1 (last valid hour) → 201
  - Double booking same doctor + same slot → 409
  - Different patients, same doctor, different slots → both 201
  - Different doctors, same slot → both 201 (no cross-doctor conflict)
  - Missing required fields → 422

DELETE /appointments/{id}
  - Cancel existing appointment → 200 + confirmation body
  - Cancel non-existing appointment → 404
  - Cancelled appointment no longer exists (idempotency check)
  - Response body contains the cancelled appointment details
"""

import pytest
from fastapi.testclient import TestClient

from tests.conftest import make_doctor_payload, make_appointment_payload


# ── Helper: create a doctor and return its id ────────────────────────────────
def create_doctor(client: TestClient, **kwargs) -> int:
    res = client.post("/doctors/", json=make_doctor_payload(**kwargs))
    assert res.status_code == 201, f"Doctor creation failed: {res.json()}"
    return res.json()["id"]


# ── Helper: create an appointment and return its id ──────────────────────────
def create_appointment(client: TestClient, **kwargs) -> int:
    res = client.post("/appointments/", json=make_appointment_payload(**kwargs))
    assert res.status_code == 201, f"Appointment creation failed: {res.json()}"
    return res.json()["id"]


# ═══════════════════════════════════════════════════════════════════
#  POST /appointments/
# ═══════════════════════════════════════════════════════════════════

class TestCreateAppointment:

    def test_book_valid_appointment_success(self, client: TestClient):
        """Happy path: all rules satisfied → 201 with full body."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        payload = make_appointment_payload(
            doctor_id=doctor_id,
            patient_name="Jane Smith",
            slot="2024-06-15T10:00:00",
        )
        res = client.post("/appointments/", json=payload)

        assert res.status_code == 201
        body = res.json()
        assert body["doctor_id"] == doctor_id
        assert body["patient_name"] == "Jane Smith"
        assert "id" in body
        assert isinstance(body["id"], int)

    def test_book_appointment_id_auto_assigned(self, client: TestClient):
        """ID is always assigned by the DB, never from the request."""
        doctor_id = create_doctor(client)
        res = client.post("/appointments/", json=make_appointment_payload(doctor_id=doctor_id))
        assert res.status_code == 201
        assert res.json()["id"] > 0

    def test_slot_echoed_back_in_response(self, client: TestClient):
        """The slot timestamp is preserved and returned correctly."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        slot = "2024-07-20T14:00:00"
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot=slot
        ))
        assert res.status_code == 201
        # Pydantic normalises to ISO format; just check the date/hour part
        assert "14" in res.json()["slot"]

    # ── Rule 1: Doctor existence ─────────────────────────────────────

    def test_booking_nonexistent_doctor_returns_404(self, client: TestClient):
        """Booking against a doctor_id that doesn't exist → 404."""
        payload = make_appointment_payload(doctor_id=99999)
        res = client.post("/appointments/", json=payload)
        assert res.status_code == 404
        assert "99999" in res.json()["detail"]

    def test_booking_nonexistent_doctor_error_message(self, client: TestClient):
        """Error detail contains the missing doctor's id."""
        res = client.post("/appointments/", json=make_appointment_payload(doctor_id=42))
        assert "42" in res.json()["detail"]

    # ── Rule 2: Working hours ────────────────────────────────────────

    def test_slot_before_start_hour_returns_400(self, client: TestClient):
        """Slot at 08:00 for a doctor starting at 09:00 → 400."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T08:00:00"
        ))
        assert res.status_code == 400

    def test_slot_at_end_hour_returns_400(self, client: TestClient):
        """
        end_hour is EXCLUSIVE — a slot at exactly end_hour is invalid.
        Doctor works 9–17; slot at 17:00 must be rejected.
        """
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T17:00:00"
        ))
        assert res.status_code == 400

    def test_slot_after_end_hour_returns_400(self, client: TestClient):
        """18:00 is even further past end_hour=17 → still 400."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T18:00:00"
        ))
        assert res.status_code == 400

    def test_slot_at_start_hour_is_valid(self, client: TestClient):
        """
        start_hour is INCLUSIVE — a slot exactly at start_hour must succeed.
        Doctor works 9–17; slot at 09:00 must be accepted.
        """
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T09:00:00"
        ))
        assert res.status_code == 201

    def test_slot_at_last_valid_hour_is_accepted(self, client: TestClient):
        """
        The last valid hour is end_hour - 1.
        Doctor works 9–17; slot at 16:00 is the last valid hour.
        """
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T16:00:00"
        ))
        assert res.status_code == 201

    def test_midnight_doctor_accepts_midnight_slot(self, client: TestClient):
        """Edge case: doctor with start_hour=0 accepts a 00:00 slot."""
        doctor_id = create_doctor(client, start_hour=0, end_hour=6)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T00:00:00"
        ))
        assert res.status_code == 201

    def test_working_hours_error_contains_slot_info(self, client: TestClient):
        """400 error message names the offending slot hour."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T07:00:00"
        ))
        assert res.status_code == 400
        assert "7" in res.json()["detail"]  # slot hour 7 mentioned

    # ── Rule 3: Double booking ───────────────────────────────────────

    def test_double_booking_same_doctor_same_slot_returns_409(self, client: TestClient):
        """
        Booking the same doctor at the exact same timestamp twice → 409.
        Core business rule: no double booking.
        """
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        slot = "2024-06-15T10:00:00"

        first = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, patient_name="Alice", slot=slot
        ))
        assert first.status_code == 201

        second = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, patient_name="Bob", slot=slot
        ))
        assert second.status_code == 409

    def test_double_booking_error_contains_slot(self, client: TestClient):
        """409 error detail mentions the conflicting slot timestamp."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        slot = "2024-06-15T11:00:00"

        client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot=slot
        ))
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot=slot
        ))
        assert res.status_code == 409
        assert "11" in res.json()["detail"]

    def test_same_doctor_different_slots_both_succeed(self, client: TestClient):
        """Same doctor, two different slots — both should be created (201)."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)

        res1 = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T10:00:00"
        ))
        res2 = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="2024-06-15T11:00:00"
        ))

        assert res1.status_code == 201
        assert res2.status_code == 201
        assert res1.json()["id"] != res2.json()["id"]

    def test_different_doctors_same_slot_both_succeed(self, client: TestClient):
        """
        Two different doctors at the same slot should NOT conflict.
        Double-booking is per-doctor, not global.
        """
        doctor_a = create_doctor(client, name="Dr. A", start_hour=9, end_hour=17)
        doctor_b = create_doctor(client, name="Dr. B", start_hour=9, end_hour=17)
        slot = "2024-06-15T10:00:00"

        res_a = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_a, slot=slot
        ))
        res_b = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_b, slot=slot
        ))

        assert res_a.status_code == 201
        assert res_b.status_code == 201

    def test_different_patients_different_slots_no_conflict(self, client: TestClient):
        """Three distinct patients across three distinct slots — all succeed."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        slots = ["2024-06-15T09:00:00", "2024-06-15T10:00:00", "2024-06-15T11:00:00"]

        for i, slot in enumerate(slots):
            res = client.post("/appointments/", json=make_appointment_payload(
                doctor_id=doctor_id,
                patient_name=f"Patient {i}",
                slot=slot,
            ))
            assert res.status_code == 201

    # ── Rule ordering: 404 fires before 400 and 409 ─────────────────

    def test_rule_order_nonexistent_doctor_checked_before_hours(self, client: TestClient):
        """
        404 must be raised even if the slot would also fail the hours check.
        Ensures rules execute in the documented order.
        """
        # doctor_id=99999 doesn't exist; slot 02:00 would also fail hours
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=99999, slot="2024-06-15T02:00:00"
        ))
        assert res.status_code == 404  # NOT 400

    # ── Validation ───────────────────────────────────────────────────

    def test_booking_missing_doctor_id_returns_422(self, client: TestClient):
        res = client.post("/appointments/", json={
            "patient_name": "Alice",
            "slot": "2024-06-15T10:00:00",
        })
        assert res.status_code == 422

    def test_booking_missing_slot_returns_422(self, client: TestClient):
        doctor_id = create_doctor(client)
        res = client.post("/appointments/", json={
            "doctor_id": doctor_id,
            "patient_name": "Alice",
        })
        assert res.status_code == 422

    def test_booking_invalid_slot_format_returns_422(self, client: TestClient):
        """Non-datetime string for slot should be rejected by Pydantic."""
        doctor_id = create_doctor(client)
        res = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot="not-a-date"
        ))
        assert res.status_code == 422


# ═══════════════════════════════════════════════════════════════════
#  DELETE /appointments/{id}
# ═══════════════════════════════════════════════════════════════════

class TestDeleteAppointment:

    def test_cancel_existing_appointment_returns_200(self, client: TestClient):
        """Cancelling a real appointment → 200."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        appt_id = create_appointment(client, doctor_id=doctor_id, slot="2024-06-15T10:00:00")

        res = client.delete(f"/appointments/{appt_id}")
        assert res.status_code == 200

    def test_cancel_response_contains_confirmation_message(self, client: TestClient):
        """Response body has a human-readable `message` field."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        appt_id = create_appointment(client, doctor_id=doctor_id, slot="2024-06-15T10:00:00")

        res = client.delete(f"/appointments/{appt_id}")
        body = res.json()
        assert "message" in body
        assert str(appt_id) in body["message"]

    def test_cancel_response_contains_cancelled_appointment(self, client: TestClient):
        """Response body echoes the full cancelled appointment under `cancelled`."""
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        appt_id = create_appointment(
            client, doctor_id=doctor_id,
            patient_name="Eve", slot="2024-06-15T12:00:00"
        )

        res = client.delete(f"/appointments/{appt_id}")
        body = res.json()
        assert "cancelled" in body
        cancelled = body["cancelled"]
        assert cancelled["id"] == appt_id
        assert cancelled["patient_name"] == "Eve"
        assert cancelled["doctor_id"] == doctor_id

    def test_cancel_nonexistent_appointment_returns_404(self, client: TestClient):
        """Deleting an appointment that never existed → 404."""
        res = client.delete("/appointments/99999")
        assert res.status_code == 404

    def test_cancel_nonexistent_error_contains_id(self, client: TestClient):
        """404 detail names the missing appointment id."""
        res = client.delete("/appointments/12345")
        assert "12345" in res.json()["detail"]

    def test_cancel_then_rebook_same_slot_succeeds(self, client: TestClient):
        """
        After cancelling an appointment the slot becomes free again.
        Re-booking the same doctor + slot → 201 (not 409).
        """
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        slot = "2024-06-15T10:00:00"

        appt_id = create_appointment(client, doctor_id=doctor_id, slot=slot)
        client.delete(f"/appointments/{appt_id}")

        # Slot is now free — should book successfully
        rebooking = client.post("/appointments/", json=make_appointment_payload(
            doctor_id=doctor_id, slot=slot
        ))
        assert rebooking.status_code == 201

    def test_cancel_same_id_twice_returns_404_second_time(self, client: TestClient):
        """
        Deleting an already-deleted appointment → 404.
        Ensures we don't silently swallow the second delete.
        """
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        appt_id = create_appointment(client, doctor_id=doctor_id, slot="2024-06-15T10:00:00")

        first = client.delete(f"/appointments/{appt_id}")
        assert first.status_code == 200

        second = client.delete(f"/appointments/{appt_id}")
        assert second.status_code == 404

    def test_cancel_one_does_not_affect_other(self, client: TestClient):
        """
        Cancelling appointment A must not cancel appointment B.
        Tests that deletes are ID-scoped, not bulk.
        """
        doctor_id = create_doctor(client, start_hour=9, end_hour=17)
        appt_a = create_appointment(client, doctor_id=doctor_id, slot="2024-06-15T10:00:00")
        appt_b = create_appointment(client, doctor_id=doctor_id, slot="2024-06-15T11:00:00")

        client.delete(f"/appointments/{appt_a}")

        # B must still exist — deleting it should succeed (200, not 404)
        res_b = client.delete(f"/appointments/{appt_b}")
        assert res_b.status_code == 200
