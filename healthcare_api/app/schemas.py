from datetime import datetime
from pydantic import BaseModel, ConfigDict, field_validator


# ── Doctor Schemas ──────────────────────────────────────────────────────────

class DoctorBase(BaseModel):
    name: str
    specialization: str
    start_hour: int
    end_hour: int

    @field_validator("start_hour", "end_hour")
    @classmethod
    def validate_hour(cls, v: int) -> int:
        if not (0 <= v <= 23):
            raise ValueError("Hour must be between 0 and 23")
        return v

    @field_validator("end_hour")
    @classmethod
    def end_after_start(cls, v: int, info) -> int:
        start = info.data.get("start_hour")
        if start is not None and v <= start:
            raise ValueError("end_hour must be greater than start_hour")
        return v


class DoctorCreate(DoctorBase):
    pass


class DoctorUpdate(BaseModel):
    name: str | None = None
    specialization: str | None = None
    start_hour: int | None = None
    end_hour: int | None = None


class DoctorResponse(DoctorBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


# ── Appointment Schemas ─────────────────────────────────────────────────────

class AppointmentBase(BaseModel):
    doctor_id: int
    patient_name: str
    slot: datetime


class AppointmentCreate(AppointmentBase):
    pass


class AppointmentUpdate(BaseModel):
    patient_name: str | None = None
    slot: datetime | None = None


class AppointmentResponse(AppointmentBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


class AppointmentDeleteResponse(BaseModel):
    message: str
    cancelled: AppointmentResponse

