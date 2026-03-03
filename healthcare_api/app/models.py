from sqlalchemy import Column, Integer, String, ForeignKey, DateTime
from app.database import Base


class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    specialization = Column(String, nullable=False)
    start_hour = Column(Integer, nullable=False)  # e.g. 9 = 9:00 AM
    end_hour = Column(Integer, nullable=False)    # e.g. 17 = 5:00 PM


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False)
    patient_name = Column(String, nullable=False)
    slot = Column(DateTime, nullable=False)
