from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import crud, schemas
from app.dependencies import get_db

router = APIRouter(prefix="/appointments", tags=["Appointments"])


def _enforce_working_hours(doctor: schemas.DoctorResponse, slot_hour: int) -> None:
    """
    Raise HTTP 400 if the requested slot falls outside the doctor's working hours.
    Working window is [start_hour, end_hour) — end_hour is exclusive.
    """
    if not (doctor.start_hour <= slot_hour < doctor.end_hour):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Slot hour {slot_hour}:00 is outside Dr. {doctor.name}'s "
                f"working hours ({doctor.start_hour}:00 – {doctor.end_hour}:00). "
                "Valid slots must satisfy start_hour <= slot_hour < end_hour."
            ),
        )


@router.post(
    "/",
    response_model=schemas.AppointmentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Book an appointment",
    responses={
        201: {"description": "Appointment successfully booked"},
        400: {"description": "Slot outside doctor's working hours"},
        404: {"description": "Doctor not found"},
        409: {"description": "Slot already booked for this doctor"},
        422: {"description": "Request body validation error"},
    },
)
def create_appointment(
    payload: schemas.AppointmentCreate,
    db: Session = Depends(get_db),
) -> schemas.AppointmentResponse:
    """
    Book an appointment for a patient with a doctor.

    **Business rules enforced:**
    1. **Doctor must exist** — returns `404` if not found.
    2. **Working hours** — the slot's hour must satisfy
       `start_hour <= slot.hour < end_hour`; returns `400` otherwise.
    3. **No double booking** — the same doctor cannot have two appointments
       at the exact same timestamp; returns `409` if a conflict exists.
    """
    # ── Rule 1: Doctor must exist ────────────────────────────────────────────
    doctor = crud.get_doctor(db=db, doctor_id=payload.doctor_id)
    if doctor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Doctor with id={payload.doctor_id} does not exist.",
        )

    # ── Rule 2: Slot must fall within working hours ──────────────────────────
    _enforce_working_hours(doctor, slot_hour=payload.slot.hour)

    # ── Rule 3: Prevent double booking ──────────────────────────────────────
    existing = crud.get_appointments_for_slot(
        db=db, doctor_id=payload.doctor_id, slot=payload.slot
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Dr. {doctor.name} already has an appointment at "
                f"{payload.slot.isoformat()}. Please choose a different slot."
            ),
        )

    return crud.create_appointment(db=db, appointment=payload)


@router.delete(
    "/{appointment_id}",
    response_model=schemas.AppointmentDeleteResponse,
    status_code=status.HTTP_200_OK,
    summary="Cancel an appointment",
    responses={
        200: {"description": "Appointment successfully cancelled"},
        404: {"description": "Appointment not found"},
    },
)
def delete_appointment(
    appointment_id: int,
    db: Session = Depends(get_db),
) -> schemas.AppointmentDeleteResponse:
    """
    Cancel (delete) an existing appointment by its ID.

    Returns a confirmation message on success, or `404` if the appointment
    does not exist.
    """
    deleted = crud.delete_appointment(db=db, appointment_id=appointment_id)
    if deleted is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Appointment with id={appointment_id} does not exist.",
        )
    return schemas.AppointmentDeleteResponse(
        message=f"Appointment id={appointment_id} has been successfully cancelled.",
        cancelled=schemas.AppointmentResponse.model_validate(deleted),
    )



@router.get(
    "/",
    response_model=list[schemas.AppointmentResponse],
    status_code=status.HTTP_200_OK,
    summary="List all appointments",
)
def list_appointments(
    skip: int = 0,
    limit: int = 200,
    db: Session = Depends(get_db),
) -> list[schemas.AppointmentResponse]:
    """Return all appointments with optional pagination."""
    return crud.get_appointments(db=db, skip=skip, limit=limit)
