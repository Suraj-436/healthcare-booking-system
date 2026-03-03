"""
CRUD helpers — pure data-access functions with no FastAPI coupling.
Each function receives a db Session and returns ORM objects or None.
"""
from datetime import datetime
from sqlalchemy.orm import Session

from app import models, schemas


# ── Doctors ─────────────────────────────────────────────────────────────────

def get_doctor(db: Session, doctor_id: int) -> models.Doctor | None:
    return db.query(models.Doctor).filter(models.Doctor.id == doctor_id).first()


def get_doctors(db: Session, skip: int = 0, limit: int = 100) -> list[models.Doctor]:
    return db.query(models.Doctor).offset(skip).limit(limit).all()


def get_doctors_by_specialization(
    db: Session, specialization: str
) -> list[models.Doctor]:
    return (
        db.query(models.Doctor)
        .filter(models.Doctor.specialization == specialization)
        .all()
    )


def create_doctor(db: Session, doctor: schemas.DoctorCreate) -> models.Doctor:
    db_doctor = models.Doctor(**doctor.model_dump())
    db.add(db_doctor)
    db.commit()
    db.refresh(db_doctor)
    return db_doctor


def update_doctor(
    db: Session, doctor_id: int, updates: schemas.DoctorUpdate
) -> models.Doctor | None:
    db_doctor = get_doctor(db, doctor_id)
    if db_doctor is None:
        return None
    for field, value in updates.model_dump(exclude_unset=True).items():
        setattr(db_doctor, field, value)
    db.commit()
    db.refresh(db_doctor)
    return db_doctor


def delete_doctor(db: Session, doctor_id: int) -> models.Doctor | None:
    db_doctor = get_doctor(db, doctor_id)
    if db_doctor is None:
        return None
    db.delete(db_doctor)
    db.commit()
    return db_doctor


# ── Appointments ─────────────────────────────────────────────────────────────

def get_appointment(db: Session, appointment_id: int) -> models.Appointment | None:
    return (
        db.query(models.Appointment)
        .filter(models.Appointment.id == appointment_id)
        .first()
    )


def get_appointments(
    db: Session, skip: int = 0, limit: int = 100
) -> list[models.Appointment]:
    return db.query(models.Appointment).offset(skip).limit(limit).all()


def get_appointments_for_doctor(
    db: Session, doctor_id: int
) -> list[models.Appointment]:
    return (
        db.query(models.Appointment)
        .filter(models.Appointment.doctor_id == doctor_id)
        .all()
    )


def get_appointments_for_slot(
    db: Session, doctor_id: int, slot: datetime
) -> models.Appointment | None:
    """Check whether a slot is already booked for a given doctor."""
    return (
        db.query(models.Appointment)
        .filter(
            models.Appointment.doctor_id == doctor_id,
            models.Appointment.slot == slot,
        )
        .first()
    )


def create_appointment(
    db: Session, appointment: schemas.AppointmentCreate
) -> models.Appointment:
    db_appt = models.Appointment(**appointment.model_dump())
    db.add(db_appt)
    db.commit()
    db.refresh(db_appt)
    return db_appt


def update_appointment(
    db: Session, appointment_id: int, updates: schemas.AppointmentUpdate
) -> models.Appointment | None:
    db_appt = get_appointment(db, appointment_id)
    if db_appt is None:
        return None
    for field, value in updates.model_dump(exclude_unset=True).items():
        setattr(db_appt, field, value)
    db.commit()
    db.refresh(db_appt)
    return db_appt


def delete_appointment(
    db: Session, appointment_id: int
) -> models.Appointment | None:
    db_appt = get_appointment(db, appointment_id)
    if db_appt is None:
        return None
    db.delete(db_appt)
    db.commit()
    return db_appt
